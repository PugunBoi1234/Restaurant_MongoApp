const express = require('express');
const router = express.Router();
const User = require('../models/User');

router.get('/', async (req,res)=>res.json(await User.find()));
router.post('/', async (req,res)=>res.json(await new User(req.body).save()));

module.exports = router;
