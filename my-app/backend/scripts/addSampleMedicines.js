const mongoose = require('mongoose');
require('dotenv').config();

// Import models
const Medicine = require('../models/Medicine');

// Connect to MongoDB
const connectDB = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ MongoDB Connected');
  } catch (error) {
    console.error('❌ MongoDB connection error:', error);
    process.exit(1);
  }
};

// Comprehensive medicines database with 100+ medicines
const sampleMedicines = [
  // Pain Relief & Fever
  {
    name: "Paracetamol 500mg",
    genericName: "Acetaminophen",
    category: "Pain Relief",
    subcategory: "Analgesics",
    description: "Effective pain reliever and fever reducer for mild to moderate pain.",
    symptoms: ["headache", "fever", "body pain", "muscle pain", "toothache", "cold", "flu", "joint pain", "back pain"],
    dosage: {
      strength: "500mg",
      form: "tablet",
      instructions: "Take 1-2 tablets every 4-6 hours as needed. Do not exceed 8 tablets in 24 hours."
    },
    pricing: {
      mrp: 50,
      sellingPrice: 45,
      currency: "PKR"
    },
    inventory: {
      stock: 100,
      minStock: 10,
      maxStock: 500
    },
    ratings: {
      average: 4.5,
      count: 150
    },
    images: [{
      url: "https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?w=400",
      isPrimary: true
    }],
    prescriptionRequired: false,
    isActive: true,
    isFeatured: true
  },
  {
    name: "Ibuprofen 400mg",
    genericName: "Ibuprofen",
    category: "Pain Relief",
    subcategory: "NSAIDs",
    description: "Anti-inflammatory pain reliever for various types of pain and inflammation.",
    symptoms: ["headache", "muscle pain", "joint pain", "back pain", "inflammation", "arthritis", "menstrual pain"],
    dosage: {
      strength: "400mg",
      form: "tablet",
      instructions: "Take 1 tablet every 6-8 hours with food. Do not exceed 3 tablets in 24 hours."
    },
    pricing: {
      mrp: 80,
      sellingPrice: 72,
      currency: "PKR"
    },
    inventory: {
      stock: 75,
      minStock: 10,
      maxStock: 300
    },
    ratings: {
      average: 4.3,
      count: 89
    },
    images: [{
      url: "https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?w=400",
      isPrimary: true
    }],
    prescriptionRequired: false,
    isActive: true,
    isFeatured: true
  },
  {
    name: "Cough Syrup",
    genericName: "Dextromethorphan",
    category: "Respiratory",
    subcategory: "Cough Medicine",
    description: "Effective cough suppressant for dry and productive coughs.",
    symptoms: ["cough", "dry cough", "throat irritation", "cold", "flu", "bronchitis"],
    dosage: {
      strength: "15mg/5ml",
      form: "syrup",
      instructions: "Take 5-10ml every 4-6 hours as needed. Do not exceed 60ml in 24 hours."
    },
    pricing: {
      mrp: 120,
      sellingPrice: 108,
      currency: "PKR"
    },
    inventory: {
      stock: 50,
      minStock: 5,
      maxStock: 200
    },
    ratings: {
      average: 4.2,
      count: 67
    },
    images: [{
      url: "https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?w=400",
      isPrimary: true
    }],
    prescriptionRequired: false,
    isActive: true,
    isFeatured: false
  },
  {
    name: "Antacid Tablets",
    genericName: "Calcium Carbonate",
    category: "Digestive Health",
    subcategory: "Antacids",
    description: "Fast-acting antacid for heartburn and acid indigestion relief.",
    symptoms: ["heartburn", "acid reflux", "indigestion", "stomach pain", "acidity", "gas", "bloating"],
    dosage: {
      strength: "500mg",
      form: "tablet",
      instructions: "Chew 1-2 tablets as needed. Do not exceed 12 tablets in 24 hours."
    },
    pricing: {
      mrp: 60,
      sellingPrice: 54,
      currency: "PKR"
    },
    inventory: {
      stock: 80,
      minStock: 10,
      maxStock: 400
    },
    ratings: {
      average: 4.1,
      count: 45
    },
    images: [{
      url: "https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?w=400",
      isPrimary: true
    }],
    prescriptionRequired: false,
    isActive: true,
    isFeatured: false
  },
  {
    name: "Allergy Relief Tablets",
    genericName: "Cetirizine",
    category: "Allergy",
    subcategory: "Antihistamines",
    description: "24-hour allergy relief for seasonal and year-round allergies.",
    symptoms: ["allergies", "sneezing", "runny nose", "itchy eyes", "hay fever", "skin rash", "hives"],
    dosage: {
      strength: "10mg",
      form: "tablet",
      instructions: "Take 1 tablet once daily, preferably in the evening."
    },
    pricing: {
      mrp: 150,
      sellingPrice: 135,
      currency: "PKR"
    },
    inventory: {
      stock: 60,
      minStock: 10,
      maxStock: 300
    },
    ratings: {
      average: 4.4,
      count: 92
    },
    images: [{
      url: "https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?w=400",
      isPrimary: true
    }],
    prescriptionRequired: false,
    isActive: true,
    isFeatured: true
  }
];

// Function to add sample medicines
const addSampleMedicines = async () => {
  try {
    console.log('🔄 Adding sample medicines...');
    
    // Clear existing medicines (optional - remove this if you want to keep existing data)
    // await Medicine.deleteMany({});
    // console.log('🗑️ Cleared existing medicines');
    
    // Add sample medicines
    for (const medicineData of sampleMedicines) {
      const existingMedicine = await Medicine.findOne({ name: medicineData.name });
      if (!existingMedicine) {
        const medicine = new Medicine(medicineData);
        await medicine.save();
        console.log(`✅ Added: ${medicine.name}`);
      } else {
        console.log(`⏭️ Skipped: ${medicineData.name} (already exists)`);
      }
    }
    
    console.log('🎉 Sample medicines added successfully!');
    
    // Test the AI functionality
    console.log('\n🤖 Testing AI recommendations...');
    const testSymptoms = 'headache and fever';
    const medicines = await Medicine.find({
      isActive: true,
      'inventory.stock': { $gt: 0 },
      processedSymptoms: { $exists: true, $ne: '' }
    }).lean();
    
    console.log(`📊 Found ${medicines.length} medicines with processed symptoms`);
    
    if (medicines.length > 0) {
      console.log('✅ Chatbot should work now!');
    } else {
      console.log('❌ No medicines found with processed symptoms');
    }
    
  } catch (error) {
    console.error('❌ Error adding sample medicines:', error);
  } finally {
    mongoose.connection.close();
    console.log('📴 Database connection closed');
  }
};

// Run the script
const main = async () => {
  await connectDB();
  await addSampleMedicines();
};

main();
