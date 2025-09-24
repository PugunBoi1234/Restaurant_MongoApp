const express = require('express');
const router = express.Router();
const Table = require('../models/Table');
const Order = require('../models/Order');

router.get('/', async (req, res) => {
	try {
		const tables = await Table.find();
		res.json(tables);
	} catch (err) {
		res.status(500).json({ error: 'Failed to fetch tables' });
	}
});

// Create or update by tableNumber to prevent duplicates
router.post('/', async (req, res) => {
		try {
			const { tableNumber, capacity, isAvailable } = req.body;
			if (typeof tableNumber === 'undefined') return res.status(400).json({ error: 'tableNumber required' });
			// Find all tables with same tableNumber
			const matches = await Table.find({ tableNumber });
			if (matches.length > 0) {
				// If there are duplicates, reconcile: choose first as primary and reassign orders from duplicates
				const primary = matches[0];
				const duplicates = matches.slice(1);
				for (const dup of duplicates) {
					// Reassign orders referencing the duplicate table id to primary
					await Order.updateMany({ table: dup._id }, { $set: { table: primary._id } });
					// Delete the duplicate table record
					await Table.findByIdAndDelete(dup._id);
				}

				// Update primary with provided fields
				const updated = await Table.findByIdAndUpdate(primary._id, { capacity, ...(typeof isAvailable !== 'undefined' ? { isAvailable } : {}) }, { new: true });
				return res.json(updated);
			}

			const created = await Table.create({ tableNumber, capacity, isAvailable });
			res.status(201).json(created);
		} catch (err) {
			if (err.code === 11000) return res.status(409).json({ error: 'Duplicate tableNumber' });
			res.status(500).json({ error: 'Failed to create/update table' });
		}
});

router.put('/:id', async (req, res) => {
	try {
		// Update the target table first
		const updated = await Table.findByIdAndUpdate(req.params.id, req.body, { new: true });
		if (!updated) return res.status(404).json({ error: 'Table not found' });

		// Consolidate any other tables with the same tableNumber (except this one)
		const duplicates = await Table.find({ tableNumber: updated.tableNumber, _id: { $ne: updated._id } });
		if (duplicates.length > 0) {
			for (const dup of duplicates) {
				// reassign orders referencing the duplicate to the updated primary
				await Order.updateMany({ table: dup._id }, { $set: { table: updated._id } });
				// delete the duplicate table
				await Table.findByIdAndDelete(dup._id);
			}
		}

		const refreshed = await Table.findById(updated._id);
		res.json(refreshed);
	} catch (err) {
		res.status(500).json({ error: 'Failed to update table' });
	}
});

router.delete('/:id', async (req, res) => {
	try {
		const del = await Table.findByIdAndDelete(req.params.id);
		res.json(del);
	} catch (err) {
		res.status(500).json({ error: 'Failed to delete table' });
	}
});

// Dedupe all tables with same tableNumber: reassign orders and delete duplicates
router.post('/dedupe', async (req, res) => {
	try {
		// Find groups of tableNumbers with more than one record
		const groups = await Table.aggregate([
			{ $group: { _id: '$tableNumber', ids: { $push: '$_id' }, count: { $sum: 1 } } },
			{ $match: { count: { $gt: 1 } } }
		]);
		const report = [];
		for (const g of groups) {
			const ids = g.ids.map(id => id.toString());
			// choose primary as the first id
			const primaryId = ids[0];
			const dupIds = ids.slice(1);
			// reassign orders
			const updatedOrders = await Order.updateMany({ table: { $in: dupIds } }, { $set: { table: primaryId } });
			// delete duplicates
			const deleted = await Table.deleteMany({ _id: { $in: dupIds } });
			report.push({ tableNumber: g._id, primaryId, movedOrders: updatedOrders.modifiedCount || updatedOrders.nModified || 0, deletedCount: deleted.deletedCount || deleted.n || 0 });
		}
		res.json({ message: 'Dedupe complete', report });
	} catch (err) {
		console.error('Dedupe error', err);
		res.status(500).json({ error: 'Failed to dedupe tables' });
	}
});

module.exports = router;
