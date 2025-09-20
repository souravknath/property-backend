import mongoose from 'mongoose';
import dotenv from 'dotenv';
import Tenant from './src/models/Tenant.js';

dotenv.config();

const createSampleData = async () => {
  try {
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ Connected to MongoDB Atlas');

    // Create a sample tenant
    const sampleTenant = new Tenant({
      name: 'Demo Real Estate',
      subdomain: 'demo-realty',
      email: 'admin@demo-realty.com',
      phone: '+1-555-0123',
      address: {
        street: '123 Business Ave',
        city: 'New York',
        state: 'NY',
        zipCode: '10001',
        country: 'USA'
      },
      settings: {
        branding: {
          primaryColor: '#007bff',
          secondaryColor: '#6c757d'
        },
        features: {
          allowVirtualTours: true,
          enableMortgageCalculator: true,
          showMapView: true
        }
      },
      subscription: {
        plan: 'premium',
        status: 'active'
      }
    });

    await sampleTenant.save();
    console.log('✅ Sample tenant created:', sampleTenant.name);

    console.log('\n🎉 Database setup complete!');
    console.log('You can now test your API with:');
    console.log('- Tenant subdomain: demo-realty');
    console.log('- Or use header: X-Tenant-ID: demo-realty');
    
    process.exit(0);
  } catch (error) {
    console.error('❌ Error:', error.message);
    process.exit(1);
  }
};

createSampleData();
