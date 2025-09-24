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
    let { staff, table, items, status, total } = req.body;
    // If staff is missing, assign first staff user
    if (!staff) {
      const staffUser = await User.findOne({ role: 'staff' });
      if (!staffUser) return res.status(400).json({ error: 'No staff user found' });
      staff = staffUser._id;
    }
    const order = new Order({ staff, table, items, status, total });
    await order.save();
    
    // Update table availability if order is pending or served
    if (status === 'pending' || status === 'served') {
      await Table.findByIdAndUpdate(tableId, { isAvailable: false });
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

module.exports = router;