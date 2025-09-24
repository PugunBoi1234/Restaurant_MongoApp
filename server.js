require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const bodyParser = require('body-parser');
const path = require('path');
const app = express();
const PORT = process.env.PORT || 3000;

app.use(bodyParser.json());
app.use(express.static(path.join(__dirname, 'public')));

// Simple request logger to help debugging
app.use((req, res, next) => {
  console.log('[REQ]', req.method, req.path);
  next();
});

app.use('/api/menus', require('./routes/menuRoutes'));
app.use('/api/tables', require('./routes/tableRoutes'));
app.use('/api/orders', require('./routes/orderRoutes'));
app.use('/api/users', require('./routes/userRoutes'));

// Serve HTML files from root directory
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

app.get('/customer.html', (req, res) => {
  res.sendFile(path.join(__dirname, 'customer.html'));
});

app.get('/management.html', (req, res) => {
  res.sendFile(path.join(__dirname, 'management.html'));
});

mongoose.connect(process.env.MONGODB_URI, {useNewUrlParser: true, useUnifiedTopology: true})
.then(() => console.log('MongoDB connected ✅'))
.catch(err => console.error('MongoDB connection error:', err));

app.listen(PORT, async () => {
  console.log(`Server running on port ${PORT} 🚀`);
  if (process.env.NODE_ENV !== 'production') {
    // Automatically open browser
    try {
      const open = (await import('open')).default;
      open(`http://localhost:${PORT}`);
    } catch (err) {
      console.log('Could not auto-open browser:', err.message);
    }
  }
});