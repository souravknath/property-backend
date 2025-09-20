import { PrismaClient } from '../src/generated/prisma';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding database with master data...');

  // Seed Property Types
  const propertyTypes = [
    { name: 'Flat', description: 'Apartment or flat in a building' },
    { name: 'House', description: 'Independent house or villa' },
    { name: 'Plot', description: 'Land or plot for construction' },
    { name: 'Commercial', description: 'Commercial property like office, shop, etc.' },
    { name: 'Villa', description: 'Luxury villa or mansion' },
    { name: 'Penthouse', description: 'Penthouse apartment' },
    { name: 'Studio', description: 'Studio apartment' },
    { name: 'Duplex', description: 'Duplex house or apartment' }
  ];

  for (const type of propertyTypes) {
    await prisma.propertyType.upsert({
      where: { name: type.name },
      update: {},
      create: type
    });
  }

  // Seed Property Categories
  const propertyCategories = [
    { name: 'Buy', description: 'Properties for sale' },
    { name: 'Rent', description: 'Properties for rent' },
    { name: 'Commercial', description: 'Commercial properties for sale or rent' },
    { name: 'PG/Hostel', description: 'Paying guest accommodations' },
    { name: 'New Project', description: 'New construction projects' }
  ];

  for (const category of propertyCategories) {
    await prisma.propertyCategory.upsert({
      where: { name: category.name },
      update: {},
      create: category
    });
  }

  console.log('✅ Seeding completed successfully!');
  
  // Create a sample user for properties
  const sampleUser = await prisma.user.upsert({
    where: { email: 'admin@amitmehtainc.com' },
    update: {},
    create: {
      email: 'admin@amitmehtainc.com',
      password: '$2b$10$example.hash', // In real app, properly hash passwords
      name: 'Amit Mehta Inc Admin'
    }
  });

  // Get category and type IDs for properties
  const commercialCategory = await prisma.propertyCategory.findFirst({
    where: { name: 'Commercial' }
  });
  const commercialType = await prisma.propertyType.findFirst({
    where: { name: 'Commercial' }
  });

  if (!commercialCategory || !commercialType) {
    throw new Error('Required categories and types not found');
  }

  // Seed sample properties matching the screenshot
  const sampleProperties = [
    {
      title: 'Premium Hotel Complex - Pasadena',
      description: 'HOSPITALITY - FOR SALE. Luxury hospitality property with excellent location and amenities.',
      price: 4600000,
      location: '2601 Spencer Hwy, Pasadena, TX',
      area: 36580,
      imageUrl: 'https://images.unsplash.com/photo-1555636222-cae831e670b3?auto=format&fit=crop&w=800&q=80',
      userId: sampleUser.id,
      typeId: commercialType.id,
      categoryId: commercialCategory.id
    },
    {
      title: 'Houston Hotel Investment',
      description: 'HOSPITALITY - FOR SALE. Prime commercial hospitality investment opportunity.',
      price: 2500000,
      location: '13611 Rankin Cor W, Houston, TX',
      area: 21655,
      imageUrl: 'https://images.unsplash.com/photo-1564013799919-ab600027ffc6?auto=format&fit=crop&w=800&q=80',
      userId: sampleUser.id,
      typeId: commercialType.id,
      categoryId: commercialCategory.id
    },
    {
      title: 'Southwest Houston Hotel',
      description: 'HOSPITALITY - FOR SALE. Modern hotel complex with high revenue potential.',
      price: 6500000,
      location: '11230 Southwest Fwy, Houston, TX',
      area: 50545,
      imageUrl: 'https://images.unsplash.com/photo-1582268611958-ebfd161ef9cf?auto=format&fit=crop&w=800&q=80',
      userId: sampleUser.id,
      typeId: commercialType.id,
      categoryId: commercialCategory.id
    },
    {
      title: 'Normandy Street Hotel',
      description: 'HOSPITALITY - FOR SALE. Established hotel property with strong market presence.',
      price: 6000000,
      location: '930 Normandy St, Houston, TX',
      area: 27101,
      imageUrl: 'https://images.unsplash.com/photo-1571896349842-33c89424de2d?auto=format&fit=crop&w=800&q=80',
      userId: sampleUser.id,
      typeId: commercialType.id,
      categoryId: commercialCategory.id
    },
    {
      title: 'Downtown Commercial Property',
      description: 'SUBJECT PROPERTY FOR SALE. Prime downtown commercial space with development potential.',
      price: 2500000,
      location: 'Commercial Property, Houston, TX',
      area: 25000,
      imageUrl: 'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=800&q=80',
      userId: sampleUser.id,
      typeId: commercialType.id,
      categoryId: commercialCategory.id
    },
    {
      title: 'Modern Hotel Complex Texas',
      description: 'HOSPITALITY - FOR SALE. State-of-the-art hotel facility with luxury amenities.',
      price: 7800000,
      location: 'Modern Hotel Complex, Texas',
      area: 45000,
      imageUrl: 'https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=800&q=80',
      userId: sampleUser.id,
      typeId: commercialType.id,
      categoryId: commercialCategory.id
    }
  ];

  for (const propertyData of sampleProperties) {
    await prisma.property.upsert({
      where: { 
        id: -1 // This will never match, so it will always create
      },
      update: {},
      create: propertyData
    });
  }
  
  // Display created data
  const types = await prisma.propertyType.findMany();
  const categories = await prisma.propertyCategory.findMany();
  const properties = await prisma.property.findMany();
  
  console.log(`📊 Created ${types.length} property types:`, types.map(t => t.name).join(', '));
  console.log(`📊 Created ${categories.length} property categories:`, categories.map(c => c.name).join(', '));
  console.log(`🏢 Created ${properties.length} sample properties`);
  console.log(`👤 Created sample user: ${sampleUser.email}`);
}

main()
  .catch((e) => {
    console.error('❌ Error seeding database:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
