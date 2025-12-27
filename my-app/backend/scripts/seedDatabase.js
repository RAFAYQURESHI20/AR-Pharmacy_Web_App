const mongoose = require('mongoose');
const fs = require('fs');
const path = require('path');
const csv = require('csv-parser');
require('dotenv').config();

const Medicine = require('../models/Medicine');

// Connect to MongoDB
const connectDB = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ MongoDB Connected for seeding');
  } catch (error) {
    console.error('❌ MongoDB connection failed:', error.message);
    process.exit(1);
  }
};

// Helper function to categorize medicines
const categorizeMedicine = (medicineName, symptoms) => {
  const name = medicineName.toLowerCase();
  const symptomText = symptoms.toLowerCase();
  
  if (symptomText.includes('pain') || symptomText.includes('ache') || name.includes('pain')) {
    return 'Pain Relief';
  }
  if (symptomText.includes('bacterial') || symptomText.includes('infection') || name.includes('antibiotic')) {
    return 'Antibiotics';
  }
  if (symptomText.includes('vitamin') || name.includes('vitamin') || symptomText.includes('supplement')) {
    return 'Vitamins & Supplements';
  }
  if (symptomText.includes('cold') || symptomText.includes('flu') || symptomText.includes('cough')) {
    return 'Cold & Flu';
  }
  if (symptomText.includes('digestive') || symptomText.includes('stomach') || symptomText.includes('gastro')) {
    return 'Digestive Health';
  }
  if (symptomText.includes('heart') || symptomText.includes('blood pressure') || symptomText.includes('hypertension')) {
    return 'Heart & Blood Pressure';
  }
  if (symptomText.includes('diabetes') || symptomText.includes('blood sugar')) {
    return 'Diabetes';
  }
  if (symptomText.includes('skin') || symptomText.includes('dermat') || symptomText.includes('eczema')) {
    return 'Skin Care';
  }
  if (symptomText.includes('eye') || symptomText.includes('vision') || symptomText.includes('ophthal')) {
    return 'Eye Care';
  }
  if (symptomText.includes('anxiety') || symptomText.includes('depression') || symptomText.includes('mental')) {
    return 'Mental Health';
  }
  if (symptomText.includes('respiratory') || symptomText.includes('asthma') || symptomText.includes('breathing')) {
    return 'Respiratory';
  }
  if (symptomText.includes('allergy') || symptomText.includes('allergic') || symptomText.includes('antihistamine')) {
    return 'Allergy';
  }
  if (symptomText.includes('cancer') || symptomText.includes('tumor') || symptomText.includes('oncology')) {
    return 'Cancer Treatment';
  }
  if (symptomText.includes('hormone') || symptomText.includes('thyroid') || symptomText.includes('endocrine')) {
    return 'Hormonal';
  }
  if (symptomText.includes('pediatric') || symptomText.includes('children') || symptomText.includes('infant')) {
    return 'Pediatric';
  }
  
  return 'Other';
};

// Helper function to determine dosage form
const getDosageForm = (medicineName) => {
  const name = medicineName.toLowerCase();
  
  if (name.includes('tablet')) return 'tablet';
  if (name.includes('capsule')) return 'capsule';
  if (name.includes('syrup') || name.includes('suspension')) return 'syrup';
  if (name.includes('injection')) return 'injection';
  if (name.includes('cream') || name.includes('ointment')) return 'cream';
  if (name.includes('drops')) return 'drops';
  if (name.includes('inhaler')) return 'inhaler';
  if (name.includes('patch')) return 'patch';
  
  return 'other';
};

// Helper function to generate random price
const generatePrice = (category) => {
  const basePrices = {
    'Pain Relief': { min: 50, max: 300 },
    'Antibiotics': { min: 100, max: 500 },
    'Vitamins & Supplements': { min: 200, max: 800 },
    'Cold & Flu': { min: 80, max: 250 },
    'Digestive Health': { min: 60, max: 400 },
    'Heart & Blood Pressure': { min: 150, max: 600 },
    'Diabetes': { min: 200, max: 1000 },
    'Skin Care': { min: 100, max: 500 },
    'Eye Care': { min: 150, max: 400 },
    'Mental Health': { min: 300, max: 1200 },
    'Respiratory': { min: 200, max: 800 },
    'Allergy': { min: 100, max: 350 },
    'Cancer Treatment': { min: 1000, max: 5000 },
    'Hormonal': { min: 250, max: 900 },
    'Pediatric': { min: 80, max: 300 },
    'Other': { min: 100, max: 400 }
  };
  
  const range = basePrices[category] || basePrices['Other'];
  const mrp = Math.floor(Math.random() * (range.max - range.min + 1)) + range.min;
  const discount = Math.floor(Math.random() * 20) + 5; // 5-25% discount
  const sellingPrice = Math.floor(mrp * (100 - discount) / 100);
  
  return { mrp, sellingPrice };
};

// Seed medicines from CSV
const seedMedicines = async () => {
  try {
    console.log('🌱 Starting medicine seeding...');
    
    // Clear existing medicines
    await Medicine.deleteMany({});
    console.log('🗑️ Cleared existing medicines');
    
    const medicines = [];
    const csvPath = path.join(__dirname, '../medicinesuggestiondataset.csv');
    
    if (!fs.existsSync(csvPath)) {
      console.error('❌ CSV file not found:', csvPath);
      return;
    }
    
    return new Promise((resolve, reject) => {
      fs.createReadStream(csvPath)
        .pipe(csv())
        .on('data', (row) => {
          const medicineName = row['Medicine Name']?.trim();
          const symptoms = row['Symptoms']?.trim();
          
          if (!medicineName || !symptoms) return;
          
          const category = categorizeMedicine(medicineName, symptoms);
          const dosageForm = getDosageForm(medicineName);
          const pricing = generatePrice(category);
          const symptomsArray = symptoms.split(/[,;]/).map(s => s.trim()).filter(s => s.length > 0);
          
          // Generate medicine images based on category
          const getImageForCategory = (category) => {
            const imageMap = {
              'Pain Relief': 'https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?w=400',
              'Antibiotics': 'https://images.unsplash.com/photo-1559757148-5c350d0d3c56?w=400',
              'Vitamins & Supplements': 'https://images.unsplash.com/photo-1550572017-edd951aa8ca0?w=400',
              'Cold & Flu': 'https://images.unsplash.com/photo-1587854692152-cbe660dbde88?w=400',
              'Digestive Health': 'https://images.unsplash.com/photo-1471864190281-a93a3070b6de?w=400',
              'Heart & Blood Pressure': 'https://images.unsplash.com/photo-1559757175-0eb30cd8c063?w=400',
              'Diabetes': 'https://images.unsplash.com/photo-1559757175-0eb30cd8c063?w=400',
              'Skin Care': 'https://images.unsplash.com/photo-1556228578-8c89e6adf883?w=400',
              'Eye Care': 'https://images.unsplash.com/photo-1559757175-0eb30cd8c063?w=400',
              'Mental Health': 'https://images.unsplash.com/photo-1559757175-0eb30cd8c063?w=400',
              'Respiratory': 'https://images.unsplash.com/photo-1559757175-0eb30cd8c063?w=400',
              'Allergy': 'https://images.unsplash.com/photo-1559757175-0eb30cd8c063?w=400',
              'Cancer Treatment': 'https://images.unsplash.com/photo-1559757175-0eb30cd8c063?w=400',
              'Hormonal': 'https://images.unsplash.com/photo-1559757175-0eb30cd8c063?w=400',
              'Pediatric': 'https://images.unsplash.com/photo-1559757175-0eb30cd8c063?w=400',
              'Other': 'https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?w=400'
            };
            return imageMap[category] || imageMap['Other'];
          };

          const medicine = {
            name: medicineName,
            category: category,
            description: `${medicineName} is used for ${symptoms.toLowerCase()}`,
            symptoms: symptomsArray,
            images: [
              {
                url: getImageForCategory(category),
                alt: `${medicineName} medicine`,
                isPrimary: true
              }
            ],
            dosage: {
              form: dosageForm,
              instructions: 'As directed by physician',
              frequency: 'As prescribed',
              duration: 'Complete the course'
            },
            pricing: {
              mrp: pricing.mrp,
              sellingPrice: pricing.sellingPrice,
              currency: 'PKR'
            },
            inventory: {
              stock: Math.floor(Math.random() * 100) + 20, // 20-120 stock
              lowStockThreshold: 10
            },
            prescriptionRequired: category === 'Antibiotics' || category === 'Cancer Treatment' ||
                                 category === 'Mental Health' || Math.random() > 0.7,
            ratings: {
              average: Math.round((Math.random() * 2 + 3) * 10) / 10, // 3.0-5.0 rating
              count: Math.floor(Math.random() * 500) + 10
            },
            isActive: true,
            isFeatured: Math.random() > 0.9, // 10% featured
            salesCount: Math.floor(Math.random() * 1000),
            views: Math.floor(Math.random() * 5000)
          };
          
          medicines.push(medicine);
        })
        .on('end', async () => {
          try {
            console.log(`📊 Processing ${medicines.length} medicines...`);
            
            // Insert in batches to avoid memory issues
            const batchSize = 100;
            for (let i = 0; i < medicines.length; i += batchSize) {
              const batch = medicines.slice(i, i + batchSize);
              await Medicine.insertMany(batch);
              console.log(`✅ Inserted batch ${Math.floor(i/batchSize) + 1}/${Math.ceil(medicines.length/batchSize)}`);
            }
            
            console.log(`🎉 Successfully seeded ${medicines.length} medicines!`);
            
            // Print category statistics
            const categories = await Medicine.aggregate([
              { $group: { _id: '$category', count: { $sum: 1 } } },
              { $sort: { count: -1 } }
            ]);
            
            console.log('\n📈 Category Statistics:');
            categories.forEach(cat => {
              console.log(`  ${cat._id}: ${cat.count} medicines`);
            });
            
            resolve();
          } catch (error) {
            reject(error);
          }
        })
        .on('error', reject);
    });
    
  } catch (error) {
    console.error('❌ Error seeding medicines:', error);
    throw error;
  }
};

// Main seeding function
const seedDatabase = async () => {
  try {
    await connectDB();
    await seedMedicines();
    console.log('🌟 Database seeding completed successfully!');
    process.exit(0);
  } catch (error) {
    console.error('❌ Database seeding failed:', error);
    process.exit(1);
  }
};

// Run seeding if called directly
if (require.main === module) {
  seedDatabase();
}

module.exports = { seedDatabase, seedMedicines };
