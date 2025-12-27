const express = require('express');
const multer = require('multer');
const path = require('path');
const { body, validationResult } = require('express-validator');
const Prescription = require('../models/Prescription');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, 'uploads/prescriptions/');
  },
  filename: function (req, file, cb) {
    // Generate unique filename
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, 'prescription-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const fileFilter = (req, file, cb) => {
  // Check file type
  if (file.mimetype.startsWith('image/') || file.mimetype === 'application/pdf') {
    cb(null, true);
  } else {
    cb(new Error('Only images and PDF files are allowed!'), false);
  }
};

const upload = multer({
  storage: storage,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB limit
  },
  fileFilter: fileFilter
});

// @desc    Submit prescription from form
// @route   POST /api/prescriptions
// @access  Private
router.post('/', protect, upload.single('prescriptionFile'), [
  body('patientName').notEmpty().withMessage('Patient name is required'),
  body('doctorName').notEmpty().withMessage('Doctor name is required'),
  body('prescriptionDetails').notEmpty().withMessage('Prescription details are required')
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

    // Transform form data to match schema
    const issuedDate = new Date();
    const expiryDate = new Date(issuedDate.getTime() + (30 * 24 * 60 * 60 * 1000)); // 30 days from now

    // Generate prescription number
    const count = await Prescription.countDocuments();
    const prescriptionNumber = `RX${Date.now().toString().slice(-6)}${(count + 1).toString().padStart(4, '0')}`;

    const prescriptionData = {
      user: req.user._id,
      prescriptionNumber: prescriptionNumber,
      patientInfo: {
        name: req.body.patientName,
        age: req.body.patientAge ? parseInt(req.body.patientAge) : undefined,
        gender: req.body.patientGender || undefined
      },
      doctorInfo: {
        name: req.body.doctorName,
        licenseNumber: req.body.doctorLicense || undefined
      },
      prescriptionDetails: req.body.prescriptionDetails,
      validity: {
        issuedDate: issuedDate,
        expiryDate: expiryDate,
        isValid: true
      },
      notes: {
        patientNote: req.body.additionalNotes || ''
      }
    };

    // Add file information if uploaded
    if (req.file) {
      prescriptionData.files = [{
        url: req.file.path,
        filename: req.file.originalname,
        fileType: req.file.mimetype.startsWith('image/') ? 'image' : 'pdf',
        uploadedAt: new Date()
      }];
    }

    const prescription = await Prescription.create(prescriptionData);

    res.status(201).json({
      success: true,
      message: 'Prescription submitted successfully',
      data: prescription
    });
  } catch (error) {
    next(error);
  }
});

// @desc    Get user's prescriptions
// @route   GET /api/prescriptions
// @access  Private
router.get('/', protect, async (req, res, next) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;

    const prescriptions = await Prescription.findByUser(req.user._id)
      .skip(skip)
      .limit(limit);

    const total = await Prescription.countDocuments({ user: req.user._id });

    res.status(200).json({
      success: true,
      data: prescriptions,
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

// @desc    Get single prescription
// @route   GET /api/prescriptions/:id
// @access  Private
router.get('/:id', protect, async (req, res, next) => {
  try {
    const prescription = await Prescription.findById(req.params.id)
      .populate('verification.verifiedBy', 'name')
      .populate('medications.medicine', 'name pricing')
      .populate('orders');

    if (!prescription) {
      return res.status(404).json({
        success: false,
        error: 'Prescription not found'
      });
    }

    // Check if user owns the prescription or is admin/pharmacist
    if (prescription.user.toString() !== req.user._id.toString() && 
        !['admin', 'pharmacist'].includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        error: 'Not authorized to access this prescription'
      });
    }

    res.status(200).json({
      success: true,
      data: prescription
    });
  } catch (error) {
    next(error);
  }
});

// Admin/Pharmacist routes

// @desc    Get all prescriptions for verification
// @route   GET /api/prescriptions/admin/pending
// @access  Private/Admin/Pharmacist
router.get('/admin/pending', protect, authorize('admin', 'pharmacist'), async (req, res, next) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const skip = (page - 1) * limit;

    const prescriptions = await Prescription.findPendingVerification()
      .skip(skip)
      .limit(limit);

    const total = await Prescription.countDocuments({ 
      status: { $in: ['submitted', 'under_review'] }
    });

    res.status(200).json({
      success: true,
      data: prescriptions,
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

// @desc    Verify prescription
// @route   PUT /api/prescriptions/:id/verify
// @access  Private/Admin/Pharmacist
router.put('/:id/verify', protect, authorize('admin', 'pharmacist'), [
  body('verificationNotes').optional().isString().withMessage('Verification notes must be a string')
], async (req, res, next) => {
  try {
    const prescription = await Prescription.findById(req.params.id);

    if (!prescription) {
      return res.status(404).json({
        success: false,
        error: 'Prescription not found'
      });
    }

    await prescription.verify(req.user._id, req.body.verificationNotes);

    res.status(200).json({
      success: true,
      message: 'Prescription verified successfully',
      data: prescription
    });
  } catch (error) {
    next(error);
  }
});

// @desc    Reject prescription
// @route   PUT /api/prescriptions/:id/reject
// @access  Private/Admin/Pharmacist
router.put('/:id/reject', protect, authorize('admin', 'pharmacist'), [
  body('rejectionReason').notEmpty().withMessage('Rejection reason is required')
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

    const prescription = await Prescription.findById(req.params.id);

    if (!prescription) {
      return res.status(404).json({
        success: false,
        error: 'Prescription not found'
      });
    }

    await prescription.reject(req.user._id, req.body.rejectionReason);

    res.status(200).json({
      success: true,
      message: 'Prescription rejected',
      data: prescription
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
