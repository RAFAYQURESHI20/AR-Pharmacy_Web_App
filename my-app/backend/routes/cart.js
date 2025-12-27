const express = require('express');
const { body, validationResult } = require('express-validator');
const Cart = require('../models/Cart');
const Medicine = require('../models/Medicine');
const { protect } = require('../middleware/auth');

const router = express.Router();

// @desc    Get user's cart
// @route   GET /api/cart
// @access  Private
router.get('/', protect, async (req, res, next) => {
  try {
    let cart = await Cart.findByUser(req.user._id);

    if (!cart) {
      cart = new Cart({ user: req.user._id, items: [] });
      await cart.save();
    }

    // Validate cart items and remove invalid ones
    await cart.removeInvalidItems();

    // Calculate totals
    const totals = await cart.calculateTotal();

    res.status(200).json({
      success: true,
      data: {
        cart,
        totals
      }
    });
  } catch (error) {
    next(error);
  }
});

// @desc    Add item to cart
// @route   POST /api/cart/add
// @access  Private
router.post('/add', protect, [
  body('medicineId')
    .isMongoId()
    .withMessage('Valid medicine ID is required'),
  body('quantity')
    .isInt({ min: 1, max: 100 })
    .withMessage('Quantity must be between 1 and 100')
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

    const { medicineId, quantity } = req.body;

    // Check if medicine exists and is available
    const medicine = await Medicine.findById(medicineId);
    if (!medicine) {
      return res.status(404).json({
        success: false,
        error: 'Medicine not found'
      });
    }

    if (!medicine.isActive) {
      return res.status(400).json({
        success: false,
        error: 'Medicine is not available'
      });
    }

    if (medicine.inventory.stock < quantity) {
      return res.status(400).json({
        success: false,
        error: `Only ${medicine.inventory.stock} items available in stock`
      });
    }

    // Get or create cart
    let cart = await Cart.findOne({ user: req.user._id });
    if (!cart) {
      cart = new Cart({ user: req.user._id });
    }

    // Check if adding this quantity would exceed stock
    const currentQuantity = cart.getItemCount(medicineId);
    const totalQuantity = currentQuantity + quantity;

    if (totalQuantity > medicine.inventory.stock) {
      return res.status(400).json({
        success: false,
        error: `Cannot add ${quantity} items. Only ${medicine.inventory.stock - currentQuantity} more can be added`
      });
    }

    // Add item to cart
    await cart.addItem(medicineId, quantity);

    // Populate cart items for response
    await cart.populate('items.medicine', 'name images pricing inventory isActive');

    // Calculate totals
    const totals = await cart.calculateTotal();

    res.status(200).json({
      success: true,
      message: 'Item added to cart successfully',
      data: {
        cart,
        totals
      }
    });
  } catch (error) {
    next(error);
  }
});

// @desc    Update item quantity in cart
// @route   PUT /api/cart/update
// @access  Private
router.put('/update', protect, [
  body('medicineId')
    .isMongoId()
    .withMessage('Valid medicine ID is required'),
  body('quantity')
    .isInt({ min: 0, max: 100 })
    .withMessage('Quantity must be between 0 and 100')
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

    const { medicineId, quantity } = req.body;

    // Get cart
    const cart = await Cart.findOne({ user: req.user._id });
    if (!cart) {
      return res.status(404).json({
        success: false,
        error: 'Cart not found'
      });
    }

    // If quantity is 0, remove item
    if (quantity === 0) {
      await cart.removeItem(medicineId);
    } else {
      // Check medicine availability
      const medicine = await Medicine.findById(medicineId);
      if (!medicine || !medicine.isActive) {
        return res.status(400).json({
          success: false,
          error: 'Medicine is not available'
        });
      }

      if (medicine.inventory.stock < quantity) {
        return res.status(400).json({
          success: false,
          error: `Only ${medicine.inventory.stock} items available in stock`
        });
      }

      await cart.updateItemQuantity(medicineId, quantity);
    }

    // Populate cart items for response
    await cart.populate('items.medicine', 'name images pricing inventory isActive');

    // Calculate totals
    const totals = await cart.calculateTotal();

    res.status(200).json({
      success: true,
      message: 'Cart updated successfully',
      data: {
        cart,
        totals
      }
    });
  } catch (error) {
    next(error);
  }
});

// @desc    Remove item from cart
// @route   DELETE /api/cart/remove/:medicineId
// @access  Private
router.delete('/remove/:medicineId', protect, async (req, res, next) => {
  try {
    const { medicineId } = req.params;

    // Validate medicine ID
    if (!medicineId.match(/^[0-9a-fA-F]{24}$/)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid medicine ID'
      });
    }

    // Get cart
    const cart = await Cart.findOne({ user: req.user._id });
    if (!cart) {
      return res.status(404).json({
        success: false,
        error: 'Cart not found'
      });
    }

    // Remove item
    await cart.removeItem(medicineId);

    // Populate cart items for response
    await cart.populate('items.medicine', 'name images pricing inventory isActive');

    // Calculate totals
    const totals = await cart.calculateTotal();

    res.status(200).json({
      success: true,
      message: 'Item removed from cart successfully',
      data: {
        cart,
        totals
      }
    });
  } catch (error) {
    next(error);
  }
});

// @desc    Clear entire cart
// @route   DELETE /api/cart/clear
// @access  Private
router.delete('/clear', protect, async (req, res, next) => {
  try {
    // Get cart
    const cart = await Cart.findOne({ user: req.user._id });
    if (!cart) {
      return res.status(404).json({
        success: false,
        error: 'Cart not found'
      });
    }

    // Clear cart
    await cart.clearCart();

    res.status(200).json({
      success: true,
      message: 'Cart cleared successfully',
      data: {
        cart,
        totals: {
          subtotal: 0,
          totalDiscount: 0,
          total: 0,
          unavailableItems: []
        }
      }
    });
  } catch (error) {
    next(error);
  }
});

// @desc    Get cart summary (item count and total)
// @route   GET /api/cart/summary
// @access  Private
router.get('/summary', protect, async (req, res, next) => {
  try {
    const cart = await Cart.findOne({ user: req.user._id });
    
    if (!cart) {
      return res.status(200).json({
        success: true,
        data: {
          totalItems: 0,
          uniqueItems: 0,
          total: 0
        }
      });
    }

    // Calculate totals
    const totals = await cart.calculateTotal();

    res.status(200).json({
      success: true,
      data: {
        totalItems: cart.totalItems,
        uniqueItems: cart.uniqueItems,
        total: totals.total
      }
    });
  } catch (error) {
    next(error);
  }
});

// @desc    Validate cart items (check availability and stock)
// @route   POST /api/cart/validate
// @access  Private
router.post('/validate', protect, async (req, res, next) => {
  try {
    const cart = await Cart.findOne({ user: req.user._id });
    
    if (!cart) {
      return res.status(404).json({
        success: false,
        error: 'Cart not found'
      });
    }

    const { validItems, invalidItems } = await cart.validateItems();

    res.status(200).json({
      success: true,
      data: {
        isValid: invalidItems.length === 0,
        validItems: validItems.length,
        invalidItems,
        totalItems: cart.items.length
      }
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
