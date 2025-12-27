const express = require('express');
const { body, query, validationResult } = require('express-validator');
const Medicine = require('../models/Medicine');
const { protect, authorize, optionalAuth } = require('../middleware/auth');

const router = express.Router();

// @desc    Get all medicines with filtering, sorting, and pagination
// @route   GET /api/medicines
// @access  Public
router.get('/', [
  query('page').optional().isInt({ min: 1 }).withMessage('Page must be a positive integer'),
  query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('Limit must be between 1 and 100'),
  query('category').optional().isString().withMessage('Category must be a string'),
  query('minPrice').optional().isFloat({ min: 0 }).withMessage('Min price must be non-negative'),
  query('maxPrice').optional().isFloat({ min: 0 }).withMessage('Max price must be non-negative'),
  query('inStock').optional().isBoolean().withMessage('InStock must be boolean'),
  query('prescriptionRequired').optional().isBoolean().withMessage('PrescriptionRequired must be boolean'),
  query('search').optional().isString().withMessage('Search must be a string'),
  query('sort').optional().isIn(['name', 'price', 'rating', 'sales', 'newest']).withMessage('Invalid sort option')
], optionalAuth, async (req, res, next) => {
  try {
    // Check for validation errors
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        error: 'Validation failed',
        details: errors.array()
      });
    }

    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const skip = (page - 1) * limit;

    // Build filter object
    const filter = { isActive: true };

    if (req.query.category) {
      filter.category = req.query.category;
    }

    if (req.query.minPrice || req.query.maxPrice) {
      filter['pricing.sellingPrice'] = {};
      if (req.query.minPrice) filter['pricing.sellingPrice'].$gte = parseFloat(req.query.minPrice);
      if (req.query.maxPrice) filter['pricing.sellingPrice'].$lte = parseFloat(req.query.maxPrice);
    }

    if (req.query.inStock === 'true') {
      filter['inventory.stock'] = { $gt: 0 };
    }

    if (req.query.prescriptionRequired !== undefined) {
      filter.prescriptionRequired = req.query.prescriptionRequired === 'true';
    }

    if (req.query.search) {
      filter.$or = [
        { name: { $regex: req.query.search, $options: 'i' } },
        { genericName: { $regex: req.query.search, $options: 'i' } },
        { symptoms: { $regex: req.query.search, $options: 'i' } },
        { description: { $regex: req.query.search, $options: 'i' } }
      ];
    }

    // Build sort object
    let sort = {};
    switch (req.query.sort) {
      case 'name':
        sort = { name: 1 };
        break;
      case 'price':
        sort = { 'pricing.sellingPrice': 1 };
        break;
      case 'rating':
        sort = { 'ratings.average': -1 };
        break;
      case 'sales':
        sort = { salesCount: -1 };
        break;
      case 'newest':
        sort = { createdAt: -1 };
        break;
      default:
        sort = { 'ratings.average': -1, salesCount: -1 };
    }

    // Execute query
    const medicines = await Medicine.find(filter)
      .select('-processedSymptoms -__v')
      .sort(sort)
      .skip(skip)
      .limit(limit)
      .lean();

    // Get total count for pagination
    const total = await Medicine.countDocuments(filter);

    // Calculate pagination info
    const totalPages = Math.ceil(total / limit);
    const hasNextPage = page < totalPages;
    const hasPrevPage = page > 1;

    res.status(200).json({
      success: true,
      data: medicines,
      pagination: {
        currentPage: page,
        totalPages,
        totalItems: total,
        itemsPerPage: limit,
        hasNextPage,
        hasPrevPage
      }
    });
  } catch (error) {
    next(error);
  }
});

// @desc    Get featured medicines
// @route   GET /api/medicines/featured
// @access  Public
router.get('/featured', async (req, res, next) => {
  try {
    const medicines = await Medicine.findFeatured()
      .select('-processedSymptoms -__v')
      .limit(12)
      .lean();

    res.status(200).json({
      success: true,
      data: medicines
    });
  } catch (error) {
    next(error);
  }
});

// @desc    Get medicine categories
// @route   GET /api/medicines/categories
// @access  Public
router.get('/categories', async (req, res, next) => {
  try {
    const categories = await Medicine.distinct('category', { isActive: true });
    
    // Get count for each category
    const categoriesWithCount = await Promise.all(
      categories.map(async (category) => {
        const count = await Medicine.countDocuments({ 
          category, 
          isActive: true,
          'inventory.stock': { $gt: 0 }
        });
        return { name: category, count };
      })
    );

    res.status(200).json({
      success: true,
      data: categoriesWithCount.sort((a, b) => b.count - a.count)
    });
  } catch (error) {
    next(error);
  }
});

// @desc    Get medicines by category
// @route   GET /api/medicines/category/:category
// @access  Public
router.get('/category/:category', [
  query('page').optional().isInt({ min: 1 }),
  query('limit').optional().isInt({ min: 1, max: 50 })
], async (req, res, next) => {
  try {
    const { category } = req.params;
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const skip = (page - 1) * limit;

    const medicines = await Medicine.findByCategory(category)
      .select('-processedSymptoms -__v')
      .skip(skip)
      .limit(limit)
      .lean();

    const total = await Medicine.countDocuments({ 
      category, 
      isActive: true,
      'inventory.stock': { $gt: 0 }
    });

    res.status(200).json({
      success: true,
      data: medicines,
      pagination: {
        currentPage: page,
        totalPages: Math.ceil(total / limit),
        totalItems: total,
        itemsPerPage: limit
      }
    });
  } catch (error) {
    next(error);
  }
});

// @desc    Search medicines by symptoms
// @route   GET /api/medicines/search/symptoms
// @access  Public
router.get('/search/symptoms', [
  query('q').notEmpty().withMessage('Search query is required'),
  query('limit').optional().isInt({ min: 1, max: 50 })
], async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        error: 'Validation failed',
        details: errors.array()
      });
    }

    const { q } = req.query;
    const limit = parseInt(req.query.limit) || 10;

    const medicines = await Medicine.findBySymptoms(q)
      .select('-processedSymptoms -__v')
      .limit(limit)
      .lean();

    res.status(200).json({
      success: true,
      data: medicines,
      searchQuery: q
    });
  } catch (error) {
    next(error);
  }
});

// @desc    Get single medicine
// @route   GET /api/medicines/:id
// @access  Public
router.get('/:id', optionalAuth, async (req, res, next) => {
  try {
    const medicine = await Medicine.findById(req.params.id)
      .select('-processedSymptoms -__v')
      .lean();

    if (!medicine) {
      return res.status(404).json({
        success: false,
        error: 'Medicine not found'
      });
    }

    if (!medicine.isActive) {
      return res.status(404).json({
        success: false,
        error: 'Medicine not available'
      });
    }

    // Increment view count (fire and forget)
    Medicine.findByIdAndUpdate(req.params.id, { $inc: { views: 1 } }).exec();

    // Get related medicines
    const relatedMedicines = await Medicine.find({
      _id: { $ne: medicine._id },
      category: medicine.category,
      isActive: true,
      'inventory.stock': { $gt: 0 }
    })
      .select('name images pricing ratings')
      .limit(6)
      .lean();

    res.status(200).json({
      success: true,
      data: {
        ...medicine,
        relatedMedicines
      }
    });
  } catch (error) {
    next(error);
  }
});

// @desc    Create medicine (Admin only)
// @route   POST /api/medicines
// @access  Private/Admin
router.post('/', protect, authorize('admin'), [
  body('name').notEmpty().withMessage('Medicine name is required'),
  body('category').notEmpty().withMessage('Category is required'),
  body('description').notEmpty().withMessage('Description is required'),
  body('symptoms').isArray({ min: 1 }).withMessage('At least one symptom is required'),
  body('pricing.mrp').isFloat({ min: 0 }).withMessage('MRP must be non-negative'),
  body('pricing.sellingPrice').isFloat({ min: 0 }).withMessage('Selling price must be non-negative'),
  body('inventory.stock').isInt({ min: 0 }).withMessage('Stock must be non-negative')
], async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        error: 'Validation failed',
        details: errors.array()
      });
    }

    const medicine = await Medicine.create(req.body);

    res.status(201).json({
      success: true,
      data: medicine
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
