import express, { Request, Response } from 'express';
import { PrismaClient } from '../generated/prisma';
import jwt from 'jsonwebtoken';
import { body, validationResult } from 'express-validator';

const router = express.Router();
const prisma = new PrismaClient();

// Middleware to verify JWT token
const authenticateToken = (req: any, res: Response, next: any) => {
  const token = req.header('Authorization')?.replace('Bearer ', '');
  
  if (!token) {
    return res.status(401).json({ message: 'No token provided' });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'your-secret-key') as any;
    req.user = decoded;
    next();
  } catch (error) {
    res.status(401).json({ message: 'Invalid token' });
  }
};

// Get all properties (public)
router.get('/', async (req: Request, res: Response) => {
  try {
    const { 
      category, 
      type, 
      location, 
      minPrice, 
      maxPrice,
      minArea,
      maxArea,
      sortBy,
      forRent,
      forSale
    } = req.query;
    
    const where: any = {};
    
    // Filter by category (Rent/Sale)
    if (forRent === 'true' && forSale !== 'true') {
      where.category = {
        name: { equals: 'Rent', mode: 'insensitive' }
      };
    } else if (forSale === 'true' && forRent !== 'true') {
      where.category = {
        name: { not: { equals: 'Rent', mode: 'insensitive' } }
      };
    }
    // If both or neither are true, show all
    
    if (category) {
      where.category = {
        name: { equals: category as string, mode: 'insensitive' }
      };
    }
    if (type) {
      where.type = {
        name: { equals: type as string, mode: 'insensitive' }
      };
    }
    if (location) where.location = { contains: location as string, mode: 'insensitive' };
    
    // Price filtering
    if (minPrice || maxPrice) {
      where.price = {};
      if (minPrice) where.price.gte = parseFloat(minPrice as string);
      if (maxPrice) where.price.lte = parseFloat(maxPrice as string);
    }
    
    // Area filtering
    if (minArea || maxArea) {
      where.area = {};
      if (minArea) where.area.gte = parseFloat(minArea as string);
      if (maxArea) where.area.lte = parseFloat(maxArea as string);
    }

    // Determine sort order
    let orderBy: any = { createdAt: 'desc' }; // Default sort
    
    switch (sortBy) {
      case 'Price: Low to High':
        orderBy = { price: 'asc' };
        break;
      case 'Price: High to Low':
        orderBy = { price: 'desc' };
        break;
      case 'Square Feet':
        orderBy = { area: 'desc' };
        break;
      case 'Recently Added':
        orderBy = { createdAt: 'desc' };
        break;
      default:
        // Keep default order for "Recommended"
        orderBy = { createdAt: 'desc' };
        break;
    }

    const properties = await prisma.property.findMany({
      where,
      include: {
        user: {
          select: { name: true, email: true }
        },
        type: true,
        category: true
      },
      orderBy
    });

    // Transform the data to match frontend expectations
    const transformedProperties = properties.map(property => ({
      id: property.id,
      title: property.title,
      description: property.description,
      price: Number(property.price),
      location: property.location,
      type: property.type.name,
      category: property.category.name,
      bedrooms: property.bedrooms,
      bathrooms: property.bathrooms,
      area: property.area ? Number(property.area) : null,
      imageUrl: property.imageUrl,
      user: property.user,
      createdAt: property.createdAt,
      updatedAt: property.updatedAt
    }));

    res.json({
      properties: transformedProperties,
      total: transformedProperties.length,
      filters: {
        category,
        type,
        location,
        minPrice,
        maxPrice,
        minArea,
        maxArea,
        sortBy,
        forRent,
        forSale
      }
    });
  } catch (error) {
    console.error('Get properties error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

// Get property by ID (public)
router.get('/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    
    const property = await prisma.property.findUnique({
      where: { id: parseInt(id) },
      include: {
        user: {
          select: { name: true, email: true }
        },
        type: true,
        category: true
      }
    });

    if (!property) {
      return res.status(404).json({ message: 'Property not found' });
    }

    // Transform the data to match frontend expectations
    const transformedProperty = {
      id: property.id,
      title: property.title,
      description: property.description,
      price: Number(property.price),
      location: property.location,
      type: property.type.name,
      category: property.category.name,
      bedrooms: property.bedrooms,
      bathrooms: property.bathrooms,
      area: property.area ? Number(property.area) : null,
      imageUrl: property.imageUrl,
      user: property.user,
      createdAt: property.createdAt,
      updatedAt: property.updatedAt
    };

    res.json(transformedProperty);
  } catch (error) {
    console.error('Get property error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

// Create new property (protected)
router.post('/', authenticateToken, [
  body('title').notEmpty().trim(),
  body('price').isNumeric(),
  body('location').notEmpty().trim(),
  body('type').notEmpty().trim(),
  body('category').notEmpty().trim()
], async (req: any, res: Response) => {
  try {
    // Check for validation errors
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const {
      title,
      description,
      price,
      location,
      type,
      category,
      bedrooms,
      bathrooms,
      area,
      imageUrl
    } = req.body;

    // Find type and category IDs
    const propertyType = await prisma.propertyType.findFirst({
      where: { name: { equals: type, mode: 'insensitive' } }
    });
    
    const propertyCategory = await prisma.propertyCategory.findFirst({
      where: { name: { equals: category, mode: 'insensitive' } }
    });

    if (!propertyType) {
      return res.status(400).json({ message: `Property type '${type}' not found` });
    }

    if (!propertyCategory) {
      return res.status(400).json({ message: `Property category '${category}' not found` });
    }

    const property = await prisma.property.create({
      data: {
        title,
        description: description || null,
        price: parseFloat(price),
        location,
        bedrooms: bedrooms ? parseInt(bedrooms) : null,
        bathrooms: bathrooms ? parseInt(bathrooms) : null,
        area: area ? parseFloat(area) : null,
        imageUrl: imageUrl || null,
        userId: req.user.userId,
        typeId: propertyType.id,
        categoryId: propertyCategory.id
      },
      include: {
        user: {
          select: { name: true, email: true }
        },
        type: true,
        category: true
      }
    });

    // Transform the response
    const transformedProperty = {
      id: property.id,
      title: property.title,
      description: property.description,
      price: Number(property.price),
      location: property.location,
      type: property.type.name,
      category: property.category.name,
      bedrooms: property.bedrooms,
      bathrooms: property.bathrooms,
      area: property.area ? Number(property.area) : null,
      imageUrl: property.imageUrl,
      user: property.user,
      createdAt: property.createdAt,
      updatedAt: property.updatedAt
    };

    res.status(201).json({
      message: 'Property created successfully',
      property: transformedProperty
    });
  } catch (error) {
    console.error('Create property error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

// Update property (protected)
router.put('/:id', authenticateToken, async (req: any, res: Response) => {
  try {
    const { id } = req.params;
    const propertyId = parseInt(id);

    // Check if property exists and belongs to user
    const existingProperty = await prisma.property.findUnique({
      where: { id: propertyId },
      include: {
        type: true,
        category: true
      }
    });

    if (!existingProperty) {
      return res.status(404).json({ message: 'Property not found' });
    }

    if (existingProperty.userId !== req.user.userId) {
      return res.status(403).json({ message: 'Not authorized to update this property' });
    }

    const {
      title,
      description,
      price,
      location,
      type,
      category,
      bedrooms,
      bathrooms,
      area,
      imageUrl
    } = req.body;

    let typeId = existingProperty.typeId;
    let categoryId = existingProperty.categoryId;

    // Find new type if provided
    if (type && type !== existingProperty.type.name) {
      const propertyType = await prisma.propertyType.findFirst({
        where: { name: { equals: type, mode: 'insensitive' } }
      });
      if (!propertyType) {
        return res.status(400).json({ message: `Property type '${type}' not found` });
      }
      typeId = propertyType.id;
    }

    // Find new category if provided
    if (category && category !== existingProperty.category.name) {
      const propertyCategory = await prisma.propertyCategory.findFirst({
        where: { name: { equals: category, mode: 'insensitive' } }
      });
      if (!propertyCategory) {
        return res.status(400).json({ message: `Property category '${category}' not found` });
      }
      categoryId = propertyCategory.id;
    }

    const updatedProperty = await prisma.property.update({
      where: { id: propertyId },
      data: {
        title: title || existingProperty.title,
        description: description !== undefined ? description : existingProperty.description,
        price: price ? parseFloat(price) : existingProperty.price,
        location: location || existingProperty.location,
        bedrooms: bedrooms !== undefined ? (bedrooms ? parseInt(bedrooms) : null) : existingProperty.bedrooms,
        bathrooms: bathrooms !== undefined ? (bathrooms ? parseInt(bathrooms) : null) : existingProperty.bathrooms,
        area: area !== undefined ? (area ? parseFloat(area) : null) : existingProperty.area,
        imageUrl: imageUrl !== undefined ? imageUrl : existingProperty.imageUrl,
        typeId,
        categoryId
      },
      include: {
        user: {
          select: { name: true, email: true }
        },
        type: true,
        category: true
      }
    });

    // Transform the response
    const transformedProperty = {
      id: updatedProperty.id,
      title: updatedProperty.title,
      description: updatedProperty.description,
      price: Number(updatedProperty.price),
      location: updatedProperty.location,
      type: updatedProperty.type.name,
      category: updatedProperty.category.name,
      bedrooms: updatedProperty.bedrooms,
      bathrooms: updatedProperty.bathrooms,
      area: updatedProperty.area ? Number(updatedProperty.area) : null,
      imageUrl: updatedProperty.imageUrl,
      user: updatedProperty.user,
      createdAt: updatedProperty.createdAt,
      updatedAt: updatedProperty.updatedAt
    };

    res.json({
      message: 'Property updated successfully',
      property: transformedProperty
    });
  } catch (error) {
    console.error('Update property error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

// Delete property (protected)
router.delete('/:id', authenticateToken, async (req: any, res: Response) => {
  try {
    const { id } = req.params;
    const propertyId = parseInt(id);

    // Check if property exists and belongs to user
    const existingProperty = await prisma.property.findUnique({
      where: { id: propertyId }
    });

    if (!existingProperty) {
      return res.status(404).json({ message: 'Property not found' });
    }

    if (existingProperty.userId !== req.user.userId) {
      return res.status(403).json({ message: 'Not authorized to delete this property' });
    }

    await prisma.property.delete({
      where: { id: propertyId }
    });

    res.json({ message: 'Property deleted successfully' });
  } catch (error) {
    console.error('Delete property error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

export default router;
