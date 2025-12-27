const express = require('express');
const { body, validationResult } = require('express-validator');
const Order = require('../models/Order');
const Cart = require('../models/Cart');
const Medicine = require('../models/Medicine');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

// @desc    Create order from cart
// @route   POST /api/orders
// @access  Private
router.post('/', protect, [
  body('shippingAddress.name').notEmpty().withMessage('Recipient name is required'),
  body('shippingAddress.phone').notEmpty().withMessage('Phone number is required'),
  body('shippingAddress.street').notEmpty().withMessage('Street address is required'),
  body('shippingAddress.city').notEmpty().withMessage('City is required'),
  body('shippingAddress.state').notEmpty().withMessage('State is required'),
  body('shippingAddress.zipCode').notEmpty().withMessage('ZIP code is required'),
  body('paymentInfo.method').isIn(['card', 'cash', 'bank_transfer', 'wallet']).withMessage('Invalid payment method')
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

    // Get user's cart
    const cart = await Cart.findByUser(req.user._id);
    if (!cart || cart.items.length === 0) {
      return res.status(400).json({
        success: false,
        error: 'Cart is empty'
      });
    }

    // Validate cart items
    const { validItems, invalidItems } = await cart.validateItems();
    if (invalidItems.length > 0) {
      return res.status(400).json({
        success: false,
        error: 'Some items in cart are no longer available',
        invalidItems
      });
    }

    // Calculate totals
    const totals = await cart.calculateTotal();

    // Create order items
    const orderItems = validItems.map(item => ({
      medicine: item.medicine._id,
      quantity: item.quantity,
      price: item.medicine.pricing.sellingPrice,
      discount: item.medicine.pricing.mrp - item.medicine.pricing.sellingPrice
    }));

    // Create order
    const orderData = {
      user: req.user._id,
      items: orderItems,
      pricing: {
        subtotal: totals.subtotal,
        discount: totals.totalDiscount,
        tax: totals.subtotal * 0.05, // 5% tax
        deliveryFee: totals.subtotal > 1000 ? 0 : 50, // Free delivery above 1000
        total: 0 // Will be calculated
      },
      shippingAddress: req.body.shippingAddress,
      paymentInfo: {
        method: req.body.paymentInfo.method,
        status: 'pending'
      },
      notes: {
        customerNote: req.body.customerNote
      }
    };

    // Calculate final total
    orderData.pricing.total = orderData.pricing.subtotal - orderData.pricing.discount + 
                             orderData.pricing.tax + orderData.pricing.deliveryFee;

    const order = await Order.create(orderData);

    // Update medicine stock and sales count
    for (const item of validItems) {
      await Medicine.findByIdAndUpdate(item.medicine._id, {
        $inc: { 
          'inventory.stock': -item.quantity,
          salesCount: item.quantity
        }
      });
    }

    // Clear cart
    await cart.clearCart();

    // Populate order for response
    await order.populate('items.medicine', 'name images pricing');

    res.status(201).json({
      success: true,
      message: 'Order created successfully',
      data: order
    });
  } catch (error) {
    next(error);
  }
});

// @desc    Get user's orders (alternative route)
// @route   GET /api/orders/user
// @access  Private
router.get('/user', protect, async (req, res, next) => {
  try {
    console.log('🔍 Fetching orders for user:', req.user._id);

    const orders = await Order.find({ user: req.user._id })
      .populate('items.medicine', 'name images pricing')
      .sort({ createdAt: -1 });

    console.log('📦 Found orders:', orders.length);

    res.status(200).json({
      success: true,
      count: orders.length,
      data: orders
    });
  } catch (error) {
    console.error('❌ Error fetching user orders:', error);
    next(error);
  }
});

// @desc    Get user's orders
// @route   GET /api/orders
// @access  Private
router.get('/', protect, async (req, res, next) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;

    const orders = await Order.findByUser(req.user._id)
      .skip(skip)
      .limit(limit);

    const total = await Order.countDocuments({ user: req.user._id });

    res.status(200).json({
      success: true,
      data: orders,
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

// @desc    Get single order
// @route   GET /api/orders/:id
// @access  Private
router.get('/:id', protect, async (req, res, next) => {
  try {
    const order = await Order.findById(req.params.id)
      .populate('items.medicine', 'name images pricing')
      .populate('prescription')
      .populate('user', 'name email phone');

    if (!order) {
      return res.status(404).json({
        success: false,
        error: 'Order not found'
      });
    }

    // Check if user owns the order or is admin
    if (order.user._id.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        error: 'Not authorized to access this order'
      });
    }

    res.status(200).json({
      success: true,
      data: order
    });
  } catch (error) {
    next(error);
  }
});

// @desc    Cancel order
// @route   PUT /api/orders/:id/cancel
// @access  Private
router.put('/:id/cancel', protect, async (req, res, next) => {
  try {
    const order = await Order.findById(req.params.id);

    if (!order) {
      return res.status(404).json({
        success: false,
        error: 'Order not found'
      });
    }

    // Check if user owns the order
    if (order.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        error: 'Not authorized to cancel this order'
      });
    }

    // Check if order can be cancelled
    if (!order.canBeCancelled()) {
      return res.status(400).json({
        success: false,
        error: 'Order cannot be cancelled at this stage'
      });
    }

    // Update order status
    await order.updateStatus('cancelled', 'Cancelled by customer', req.user._id);

    // Restore medicine stock
    for (const item of order.items) {
      await Medicine.findByIdAndUpdate(item.medicine, {
        $inc: { 
          'inventory.stock': item.quantity,
          salesCount: -item.quantity
        }
      });
    }

    res.status(200).json({
      success: true,
      message: 'Order cancelled successfully',
      data: order
    });
  } catch (error) {
    next(error);
  }
});

// Admin routes

// @desc    Get all orders (Admin only)
// @route   GET /api/orders/admin/all
// @access  Private/Admin
router.get('/admin/all', protect, authorize('admin'), async (req, res, next) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const skip = (page - 1) * limit;

    const filter = {};
    if (req.query.status) filter.status = req.query.status;
    if (req.query.paymentStatus) filter['paymentInfo.status'] = req.query.paymentStatus;

    const orders = await Order.find(filter)
      .populate('user', 'name email phone')
      .populate('items.medicine', 'name')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);

    const total = await Order.countDocuments(filter);

    res.status(200).json({
      success: true,
      data: orders,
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

// @desc    Update order status (Admin only)
// @route   PUT /api/orders/:id/status
// @access  Private/Admin
router.put('/:id/status', protect, authorize('admin', 'pharmacist'), [
  body('status').isIn([
    'pending', 'confirmed', 'processing', 'prescription_verified', 
    'packed', 'shipped', 'out_for_delivery', 'delivered', 'cancelled', 'returned'
  ]).withMessage('Invalid status'),
  body('note').optional().isString().withMessage('Note must be a string')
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

    const order = await Order.findById(req.params.id);

    if (!order) {
      return res.status(404).json({
        success: false,
        error: 'Order not found'
      });
    }

    await order.updateStatus(req.body.status, req.body.note, req.user._id);

    res.status(200).json({
      success: true,
      message: 'Order status updated successfully',
      data: order
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
