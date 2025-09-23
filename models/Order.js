const mongoose = require('mongoose');

const orderSchema = new mongoose.Schema({
  table: { type: mongoose.Schema.Types.ObjectId, ref: 'Table', required: true },
  items: [
    {
      menuItem: { type: mongoose.Schema.Types.ObjectId, ref: 'MenuItem', required: true },
      quantity: { type: Number, required: true, min: 1 }
    }
  ],
  status: { type: String, enum: ['pending','served','paid'], default: 'pending' },
  total: { type: Number, required: true },
  staff: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true }
}, { timestamps: true });

// Calculate total before save
orderSchema.pre('save', async function(next){
  if(!this.items || this.items.length===0){ this.total=0; return next();}
  await this.populate('items.menuItem');
  this.total = this.items.reduce((sum,i)=> sum+i.menuItem.price*i.quantity,0);
  next();
});

module.exports = mongoose.model('Order', orderSchema);
