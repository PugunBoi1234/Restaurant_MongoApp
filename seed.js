require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcrypt');

const MenuItem = require('./models/MenuItem');
const Table = require('./models/Table');
const User = require('./models/User');
const Order = require('./models/Order');

const orderSchema = new mongoose.Schema({
    staff: { type: String, required: true },
    // other fields...
});

const Order = mongoose.model('Order', orderSchema);

async function seedDatabase() {
    try {
        await mongoose.connect(process.env.MONGODB_URI);
        console.log('Connected to MongoDB ✅');

        // Clear old data
        await MenuItem.deleteMany({});
        await Table.deleteMany({});
        await User.deleteMany({});
        await Order.deleteMany({});

        // --- Menu Items ---
        const menuItems = await MenuItem.insertMany([
            { name: 'Burger', description: 'Tasty beef burger', price: 5.99, available: true, category: 'Main Course' },
            { name: 'Cheese Pizza', description: 'Mozzarella and tomato base', price: 7.99, available: true, category: 'Main Course' },
            { name: 'Salad', description: 'Fresh mixed veggies with dressing', price: 4.99, available: true, category: 'Appetizer' },
            { name: 'French Fries', description: 'Crispy golden fries', price: 2.99, available: true, category: 'Sides' },
            { name: 'Grilled Chicken', description: 'Served with mashed potatoes', price: 8.99, available: true, category: 'Main Course' },
            { name: 'Ice Cream', description: 'Vanilla ice cream scoop', price: 3.50, available: true, category: 'Dessert' },
            { name: 'Soft Drink', description: 'Choice of Coke, Sprite, Fanta', price: 1.99, available: true, category: 'Drinks' }
        ]);
        console.log('Menu items added ✅');

        // --- Tables ---
        const tables = await Table.insertMany([
            { tableNumber: 1, capacity: 4, isAvailable: true },
            { tableNumber: 2, capacity: 4, isAvailable: true },
            { tableNumber: 3, capacity: 2, isAvailable: true },
            { tableNumber: 4, capacity: 6, isAvailable: true },
            { tableNumber: 5, capacity: 2, isAvailable: true }
        ]);
        console.log('Tables added ✅');

        // --- Users ---
        const adminPassword = await bcrypt.hash('admin123', 10);
        const staffPassword = await bcrypt.hash('staff123', 10);
        const users = await User.insertMany([
            { username: 'admin', password: adminPassword, role: 'admin' },
            { username: 'staff1', password: staffPassword, role: 'staff' }
        ]);
        console.log('Users added ✅');

        // --- Sample Orders ---
        const sampleOrders = [
            {
                table: tables[0]._id,
                items: [
                    { menuItem: menuItems[0]._id, quantity: 2 },
                    { menuItem: menuItems[3]._id, quantity: 1 }
                ],
                status: 'pending',
                total: (menuItems[0].price * 2) + (menuItems[3].price * 1),
                staff: users[1]._id
            },
            {
                table: tables[1]._id,
                items: [
                    { menuItem: menuItems[1]._id, quantity: 1 },
                    { menuItem: menuItems[5]._id, quantity: 2 }
                ],
                status: 'served',
                total: (menuItems[1].price * 1) + (menuItems[5].price * 2),
                staff: users[1]._id
            },
            {
                table: tables[2]._id,
                items: [
                    { menuItem: menuItems[4]._id, quantity: 1 },
                    { menuItem: menuItems[6]._id, quantity: 3 }
                ],
                status: 'paid',
                total: (menuItems[4].price * 1) + (menuItems[6].price * 3),
                staff: users[1]._id
            }
        ];

        // Create orders
        for (const orderData of sampleOrders) {
            await Order.create(orderData);

            // Update table availability for pending/served orders
            if (orderData.status !== 'paid') {
                await Table.findByIdAndUpdate(orderData.table, { isAvailable: false });
            }
        }

        console.log('Sample orders added ✅');
        console.log('Seeding completed 🎉');
        console.log('\nLogin credentials:');
        console.log('Admin: admin / admin123');
        console.log('Staff: staff1 / staff123');
        
        mongoose.connection.close();
        process.exit(0);
    } catch (err) {
        console.error('MongoDB connection error:', err);
        process.exit(1);
    }
}

seedDatabase();

app.post('/orders', async (req, res) => {
  try {
    const { staff, ...otherFields } = req.body;
    if (!staff) {
      return res.status(400).json({ error: 'Staff field is required' });
    }
    const order = new Order({ staff, ...otherFields });
    await order.save();
    res.status(201).json(order);
  } catch (error) {
    console.error('Error creating order:', error);
    res.status(500).json({ error: error.message });
  }
  console.log(req.body);
});