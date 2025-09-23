require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcrypt');

const MenuItem = require('./models/MenuItem');
const Table = require('./models/Table');
const User = require('./models/User');
const Order = require('./models/Order');

mongoose.connect(process.env.MONGODB_URI, { useNewUrlParser: true, useUnifiedTopology: true })
.then(async () => {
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
    const adminPassword = await bcrypt.hash('demo', 10);
    const staffPassword = await bcrypt.hash('staff123', 10);

    const users = await User.insertMany([
        { username: 'admin', password: adminPassword, role: 'admin' },
        { username: 'staff1', password: staffPassword, role: 'staff' }
    ]);

    console.log('Users added ✅');

    // --- Sample Orders ---
    await Order.insertMany([
        {
            table: tables[0]._id,
            items: [
                { menuItem: menuItems[0]._id, quantity: 2 },
                { menuItem: menuItems[3]._id, quantity: 1 }
            ],
            status: 'pending',
            total: 0, // auto-calculated
            staff: users[1]._id
        },
        {
            table: tables[2]._id,
            items: [
                { menuItem: menuItems[1]._id, quantity: 1 },
                { menuItem: menuItems[5]._id, quantity: 2 }
            ],
            status: 'served',
            total: 0,
            staff: users[1]._id
        }
    ]);

    console.log('Sample orders added ✅');

    console.log('Seeding completed 🎉');
    process.exit();
})
.catch(err => {
    console.error('MongoDB connection error:', err);
});
