const mongoose = require('mongoose');

const prescriptionSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  prescriptionNumber: {
    type: String,
    unique: true,
    required: true
  },
  patientInfo: {
    name: {
      type: String,
      required: [true, 'Patient name is required'],
      trim: true
    },
    age: {
      type: Number,
      min: [0, 'Age cannot be negative'],
      max: [150, 'Age cannot exceed 150']
    },
    gender: {
      type: String,
      enum: ['male', 'female', 'other']
    },
    weight: Number,
    allergies: [String],
    medicalHistory: [String]
  },
  doctorInfo: {
    name: {
      type: String,
      required: [true, 'Doctor name is required'],
      trim: true
    },
    licenseNumber: String,
    specialization: String,
    hospital: String,
    phone: String,
    email: String
  },
  medications: [{
    medicineName: {
      type: String,
      required: true,
      trim: true
    },
    genericName: String,
    dosage: {
      strength: String, // e.g., "500mg"
      frequency: String, // e.g., "twice daily"
      duration: String, // e.g., "7 days"
      instructions: String // e.g., "take with food"
    },
    quantity: {
      type: Number,
      required: true,
      min: [1, 'Quantity must be at least 1']
    },
    refills: {
      type: Number,
      default: 0,
      min: [0, 'Refills cannot be negative']
    },
    isSubstitutable: {
      type: Boolean,
      default: true
    },
    medicine: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Medicine'
    }
  }],
  prescriptionDetails: {
    type: String,
    required: [true, 'Prescription details are required']
  },
  additionalNotes: String,
  files: [{
    url: {
      type: String,
      required: true
    },
    filename: String,
    fileType: {
      type: String,
      enum: ['pdf', 'image'],
      required: true
    },
    uploadedAt: {
      type: Date,
      default: Date.now
    }
  }],
  status: {
    type: String,
    enum: [
      'submitted',
      'under_review',
      'verified',
      'rejected',
      'partially_filled',
      'filled',
      'expired'
    ],
    default: 'submitted'
  },
  verification: {
    verifiedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    verifiedAt: Date,
    verificationNotes: String,
    rejectionReason: String
  },
  validity: {
    issuedDate: {
      type: Date,
      required: true
    },
    expiryDate: {
      type: Date,
      required: true
    },
    isValid: {
      type: Boolean,
      default: true
    }
  },
  orders: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Order'
  }],
  priority: {
    type: String,
    enum: ['low', 'normal', 'high', 'urgent'],
    default: 'normal'
  },
  estimatedCost: {
    type: Number,
    min: [0, 'Cost cannot be negative']
  },
  actualCost: {
    type: Number,
    min: [0, 'Cost cannot be negative']
  },
  insurance: {
    provider: String,
    policyNumber: String,
    coveragePercentage: {
      type: Number,
      min: [0, 'Coverage cannot be negative'],
      max: [100, 'Coverage cannot exceed 100%']
    }
  },
  followUp: {
    required: {
      type: Boolean,
      default: false
    },
    date: Date,
    notes: String
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Virtual for total medications count
prescriptionSchema.virtual('totalMedications').get(function() {
  return this.medications.length;
});

// Virtual for total quantity
prescriptionSchema.virtual('totalQuantity').get(function() {
  return this.medications.reduce((total, med) => total + med.quantity, 0);
});

// Virtual for prescription age
prescriptionSchema.virtual('prescriptionAge').get(function() {
  return Date.now() - this.createdAt;
});

// Virtual for days until expiry
prescriptionSchema.virtual('daysUntilExpiry').get(function() {
  return Math.ceil((this.validity.expiryDate - Date.now()) / (1000 * 60 * 60 * 24));
});

// Pre-save middleware
prescriptionSchema.pre('save', async function(next) {
  if (this.isNew) {
    // Generate prescription number
    const count = await this.constructor.countDocuments();
    this.prescriptionNumber = `RX${Date.now().toString().slice(-6)}${(count + 1).toString().padStart(4, '0')}`;
    
    // Set default expiry date (30 days from issue date)
    if (!this.validity.expiryDate && this.validity.issuedDate) {
      this.validity.expiryDate = new Date(this.validity.issuedDate.getTime() + (30 * 24 * 60 * 60 * 1000));
    }
  }
  
  // Check if prescription is still valid
  if (this.validity.expiryDate && this.validity.expiryDate < new Date()) {
    this.validity.isValid = false;
    if (this.status !== 'expired') {
      this.status = 'expired';
    }
  }
  
  next();
});

// Methods
prescriptionSchema.methods.verify = function(verifiedBy, notes) {
  this.status = 'verified';
  this.verification.verifiedBy = verifiedBy;
  this.verification.verifiedAt = new Date();
  this.verification.verificationNotes = notes;
  return this.save();
};

prescriptionSchema.methods.reject = function(verifiedBy, reason) {
  this.status = 'rejected';
  this.verification.verifiedBy = verifiedBy;
  this.verification.verifiedAt = new Date();
  this.verification.rejectionReason = reason;
  return this.save();
};

prescriptionSchema.methods.addOrder = function(orderId) {
  if (!this.orders.includes(orderId)) {
    this.orders.push(orderId);
    return this.save();
  }
  return Promise.resolve(this);
};

prescriptionSchema.methods.calculateEstimatedCost = async function() {
  const Medicine = mongoose.model('Medicine');
  let totalCost = 0;
  
  for (const medication of this.medications) {
    if (medication.medicine) {
      const medicine = await Medicine.findById(medication.medicine);
      if (medicine) {
        totalCost += medicine.pricing.sellingPrice * medication.quantity;
      }
    }
  }
  
  this.estimatedCost = totalCost;
  return this.save();
};

prescriptionSchema.methods.isExpired = function() {
  return this.validity.expiryDate < new Date();
};

prescriptionSchema.methods.canBeRefilled = function() {
  return this.validity.isValid && 
         !this.isExpired() && 
         ['verified', 'filled'].includes(this.status);
};

// Static methods
prescriptionSchema.statics.findByUser = function(userId) {
  return this.find({ user: userId })
    .populate('verification.verifiedBy', 'name')
    .populate('medications.medicine', 'name pricing')
    .sort({ createdAt: -1 });
};

prescriptionSchema.statics.findPendingVerification = function() {
  return this.find({ 
    status: { $in: ['submitted', 'under_review'] }
  })
    .populate('user', 'name email phone')
    .sort({ priority: 1, createdAt: 1 });
};

prescriptionSchema.statics.findExpiringSoon = function(days = 7) {
  const futureDate = new Date();
  futureDate.setDate(futureDate.getDate() + days);
  
  return this.find({
    'validity.expiryDate': { $lte: futureDate },
    'validity.isValid': true,
    status: { $in: ['verified', 'partially_filled'] }
  });
};

// Indexes (prescriptionNumber already indexed via unique: true)
prescriptionSchema.index({ user: 1, createdAt: -1 });
prescriptionSchema.index({ status: 1 });
prescriptionSchema.index({ 'validity.expiryDate': 1 });
prescriptionSchema.index({ 'validity.isValid': 1 });
prescriptionSchema.index({ priority: 1 });
prescriptionSchema.index({ createdAt: -1 });

module.exports = mongoose.model('Prescription', prescriptionSchema);
