const mongoose = require('mongoose');

const medicineSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Medicine name is required'],
    trim: true,
    maxlength: [200, 'Medicine name cannot exceed 200 characters']
  },
  genericName: {
    type: String,
    trim: true
  },
  brand: {
    type: String,
    trim: true
  },
  category: {
    type: String,
    required: [true, 'Category is required'],
    enum: [
      'Pain Relief',
      'Antibiotics',
      'Vitamins & Supplements',
      'Cold & Flu',
      'Digestive Health',
      'Heart & Blood Pressure',
      'Diabetes',
      'Skin Care',
      'Eye Care',
      'Mental Health',
      'Respiratory',
      'Allergy',
      'Cancer Treatment',
      'Hormonal',
      'Pediatric',
      'Other'
    ]
  },
  subcategory: String,
  description: {
    type: String,
    required: [true, 'Description is required']
  },
  symptoms: {
    type: [String],
    required: [true, 'Symptoms are required'],
    validate: {
      validator: function(v) {
        return v && v.length > 0;
      },
      message: 'At least one symptom must be specified'
    }
  },
  processedSymptoms: {
    type: String, // For AI matching - preprocessed text
    index: true
  },
  dosage: {
    strength: String, // e.g., "500mg", "10ml"
    form: {
      type: String,
      enum: ['tablet', 'capsule', 'syrup', 'injection', 'cream', 'drops', 'inhaler', 'patch', 'other']
    },
    instructions: String,
    frequency: String, // e.g., "twice daily", "as needed"
    duration: String // e.g., "7 days", "until finished"
  },
  composition: {
    activeIngredients: [{
      name: String,
      quantity: String
    }],
    inactiveIngredients: [String]
  },
  pricing: {
    mrp: {
      type: Number,
      required: [true, 'MRP is required'],
      min: [0, 'Price cannot be negative']
    },
    sellingPrice: {
      type: Number,
      required: [true, 'Selling price is required'],
      min: [0, 'Price cannot be negative']
    },
    discount: {
      type: Number,
      default: 0,
      min: [0, 'Discount cannot be negative'],
      max: [100, 'Discount cannot exceed 100%']
    },
    currency: {
      type: String,
      default: 'PKR'
    }
  },
  inventory: {
    stock: {
      type: Number,
      required: [true, 'Stock quantity is required'],
      min: [0, 'Stock cannot be negative'],
      default: 0
    },
    lowStockThreshold: {
      type: Number,
      default: 10
    },
    expiryDate: Date,
    batchNumber: String,
    supplier: String
  },
  images: [{
    url: String,
    alt: String,
    isPrimary: { type: Boolean, default: false }
  }],
  prescriptionRequired: {
    type: Boolean,
    default: false
  },
  ageRestrictions: {
    minAge: Number,
    maxAge: Number,
    pregnancyCategory: {
      type: String,
      enum: ['A', 'B', 'C', 'D', 'X', 'N/A']
    }
  },
  contraindications: [String],
  sideEffects: [String],
  interactions: [String],
  storage: {
    temperature: String,
    conditions: String,
    shelfLife: String
  },
  manufacturer: {
    name: String,
    country: String,
    licenseNumber: String
  },
  ratings: {
    average: {
      type: Number,
      default: 0,
      min: 0,
      max: 5
    },
    count: {
      type: Number,
      default: 0
    }
  },
  tags: [String],
  isActive: {
    type: Boolean,
    default: true
  },
  isFeatured: {
    type: Boolean,
    default: false
  },
  salesCount: {
    type: Number,
    default: 0
  },
  views: {
    type: Number,
    default: 0
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Virtual for reviews
medicineSchema.virtual('reviews', {
  ref: 'Review',
  localField: '_id',
  foreignField: 'medicine'
});

// Virtual for discount amount
medicineSchema.virtual('discountAmount').get(function() {
  return this.pricing.mrp - this.pricing.sellingPrice;
});

// Virtual for stock status
medicineSchema.virtual('stockStatus').get(function() {
  if (this.inventory.stock === 0) return 'out-of-stock';
  if (this.inventory.stock <= this.inventory.lowStockThreshold) return 'low-stock';
  return 'in-stock';
});

// Virtual for primary image
medicineSchema.virtual('primaryImage').get(function() {
  if (!this.images || this.images.length === 0) return null;
  const primary = this.images.find(img => img.isPrimary);
  if (primary) return primary.url;
  return this.images[0] ? this.images[0].url : null;
});

// Pre-save middleware to calculate discount and process symptoms
medicineSchema.pre('save', function(next) {
  // Calculate discount percentage
  if (this.pricing.mrp && this.pricing.sellingPrice) {
    this.pricing.discount = Math.round(((this.pricing.mrp - this.pricing.sellingPrice) / this.pricing.mrp) * 100);
  }
  
  // Process symptoms for AI matching
  if (this.symptoms && this.symptoms.length > 0) {
    this.processedSymptoms = this.symptoms.join(' ').toLowerCase()
      .replace(/[^\w\s]/g, '')
      .replace(/\s+/g, ' ')
      .trim();
  }
  
  next();
});

// Methods
medicineSchema.methods.updateStock = function(quantity) {
  this.inventory.stock += quantity;
  return this.save();
};

medicineSchema.methods.incrementViews = function() {
  this.views += 1;
  return this.save({ validateBeforeSave: false });
};

medicineSchema.methods.incrementSales = function(quantity = 1) {
  this.salesCount += quantity;
  return this.save({ validateBeforeSave: false });
};

// Static methods
medicineSchema.statics.findBySymptoms = function(symptoms) {
  const processedSymptoms = symptoms.toLowerCase()
    .replace(/[^\w\s]/g, '')
    .replace(/\s+/g, ' ')
    .trim();

  return this.find({
    $and: [
      { isActive: true },
      { 'inventory.stock': { $gt: 0 } },
      { processedSymptoms: { $regex: processedSymptoms, $options: 'i' } }
    ]
  }).sort({ 'ratings.average': -1, salesCount: -1 });
};

medicineSchema.statics.findFeatured = function() {
  return this.find({
    isFeatured: true,
    isActive: true,
    'inventory.stock': { $gt: 0 }
  }).sort({ 'ratings.average': -1 });
};

medicineSchema.statics.findByCategory = function(category) {
  return this.find({
    category: category,
    isActive: true,
    'inventory.stock': { $gt: 0 }
  }).sort({ 'ratings.average': -1, salesCount: -1 });
};

// Indexes for better performance
medicineSchema.index({ name: 'text', genericName: 'text', symptoms: 'text' });
medicineSchema.index({ category: 1 });
medicineSchema.index({ 'pricing.sellingPrice': 1 });
medicineSchema.index({ 'inventory.stock': 1 });
medicineSchema.index({ isActive: 1 });
medicineSchema.index({ isFeatured: 1 });
medicineSchema.index({ prescriptionRequired: 1 });
medicineSchema.index({ 'ratings.average': -1 });
medicineSchema.index({ salesCount: -1 });
medicineSchema.index({ createdAt: -1 });
// processedSymptoms already indexed via index: true in schema

module.exports = mongoose.model('Medicine', medicineSchema);
