require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const bodyParser = require('body-parser');
const app = express();
const PORT = process.env.PORT || 3000;

app.use(bodyParser.json());
app.use(express.static('public'));

app.use('/api/menus', require('./routes/menuRoutes'));
app.use('/api/tables', require('./routes/tableRoutes'));
app.use('/api/orders', require('./routes/orderRoutes'));
app.use('/api/users', require('./routes/userRoutes'));

mongoose.connect(process.env.MONGODB_URI,{useNewUrlParser:true,useUnifiedTopology:true})
.then(()=>console.log('MongoDB connected ✅'))
.catch(err=>console.error(err));

app.listen(PORT, async () => {
  console.log(`Server running on port ${PORT} 🚀`);
  if (process.env.NODE_ENV !== 'production') {
    // Automatically open browser
    const open = (await import('open')).default;
    open(`http://localhost:${PORT}`);
  }
});
