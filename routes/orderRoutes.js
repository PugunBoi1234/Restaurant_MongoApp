const express = require('express');
const router = express.Router();
const Order = require('../models/Order');
const Table = require('../models/Table');
const User = require('../models/User');

// Get all orders with population
router.get('/', async (req, res) => {
  try {
    const orders = await Order.find()
      .populate('table')
      .populate('items.menuItem')
      .populate('staff');
    res.json(orders);
  } catch (error) {
    console.error('Error fetching orders:', error);
    res.status(500).json({ error: 'Failed to fetch orders' });
  }
});

// Create new order
router.post('/', async (req, res) => {
  try {
    let { staff, table, items, status = 'pending', total } = req.body;

    // If staff is missing, assign first staff user
    if (!staff) {
      const staffUser = await User.findOne({ role: 'staff' });
      if (!staffUser) return res.status(400).json({ error: 'No staff user found' });
      staff = staffUser._id;
    }

  // If the client wants to force creation of a new order (don't merge), check flag
  const createNew = req.body.createNew === true || req.body.createNew === 'true';

  // Try to find an existing open order for the table (pending or served)
  const existingOrder = !createNew ? await Order.findOne({ table: table, status: { $in: ['pending', 'served'] } }) : null;

  if (existingOrder) {
      // Merge items: sum quantities for matching menuItem ids
      const existingItemsMap = new Map();
      existingOrder.items.forEach(it => existingItemsMap.set(it.menuItem.toString(), it.quantity));

      items.forEach(newIt => {
        const id = newIt.menuItem;
        const qty = newIt.quantity || 0;
        if (existingItemsMap.has(id)) {
          existingItemsMap.set(id, existingItemsMap.get(id) + qty);
        } else {
          existingItemsMap.set(id, qty);
        }
      });

      // Rebuild items array
      const mergedItems = Array.from(existingItemsMap.entries()).map(([menuItem, quantity]) => ({ menuItem, quantity }));

      // Recalculate total if not provided
      if (!total) {
        // Try to calculate total from menu prices by populating menu items
        await existingOrder.populate('items.menuItem');
        // Create a price map from populated items (fallback)
        const priceMap = new Map();
        existingOrder.items.forEach(it => {
          if (it.menuItem && it.menuItem.price != null) priceMap.set(it.menuItem._id.toString(), it.menuItem.price);
        });
        // Calculate total based on mergedItems and priceMap (unavailable prices treated as 0)
        total = mergedItems.reduce((acc, it) => acc + ((priceMap.get(it.menuItem.toString()) || 0) * it.quantity), 0);
      }

      existingOrder.items = mergedItems;
      existingOrder.total = total;
      existingOrder.status = status || existingOrder.status;
      existingOrder.staff = staff;

      await existingOrder.save();

      const populated = await Order.findById(existingOrder._id)
        .populate('table')
        .populate('items.menuItem')
        .populate('staff');

      // Ensure table is marked occupied
      if (status === 'pending' || status === 'served') {
        await Table.findByIdAndUpdate(table, { isAvailable: false });
      }

      return res.status(200).json(populated);
    }

    // No existing order -> create new
    const order = new Order({ staff, table, items, status, total });
    await order.save();

    // Update table availability if order is pending or served
    if (status === 'pending' || status === 'served') {
      await Table.findByIdAndUpdate(table, { isAvailable: false });
    }

    // Populate the order before sending response
    const populatedOrder = await Order.findById(order._id)
      .populate('table')
      .populate('items.menuItem')
      .populate('staff');

    res.status(201).json(populatedOrder);
  } catch (error) {
    console.error('Error creating order:', error);
    res.status(500).json({ error: 'Failed to create order' });
  }
});

// Update order
router.put('/:id', async (req, res) => {
  try {
    const updatedOrder = await Order.findByIdAndUpdate(
      req.params.id, 
      req.body, 
      { new: true }
    )
    .populate('table')
    .populate('items.menuItem')
    .populate('staff');
    
    // If order status changed to paid, make table available
    if (req.body.status === 'paid' && updatedOrder.table) {
      await Table.findByIdAndUpdate(updatedOrder.table._id, { isAvailable: true });
    }
    
    res.json(updatedOrder);
  } catch (error) {
    console.error('Error updating order:', error);
    res.status(500).json({ error: 'Failed to update order' });
  }
});

// Delete order
router.delete('/:id', async (req, res) => {
  try {
    const order = await Order.findById(req.params.id).populate('table');
    
    if (order && order.table) {
      // Make table available when order is deleted
      await Table.findByIdAndUpdate(order.table._id, { isAvailable: true });
    }
    
    await Order.findByIdAndDelete(req.params.id);
    res.json({ message: 'Order deleted successfully' });
  } catch (error) {
    console.error('Error deleting order:', error);
    res.status(500).json({ error: 'Failed to delete order' });
  }
});

// PATCH to update a specific item's quantity or add/remove items (staff use)
router.patch('/:id/items', async (req, res) => {
  try {
    const orderId = req.params.id;
    // body should be { action: 'set'|'inc'|'dec', menuItem: '<id>', quantity?: number }
    const { action, menuItem, quantity } = req.body;
    if (!action || !menuItem) return res.status(400).json({ error: 'action and menuItem required' });

  console.log('PATCH /api/orders/' + orderId + '/items', { action, menuItem, quantity });
  const order = await Order.findById(orderId).populate('items.menuItem');
    if (!order) return res.status(404).json({ error: 'Order not found' });

    // find existing item index
    const idx = order.items.findIndex(it => it.menuItem && (it.menuItem._id || it.menuItem).toString() === menuItem.toString());

    if (action === 'inc') {
      if (idx !== -1) {
        order.items[idx].quantity += 1;
      } else {
        order.items.push({ menuItem, quantity: 1 });
      }
    } else if (action === 'dec') {
      if (idx === -1) return res.status(400).json({ error: 'Item not found in order' });
      order.items[idx].quantity -= 1;
      if (order.items[idx].quantity <= 0) {
        order.items.splice(idx, 1);
      }
    } else if (action === 'set') {
      if (typeof quantity !== 'number' || quantity < 0) return res.status(400).json({ error: 'Invalid quantity' });
      if (idx !== -1) {
        if (quantity === 0) order.items.splice(idx, 1);
        else order.items[idx].quantity = quantity;
      } else {
        if (quantity > 0) order.items.push({ menuItem, quantity });
      }
    } else {
      return res.status(400).json({ error: 'Unknown action' });
    }

    // Recalculate total using populated menu prices when available
    // Ensure items are populated
    await order.populate('items.menuItem');
    const newTotal = order.items.reduce((acc, it) => {
      const price = (it.menuItem && it.menuItem.price != null) ? it.menuItem.price : 0;
      return acc + price * it.quantity;
    }, 0);
    order.total = newTotal;

    // If order becomes empty and status isn't paid, consider setting table available
    await order.save();

    const populated = await Order.findById(order._id)
      .populate('table')
      .populate('items.menuItem')
      .populate('staff');

    // If order has no items and status is not 'paid', mark table available
    if ((!populated.items || populated.items.length === 0) && populated.table) {
      await Table.findByIdAndUpdate(populated.table._id, { isAvailable: true });
    }

    res.json(populated);
  } catch (error) {
    console.error('Error patching order items:', error);
    res.status(500).json({ error: 'Failed to patch order items' });
  }
});

module.exports = router;