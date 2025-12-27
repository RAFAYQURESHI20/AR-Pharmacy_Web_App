const mongoose = require('mongoose');

const orderItemSchema = new mongoose.Schema({
  medicine: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Medicine',
    required: true
  },
  quantity: {
    type: Number,
    required: true,
    min: [1, 'Quantity must be at least 1']
  },
  price: {
    type: Number,
    required: true,
    min: [0, 'Price cannot be negative']
  },
  discount: {
    type: Number,
    default: 0,
    min: [0, 'Discount cannot be negative']
  }
});

const orderSchema = new mongoose.Schema({
  orderNumber: {
    type: String,
    unique: true
  },
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  items: [orderItemSchema],
  prescription: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Prescription'
  },
  pricing: {
    subtotal: {
      type: Number,
      required: true,
      min: [0, 'Subtotal cannot be negative']
    },
    discount: {
      type: Number,
      default: 0,
      min: [0, 'Discount cannot be negative']
    },
    tax: {
      type: Number,
      default: 0,
      min: [0, 'Tax cannot be negative']
    },
    deliveryFee: {
      type: Number,
      default: 0,
      min: [0, 'Delivery fee cannot be negative']
    },
    total: {
      type: Number,
      required: true,
      min: [0, 'Total cannot be negative']
    }
  },
  shippingAddress: {
    name: { type: String, required: true },
    phone: { type: String, required: true },
    street: { type: String, required: true },
    city: { type: String, required: true },
    state: { type: String, required: true },
    zipCode: { type: String, required: true },
    country: { type: String, default: 'Pakistan' },
    landmark: String,
    addressType: {
      type: String,
      enum: ['home', 'office', 'other'],
      default: 'home'
    }
  },
  paymentInfo: {
    method: {
      type: String,
      enum: ['card', 'cash', 'bank_transfer', 'wallet'],
      required: true
    },
    status: {
      type: String,
      enum: ['pending', 'completed', 'failed', 'refunded'],
      default: 'pending'
    },
    transactionId: String,
    paidAt: Date,
    refundedAt: Date,
    refundAmount: Number
  },
  status: {
    type: String,
    enum: [
      'pending',
      'confirmed',
      'processing',
      'prescription_verified',
      'packed',
      'shipped',
      'out_for_delivery',
      'delivered',
      'cancelled',
      'returned'
    ],
    default: 'pending'
  },
  statusHistory: [{
    status: String,
    timestamp: { type: Date, default: Date.now },
    note: String,
    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    }
  }],
  deliveryInfo: {
    estimatedDelivery: Date,
    actualDelivery: Date,
    deliveryPartner: String,
    trackingNumber: String,
    deliveryInstructions: String,
    deliveredTo: String,
    deliveryProof: String // URL to delivery photo/signature
  },
  notes: {
    customerNote: String,
    pharmacistNote: String,
    deliveryNote: String
  },
  isUrgent: {
    type: Boolean,
    default: false
  },
  loyaltyPointsEarned: {
    type: Number,
    default: 0
  },
  loyaltyPointsUsed: {
    type: Number,
    default: 0
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Virtual for total items count
orderSchema.virtual('totalItems').get(function() {
  return this.items.reduce((total, item) => total + item.quantity, 0);
});

// Virtual for order age
orderSchema.virtual('orderAge').get(function() {
  return Date.now() - this.createdAt;
});

// Pre-save middleware to generate order number
orderSchema.pre('save', async function(next) {
  if (this.isNew && !this.orderNumber) {
    try {
      const count = await this.constructor.countDocuments();
      const timestamp = Date.now().toString().slice(-6);
      const orderCount = (count + 1).toString().padStart(4, '0');
      this.orderNumber = `AR${timestamp}${orderCount}`;

      // Add initial status to history
      this.statusHistory.push({
        status: this.status,
        timestamp: new Date(),
        note: 'Order created'
      });
    } catch (error) {
      return next(error);
    }
  }
  next();
});

// Methods
orderSchema.methods.updateStatus = function(newStatus, note, updatedBy) {
  this.status = newStatus;
  this.statusHistory.push({
    status: newStatus,
    timestamp: new Date(),
    note: note,
    updatedBy: updatedBy
  });
  
  // Update specific timestamps
  if (newStatus === 'delivered') {
    this.deliveryInfo.actualDelivery = new Date();
  }
  if (newStatus === 'cancelled') {
    this.paymentInfo.status = 'refunded';
    this.paymentInfo.refundedAt = new Date();
  }
  
  return this.save();
};

orderSchema.methods.calculateTotal = function() {
  const subtotal = this.items.reduce((total, item) => {
    return total + (item.price * item.quantity);
  }, 0);
  
  this.pricing.subtotal = subtotal;
  this.pricing.total = subtotal - this.pricing.discount + this.pricing.tax + this.pricing.deliveryFee;
  
  return this.pricing.total;
};

orderSchema.methods.canBeCancelled = function() {
  const cancellableStatuses = ['pending', 'confirmed', 'processing'];
  return cancellableStatuses.includes(this.status);
};

orderSchema.methods.canBeReturned = function() {
  const returnableStatuses = ['delivered'];
  const daysSinceDelivery = (Date.now() - this.deliveryInfo.actualDelivery) / (1000 * 60 * 60 * 24);
  return returnableStatuses.includes(this.status) && daysSinceDelivery <= 7;
};

// Static methods
orderSchema.statics.findByUser = function(userId) {
  return this.find({ user: userId })
    .populate('items.medicine', 'name images pricing')
    .populate('prescription')
    .sort({ createdAt: -1 });
};

orderSchema.statics.findPendingOrders = function() {
  return this.find({ 
    status: { $in: ['pending', 'confirmed', 'processing'] }
  })
    .populate('user', 'name email phone')
    .populate('items.medicine', 'name')
    .sort({ isUrgent: -1, createdAt: 1 });
};

// Indexes (orderNumber already indexed via unique: true)
orderSchema.index({ user: 1, createdAt: -1 });
orderSchema.index({ status: 1 });
orderSchema.index({ 'paymentInfo.status': 1 });
orderSchema.index({ createdAt: -1 });
orderSchema.index({ isUrgent: 1 });

module.exports = mongoose.model('Order', orderSchema);
