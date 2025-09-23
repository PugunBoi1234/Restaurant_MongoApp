const express = require('express');
const router = express.Router();
const Order = require('../models/Order');
const Table = require('../models/Table');

router.get('/', async (req,res)=>res.json(await Order.find().populate('items.menuItem').populate('table').populate('staff')));

router.post('/', async (req,res)=>{
  const order = new Order(req.body);
  await order.save();
  // Update table availability
  if(order.status==='paid'){ await Table.findByIdAndUpdate(order.table,{isAvailable:true}); }
  else { await Table.findByIdAndUpdate(order.table,{isAvailable:false}); }
  res.json(order);
});

router.put('/:id', async (req,res)=>{
  const order = await Order.findByIdAndUpdate(req.params.id, req.body,{new:true});
  if(order.status==='paid'){ await Table.findByIdAndUpdate(order.table,{isAvailable:true}); }
  else { await Table.findByIdAndUpdate(order.table,{isAvailable:false}); }
  res.json(order);
});

router.delete('/:id', async (req,res)=>{
  const order = await Order.findById(req.params.id);
  await order.deleteOne();
  if(order.status!=='paid'){ await Table.findByIdAndUpdate(order.table,{isAvailable:true}); }
  res.json({message:'Deleted'});
});

module.exports = router;
