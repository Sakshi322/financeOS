const Record = require('../models/Record');

// @desc    Create financial record
// @route   POST /api/records
// @access  Admin
const createRecord = async (req, res, next) => {
  try {
    const { title, amount, type, category, date, notes } = req.body;

    const record = await Record.create({
      title, amount, type, category,
      date: date || new Date(),
      notes,
      createdBy: req.user._id,
    });

    await record.populate('createdBy', 'name email');

    res.status(201).json({ success: true, message: 'Record created successfully.', data: record });
  } catch (error) {
    next(error);
  }
};

// @desc    Get all records with filtering, pagination, search
// @route   GET /api/records
// @access  Admin, Analyst, Viewer
const getRecords = async (req, res, next) => {
  try {
    const {
      type, category, startDate, endDate,
      search, page = 1, limit = 10, sortBy = 'date', sortOrder = 'desc',
    } = req.query;

    const filter = {};
    if (type) filter.type = type;
    if (category) filter.category = category;
    if (startDate || endDate) {
      filter.date = {};
      if (startDate) filter.date.$gte = new Date(startDate);
      if (endDate) filter.date.$lte = new Date(endDate);
    }
    if (search) {
      filter.$or = [
        { title: { $regex: search, $options: 'i' } },
        { notes: { $regex: search, $options: 'i' } },
      ];
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const sort = { [sortBy]: sortOrder === 'asc' ? 1 : -1 };

    const [records, total] = await Promise.all([
      Record.find(filter).populate('createdBy', 'name email').sort(sort).skip(skip).limit(parseInt(limit)),
      Record.countDocuments(filter),
    ]);

    res.json({
      success: true,
      data: records,
      pagination: { total, page: parseInt(page), limit: parseInt(limit), pages: Math.ceil(total / limit) },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get single record
// @route   GET /api/records/:id
// @access  Admin, Analyst, Viewer
const getRecordById = async (req, res, next) => {
  try {
    const record = await Record.findById(req.params.id).populate('createdBy', 'name email');
    if (!record) return res.status(404).json({ success: false, message: 'Record not found.' });
    res.json({ success: true, data: record });
  } catch (error) {
    next(error);
  }
};

// @desc    Update record
// @route   PUT /api/records/:id
// @access  Admin
const updateRecord = async (req, res, next) => {
  try {
    const { title, amount, type, category, date, notes } = req.body;

    const record = await Record.findByIdAndUpdate(
      req.params.id,
      { title, amount, type, category, date, notes },
      { new: true, runValidators: true }
    ).populate('createdBy', 'name email');

    if (!record) return res.status(404).json({ success: false, message: 'Record not found.' });

    res.json({ success: true, message: 'Record updated successfully.', data: record });
  } catch (error) {
    next(error);
  }
};

// @desc    Soft delete record
// @route   DELETE /api/records/:id
// @access  Admin
const deleteRecord = async (req, res, next) => {
  try {
    const record = await Record.findByIdAndUpdate(
      req.params.id,
      { isDeleted: true, deletedAt: new Date() },
      { new: true }
    );

    if (!record) return res.status(404).json({ success: false, message: 'Record not found.' });

    res.json({ success: true, message: 'Record deleted successfully.' });
  } catch (error) {
    next(error);
  }
};

module.exports = { createRecord, getRecords, getRecordById, updateRecord, deleteRecord };
