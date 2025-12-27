const mongoose = require('mongoose');

const cartItemSchema = new mongoose.Schema({
  medicine: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Medicine',
    required: true
  },
  quantity: {
    type: Number,
    required: true,
    min: [1, 'Quantity must be at least 1'],
    max: [100, 'Quantity cannot exceed 100']
  },
  addedAt: {
    type: Date,
    default: Date.now
  }
});

const cartSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    unique: true
  },
  items: [cartItemSchema],
  lastUpdated: {
    type: Date,
    default: Date.now
  },
  expiresAt: {
    type: Date,
    default: function() {
      // Cart expires after 30 days of inactivity
      return new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
    }
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Virtual for total items count
cartSchema.virtual('totalItems').get(function() {
  return this.items.reduce((total, item) => total + item.quantity, 0);
});

// Virtual for unique items count
cartSchema.virtual('uniqueItems').get(function() {
  return this.items.length;
});

// Pre-save middleware to update lastUpdated and expiresAt
cartSchema.pre('save', function(next) {
  this.lastUpdated = new Date();
  this.expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
  next();
});

// Methods
cartSchema.methods.addItem = function(medicineId, quantity = 1) {
  const existingItem = this.items.find(item => 
    item.medicine.toString() === medicineId.toString()
  );
  
  if (existingItem) {
    existingItem.quantity += quantity;
    existingItem.addedAt = new Date();
  } else {
    this.items.push({
      medicine: medicineId,
      quantity: quantity,
      addedAt: new Date()
    });
  }
  
  return this.save();
};

cartSchema.methods.updateItemQuantity = function(medicineId, quantity) {
  const item = this.items.find(item => 
    item.medicine.toString() === medicineId.toString()
  );
  
  if (item) {
    if (quantity <= 0) {
      return this.removeItem(medicineId);
    } else {
      item.quantity = quantity;
      item.addedAt = new Date();
      return this.save();
    }
  }
  
  throw new Error('Item not found in cart');
};

cartSchema.methods.removeItem = function(medicineId) {
  this.items = this.items.filter(item => 
    item.medicine.toString() !== medicineId.toString()
  );
  return this.save();
};

cartSchema.methods.clearCart = function() {
  this.items = [];
  return this.save();
};

cartSchema.methods.getItemCount = function(medicineId) {
  const item = this.items.find(item => 
    item.medicine.toString() === medicineId.toString()
  );
  return item ? item.quantity : 0;
};

cartSchema.methods.hasItem = function(medicineId) {
  return this.items.some(item => 
    item.medicine.toString() === medicineId.toString()
  );
};

cartSchema.methods.calculateTotal = async function() {
  await this.populate('items.medicine', 'pricing inventory');
  
  let subtotal = 0;
  let totalDiscount = 0;
  let unavailableItems = [];
  
  for (const item of this.items) {
    if (!item.medicine || !item.medicine.isActive || item.medicine.inventory.stock < item.quantity) {
      unavailableItems.push(item);
      continue;
    }
    
    const itemTotal = item.medicine.pricing.sellingPrice * item.quantity;
    const itemDiscount = (item.medicine.pricing.mrp - item.medicine.pricing.sellingPrice) * item.quantity;
    
    subtotal += itemTotal;
    totalDiscount += itemDiscount;
  }
  
  return {
    subtotal,
    totalDiscount,
    total: subtotal,
    unavailableItems: unavailableItems.map(item => ({
      medicineId: item.medicine._id,
      medicineName: item.medicine.name,
      requestedQuantity: item.quantity,
      availableStock: item.medicine.inventory.stock
    }))
  };
};

cartSchema.methods.validateItems = async function() {
  await this.populate('items.medicine', 'name inventory isActive');
  
  const invalidItems = [];
  const validItems = [];
  
  for (const item of this.items) {
    if (!item.medicine || 
        !item.medicine.isActive || 
        item.medicine.inventory.stock < item.quantity) {
      invalidItems.push({
        medicineId: item.medicine._id,
        medicineName: item.medicine.name,
        requestedQuantity: item.quantity,
        availableStock: item.medicine.inventory.stock,
        reason: !item.medicine ? 'Medicine not found' :
                !item.medicine.isActive ? 'Medicine not available' :
                'Insufficient stock'
      });
    } else {
      validItems.push(item);
    }
  }
  
  return { validItems, invalidItems };
};

cartSchema.methods.removeInvalidItems = async function() {
  const { validItems } = await this.validateItems();
  this.items = validItems;
  return this.save();
};

cartSchema.methods.mergeCarts = function(otherCart) {
  for (const otherItem of otherCart.items) {
    const existingItem = this.items.find(item => 
      item.medicine.toString() === otherItem.medicine.toString()
    );
    
    if (existingItem) {
      existingItem.quantity += otherItem.quantity;
      existingItem.addedAt = new Date();
    } else {
      this.items.push({
        medicine: otherItem.medicine,
        quantity: otherItem.quantity,
        addedAt: new Date()
      });
    }
  }
  
  return this.save();
};

// Static methods
cartSchema.statics.findByUser = function(userId) {
  return this.findOne({ user: userId })
    .populate('user', 'name email phone')
    .populate('items.medicine', 'name images pricing inventory isActive');
};

cartSchema.statics.createOrUpdate = async function(userId, medicineId, quantity) {
  let cart = await this.findOne({ user: userId });
  
  if (!cart) {
    cart = new this({ user: userId });
  }
  
  await cart.addItem(medicineId, quantity);
  return cart;
};

cartSchema.statics.cleanupExpiredCarts = function() {
  return this.deleteMany({ expiresAt: { $lt: new Date() } });
};

// Indexes (user already indexed via unique: true)
cartSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
cartSchema.index({ lastUpdated: 1 });

module.exports = mongoose.model('Cart', cartSchema);
