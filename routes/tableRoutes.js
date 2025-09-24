const express = require('express');
const router = express.Router();
const Table = require('../models/Table');

router.get('/', async (req, res) => res.json(await Table.find()));
router.post('/', async (req, res) => res.json(await Table.create(req.body)));
router.put('/:id', async (req, res) => res.json(await Table.findByIdAndUpdate(req.params.id, req.body, { new: true })));
router.delete('/:id', async (req, res) => res.json(await Table.findByIdAndDelete(req.params.id)));

module.exports = router;
