const mongoose = require('mongoose');
require('dotenv').config();

const Medicine = require('../models/Medicine');

// Connect to MongoDB
const connectDB = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ MongoDB Connected for updating processed symptoms');
  } catch (error) {
    console.error('❌ MongoDB connection failed:', error.message);
    process.exit(1);
  }
};

// Update processed symptoms for all medicines
const updateProcessedSymptoms = async () => {
  try {
    console.log('🔄 Starting to update processed symptoms...');
    
    // Get all medicines without processedSymptoms
    const medicines = await Medicine.find({
      $or: [
        { processedSymptoms: { $exists: false } },
        { processedSymptoms: '' },
        { processedSymptoms: null }
      ]
    });
    
    console.log(`📊 Found ${medicines.length} medicines to update`);
    
    let updated = 0;
    const batchSize = 100;
    
    for (let i = 0; i < medicines.length; i += batchSize) {
      const batch = medicines.slice(i, i + batchSize);
      
      // Process each medicine in the batch
      const bulkOps = batch.map(medicine => {
        // Process symptoms for AI matching
        let processedSymptoms = '';
        if (medicine.symptoms && medicine.symptoms.length > 0) {
          processedSymptoms = medicine.symptoms.join(' ').toLowerCase()
            .replace(/[^\w\s]/g, '')
            .replace(/\s+/g, ' ')
            .trim();
        }
        
        return {
          updateOne: {
            filter: { _id: medicine._id },
            update: { $set: { processedSymptoms: processedSymptoms } }
          }
        };
      });
      
      // Execute bulk update
      if (bulkOps.length > 0) {
        await Medicine.bulkWrite(bulkOps);
        updated += bulkOps.length;
        console.log(`✅ Updated batch ${Math.floor(i/batchSize) + 1}/${Math.ceil(medicines.length/batchSize)} (${updated}/${medicines.length})`);
      }
    }
    
    console.log(`🎉 Successfully updated ${updated} medicines with processed symptoms!`);
    
    // Verify the update
    const verifyCount = await Medicine.countDocuments({
      processedSymptoms: { $exists: true, $ne: '' }
    });
    
    console.log(`✅ Verification: ${verifyCount} medicines now have processed symptoms`);
    
    // Show some examples
    console.log('\n📝 Sample processed symptoms:');
    const samples = await Medicine.find({
      processedSymptoms: { $exists: true, $ne: '' }
    }).limit(5).select('name symptoms processedSymptoms');
    
    samples.forEach((medicine, index) => {
      console.log(`${index + 1}. ${medicine.name}`);
      console.log(`   Original: ${medicine.symptoms.join(', ')}`);
      console.log(`   Processed: ${medicine.processedSymptoms}`);
      console.log('');
    });
    
  } catch (error) {
    console.error('❌ Error updating processed symptoms:', error);
    throw error;
  }
};

// Main function
const main = async () => {
  try {
    await connectDB();
    await updateProcessedSymptoms();
    console.log('🌟 Processed symptoms update completed successfully!');
    process.exit(0);
  } catch (error) {
    console.error('❌ Update failed:', error);
    process.exit(1);
  }
};

// Run the script
main();
