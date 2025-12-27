const express = require('express');
const { body, validationResult } = require('express-validator');
const Medicine = require('../models/Medicine');

const router = express.Router();

// Helper function to preprocess text (similar to Python version)
const preprocessText = (text) => {
  if (!text) return '';
  
  return text
    .toLowerCase()
    .replace(/[^\w\s]/g, '') // Remove punctuation
    .replace(/\s+/g, ' ') // Replace multiple spaces with single space
    .trim()
    .split(' ')
    .filter(word => word.length > 2) // Remove words with 2 or fewer characters
    .filter(word => !stopWords.includes(word)) // Remove stop words
    .join(' ');
};

// Common English stop words
const stopWords = [
  'i', 'me', 'my', 'myself', 'we', 'our', 'ours', 'ourselves', 'you', 'your', 'yours',
  'yourself', 'yourselves', 'he', 'him', 'his', 'himself', 'she', 'her', 'hers',
  'herself', 'it', 'its', 'itself', 'they', 'them', 'their', 'theirs', 'themselves',
  'what', 'which', 'who', 'whom', 'this', 'that', 'these', 'those', 'am', 'is', 'are',
  'was', 'were', 'be', 'been', 'being', 'have', 'has', 'had', 'having', 'do', 'does',
  'did', 'doing', 'a', 'an', 'the', 'and', 'but', 'if', 'or', 'because', 'as', 'until',
  'while', 'of', 'at', 'by', 'for', 'with', 'through', 'during', 'before', 'after',
  'above', 'below', 'up', 'down', 'in', 'out', 'on', 'off', 'over', 'under', 'again',
  'further', 'then', 'once', 'here', 'there', 'when', 'where', 'why', 'how', 'all',
  'any', 'both', 'each', 'few', 'more', 'most', 'other', 'some', 'such', 'no', 'nor',
  'not', 'only', 'own', 'same', 'so', 'than', 'too', 'very', 'can', 'will', 'just',
  'should', 'now'
];

// Calculate similarity between two texts using Jaccard similarity
const calculateSimilarity = (text1, text2) => {
  const words1 = new Set(text1.split(' ').filter(word => word.length > 0));
  const words2 = new Set(text2.split(' ').filter(word => word.length > 0));
  
  const intersection = new Set([...words1].filter(word => words2.has(word)));
  const union = new Set([...words1, ...words2]);
  
  return union.size === 0 ? 0 : intersection.size / union.size;
};

// Enhanced similarity calculation with keyword matching
const calculateEnhancedSimilarity = (userSymptoms, medicineSymptoms) => {
  const userWords = userSymptoms.toLowerCase().split(' ').filter(word => word.length > 2);
  const medicineWords = medicineSymptoms.toLowerCase().split(' ').filter(word => word.length > 2);

  let score = 0;
  let matches = 0;

  // Direct word matching
  for (const userWord of userWords) {
    for (const medicineWord of medicineWords) {
      if (userWord === medicineWord) {
        score += 2.0; // Exact match - higher weight
        matches++;
      } else if (userWord.includes(medicineWord) || medicineWord.includes(userWord)) {
        score += 1.0; // Partial match
        matches++;
      } else if (medicineWord.includes(userWord) && userWord.length > 3) {
        score += 0.8; // Medicine contains user word
        matches++;
      }
    }
  }

  // Add bonus for multiple matches
  if (matches > 1) {
    score += matches * 0.2;
  }

  // Lower threshold for better matching
  return userWords.length > 0 ? score / Math.max(userWords.length, 1) : 0;
};

// @desc    Get medicine recommendations based on symptoms
// @route   POST /api/ai/recommend
// @access  Public
router.post('/recommend', [
  body('symptoms')
    .notEmpty()
    .isLength({ min: 3, max: 500 })
    .withMessage('Symptoms must be between 3 and 500 characters')
], async (req, res, next) => {
  try {
    console.log('🤖 AI Recommendation request received:', req.body);

    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        error: 'Validation failed',
        details: errors.array()
      });
    }

    const { symptoms } = req.body;
    
    // Preprocess user input
    const processedInput = preprocessText(symptoms);
    
    if (!processedInput) {
      return res.status(400).json({
        success: false,
        error: 'Please provide valid symptoms'
      });
    }

    // Get all active medicines with symptoms
    const medicines = await Medicine.find({
      isActive: true,
      'inventory.stock': { $gt: 0 },
      processedSymptoms: { $exists: true, $ne: '' }
    }).select('name symptoms processedSymptoms pricing ratings category prescriptionRequired').lean();

    // Calculate similarity scores
    const recommendations = [];

    for (const medicine of medicines) {
      const similarity = calculateEnhancedSimilarity(processedInput, medicine.processedSymptoms);
      console.log(`🔍 Medicine: ${medicine.name}, Similarity: ${similarity}, Symptoms: ${medicine.processedSymptoms}`);

      if (similarity >= 0.1) { // Lower threshold for better matching
        recommendations.push({
          medicine: {
            _id: medicine._id,
            name: medicine.name,
            symptoms: medicine.symptoms,
            category: medicine.category,
            pricing: medicine.pricing,
            ratings: medicine.ratings,
            prescriptionRequired: medicine.prescriptionRequired
          },
          similarity: similarity,
          confidence: similarity >= 0.7 ? 'high' : similarity >= 0.5 ? 'medium' : 'low'
        });
      }
    }

    // If no recommendations found with similarity, try simple keyword matching
    if (recommendations.length === 0) {
      console.log('🔄 No similarity matches found, trying keyword search...');
      const keywords = processedInput.split(' ').filter(word => word.length > 2);

      for (const medicine of medicines) {
        for (const keyword of keywords) {
          if (medicine.processedSymptoms.includes(keyword) ||
              medicine.name.toLowerCase().includes(keyword)) {
            recommendations.push({
              medicine: {
                _id: medicine._id,
                name: medicine.name,
                symptoms: medicine.symptoms,
                category: medicine.category,
                pricing: medicine.pricing,
                ratings: medicine.ratings,
                prescriptionRequired: medicine.prescriptionRequired
              },
              similarity: 0.5, // Default similarity for keyword matches
              confidence: 'medium'
            });
            break; // Only add each medicine once
          }
        }
      }
    }

    // Sort by similarity score (descending)
    recommendations.sort((a, b) => b.similarity - a.similarity);

    // Limit to top 10 recommendations
    const topRecommendations = recommendations.slice(0, 10);
    console.log(`🎯 Returning ${topRecommendations.length} recommendations`);

    // Format response similar to original Flask API
    const formattedRecommendations = topRecommendations.map(rec => ({
      'Medicine Name': rec.medicine.name,
      'Symptoms': rec.medicine.symptoms.join(', '),
      'Category': rec.medicine.category,
      'Price': rec.medicine.pricing.sellingPrice,
      'Rating': rec.medicine.ratings.average,
      'Confidence': rec.confidence,
      'Prescription Required': rec.medicine.prescriptionRequired,
      'Medicine ID': rec.medicine._id
    }));

    res.status(200).json({
      success: true,
      data: {
        recommendations: topRecommendations, // Use the original format with medicine object
        totalFound: topRecommendations.length,
        searchQuery: symptoms,
        processedQuery: processedInput
      }
    });

  } catch (error) {
    next(error);
  }
});

// @desc    Get medicine recommendations with detailed analysis
// @route   POST /api/ai/recommend/detailed
// @access  Public
router.post('/recommend/detailed', [
  body('symptoms')
    .notEmpty()
    .isLength({ min: 3, max: 500 })
    .withMessage('Symptoms must be between 3 and 500 characters'),
  body('age').optional().isInt({ min: 0, max: 150 }).withMessage('Age must be between 0 and 150'),
  body('gender').optional().isIn(['male', 'female', 'other']).withMessage('Invalid gender'),
  body('allergies').optional().isArray().withMessage('Allergies must be an array'),
  body('currentMedications').optional().isArray().withMessage('Current medications must be an array')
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

    const { symptoms, age, gender, allergies = [], currentMedications = [] } = req.body;
    
    // Preprocess user input
    const processedInput = preprocessText(symptoms);
    
    if (!processedInput) {
      return res.status(400).json({
        success: false,
        error: 'Please provide valid symptoms'
      });
    }

    // Get all active medicines
    const medicines = await Medicine.find({
      isActive: true,
      'inventory.stock': { $gt: 0 },
      processedSymptoms: { $exists: true, $ne: '' }
    }).lean();

    console.log(`📊 Found ${medicines.length} medicines for AI matching`);

    // Calculate recommendations with safety checks
    const recommendations = [];
    
    for (const medicine of medicines) {
      const similarity = calculateEnhancedSimilarity(processedInput, medicine.processedSymptoms);
      
      if (similarity >= 0.3) {
        // Safety checks
        const warnings = [];
        
        // Age restrictions
        if (age && medicine.ageRestrictions) {
          if (medicine.ageRestrictions.minAge && age < medicine.ageRestrictions.minAge) {
            warnings.push(`Not recommended for age below ${medicine.ageRestrictions.minAge}`);
          }
          if (medicine.ageRestrictions.maxAge && age > medicine.ageRestrictions.maxAge) {
            warnings.push(`Not recommended for age above ${medicine.ageRestrictions.maxAge}`);
          }
        }
        
        // Allergy checks
        if (allergies.length > 0 && medicine.composition && medicine.composition.activeIngredients) {
          const allergyMatch = medicine.composition.activeIngredients.some(ingredient =>
            allergies.some(allergy => 
              ingredient.name.toLowerCase().includes(allergy.toLowerCase()) ||
              allergy.toLowerCase().includes(ingredient.name.toLowerCase())
            )
          );
          if (allergyMatch) {
            warnings.push('May contain allergens - consult doctor');
          }
        }
        
        // Drug interaction checks (basic)
        if (currentMedications.length > 0 && medicine.interactions) {
          const interactionMatch = medicine.interactions.some(interaction =>
            currentMedications.some(med =>
              interaction.toLowerCase().includes(med.toLowerCase()) ||
              med.toLowerCase().includes(interaction.toLowerCase())
            )
          );
          if (interactionMatch) {
            warnings.push('Potential drug interaction - consult pharmacist');
          }
        }

        recommendations.push({
          medicine: {
            _id: medicine._id,
            name: medicine.name,
            symptoms: medicine.symptoms,
            category: medicine.category,
            pricing: medicine.pricing,
            ratings: medicine.ratings,
            prescriptionRequired: medicine.prescriptionRequired,
            dosage: medicine.dosage,
            sideEffects: medicine.sideEffects,
            contraindications: medicine.contraindications
          },
          similarity: similarity,
          confidence: similarity >= 0.7 ? 'high' : similarity >= 0.5 ? 'medium' : 'low',
          warnings: warnings,
          safetyScore: warnings.length === 0 ? 'safe' : warnings.length <= 2 ? 'caution' : 'high-risk'
        });
      }
    }

    // Sort by similarity and safety
    recommendations.sort((a, b) => {
      // Prioritize safer medicines
      if (a.safetyScore !== b.safetyScore) {
        const safetyOrder = { 'safe': 3, 'caution': 2, 'high-risk': 1 };
        return safetyOrder[b.safetyScore] - safetyOrder[a.safetyScore];
      }
      return b.similarity - a.similarity;
    });

    const topRecommendations = recommendations.slice(0, 8);

    res.status(200).json({
      success: true,
      data: {
        recommendations: topRecommendations,
        totalFound: recommendations.length,
        searchQuery: symptoms,
        userProfile: { age, gender, allergies, currentMedications },
        disclaimer: 'This is an AI-generated recommendation. Always consult with a healthcare professional before taking any medication.'
      }
    });

  } catch (error) {
    next(error);
  }
});

// @desc    Get symptom suggestions for autocomplete
// @route   GET /api/ai/symptoms/suggest
// @access  Public
router.get('/symptoms/suggest', async (req, res, next) => {
  try {
    const { q } = req.query;
    
    if (!q || q.length < 2) {
      return res.status(400).json({
        success: false,
        error: 'Query must be at least 2 characters long'
      });
    }

    // Get unique symptoms from medicines
    const medicines = await Medicine.find({
      isActive: true,
      symptoms: { $regex: q, $options: 'i' }
    }).select('symptoms').lean();

    // Extract and deduplicate symptoms
    const allSymptoms = medicines.flatMap(med => med.symptoms);
    const uniqueSymptoms = [...new Set(allSymptoms)]
      .filter(symptom => symptom.toLowerCase().includes(q.toLowerCase()))
      .slice(0, 10);

    res.status(200).json({
      success: true,
      data: uniqueSymptoms
    });

  } catch (error) {
    next(error);
  }
});

module.exports = router;
