const express = require('express');
const router = express.Router();
const {
  createRecord, getRecords, getRecordById, updateRecord, deleteRecord,
} = require('../controllers/recordController');
const { protect, authorize } = require('../middleware/auth');
const { validateRecord, validateRecordQuery } = require('../middleware/validate');

router.use(protect);

// All roles can read
router.get('/', validateRecordQuery, getRecords);
router.get('/:id', getRecordById);

// Only admin can write
router.post('/', authorize('admin'), validateRecord, createRecord);
router.put('/:id', authorize('admin'), validateRecord, updateRecord);
router.delete('/:id', authorize('admin'), deleteRecord);

module.exports = router;
