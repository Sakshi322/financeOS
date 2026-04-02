const Record = require('../models/Record');

// @desc    Get dashboard summary
// @route   GET /api/dashboard/summary
// @access  Admin, Analyst, Viewer
const getSummary = async (req, res, next) => {
  try {
    const { startDate, endDate } = req.query;
    const dateFilter = buildDateFilter(startDate, endDate);

    const [totals, categoryTotals, recentRecords] = await Promise.all([
      // Total income, expense, net balance
      Record.aggregate([
        { $match: { isDeleted: false, ...dateFilter } },
        {
          $group: {
            _id: '$type',
            total: { $sum: '$amount' },
            count: { $sum: 1 },
          },
        },
      ]),
      // Category-wise totals
      Record.aggregate([
        { $match: { isDeleted: false, ...dateFilter } },
        {
          $group: {
            _id: { type: '$type', category: '$category' },
            total: { $sum: '$amount' },
            count: { $sum: 1 },
          },
        },
        { $sort: { total: -1 } },
      ]),
      // Recent 5 records
      Record.find({ isDeleted: false })
        .populate('createdBy', 'name')
        .sort({ date: -1 })
        .limit(5)
        .select('title amount type category date'),
    ]);

    const income = totals.find((t) => t._id === 'income') || { total: 0, count: 0 };
    const expense = totals.find((t) => t._id === 'expense') || { total: 0, count: 0 };

    const categoryBreakdown = categoryTotals.reduce((acc, item) => {
      const { type, category } = item._id;
      if (!acc[type]) acc[type] = [];
      acc[type].push({ category, total: item.total, count: item.count });
      return acc;
    }, {});

    res.json({
      success: true,
      data: {
        totalIncome: income.total,
        totalExpense: expense.total,
        netBalance: income.total - expense.total,
        incomeCount: income.count,
        expenseCount: expense.count,
        categoryBreakdown,
        recentActivity: recentRecords,
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get monthly / weekly trends
// @route   GET /api/dashboard/trends
// @access  Admin, Analyst
const getTrends = async (req, res, next) => {
  try {
    const { period = 'monthly', year } = req.query;
    const currentYear = year ? parseInt(year) : new Date().getFullYear();

    let groupFormat;
    if (period === 'weekly') {
      groupFormat = {
        year: { $year: '$date' },
        week: { $week: '$date' },
      };
    } else {
      groupFormat = {
        year: { $year: '$date' },
        month: { $month: '$date' },
      };
    }

    const trends = await Record.aggregate([
      {
        $match: {
          isDeleted: false,
          date: {
            $gte: new Date(`${currentYear}-01-01`),
            $lte: new Date(`${currentYear}-12-31`),
          },
        },
      },
      {
        $group: {
          _id: { ...groupFormat, type: '$type' },
          total: { $sum: '$amount' },
          count: { $sum: 1 },
        },
      },
      { $sort: { '_id.year': 1, '_id.month': 1, '_id.week': 1 } },
    ]);

    // Transform into a clean format for charts
    const formatted = {};
    trends.forEach(({ _id, total, count }) => {
      const key = period === 'weekly' ? `W${_id.week}` : `${_id.year}-${String(_id.month).padStart(2, '0')}`;
      if (!formatted[key]) formatted[key] = { label: key, income: 0, expense: 0 };
      formatted[key][_id.type] = total;
    });

    res.json({
      success: true,
      data: { period, year: currentYear, trends: Object.values(formatted) },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get category analytics
// @route   GET /api/dashboard/categories
// @access  Admin, Analyst
const getCategoryAnalytics = async (req, res, next) => {
  try {
    const { type, startDate, endDate } = req.query;
    const dateFilter = buildDateFilter(startDate, endDate);
    const matchFilter = { isDeleted: false, ...dateFilter };
    if (type) matchFilter.type = type;

    const data = await Record.aggregate([
      { $match: matchFilter },
      {
        $group: {
          _id: '$category',
          total: { $sum: '$amount' },
          count: { $sum: 1 },
          avgAmount: { $avg: '$amount' },
        },
      },
      { $sort: { total: -1 } },
    ]);

    const grandTotal = data.reduce((sum, item) => sum + item.total, 0);
    const enriched = data.map((item) => ({
      category: item._id,
      total: item.total,
      count: item.count,
      avgAmount: Math.round(item.avgAmount * 100) / 100,
      percentage: grandTotal > 0 ? Math.round((item.total / grandTotal) * 10000) / 100 : 0,
    }));

    res.json({ success: true, data: enriched });
  } catch (error) {
    next(error);
  }
};

// Helper: Build date match filter
const buildDateFilter = (startDate, endDate) => {
  if (!startDate && !endDate) return {};
  const filter = { date: {} };
  if (startDate) filter.date.$gte = new Date(startDate);
  if (endDate) filter.date.$lte = new Date(endDate);
  return filter;
};

module.exports = { getSummary, getTrends, getCategoryAnalytics };
