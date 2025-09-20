import express, { Request, Response } from 'express';
import { PrismaClient } from '../generated/prisma';

const router = express.Router();
const prisma = new PrismaClient();

// Get all property types
router.get('/types', async (req: Request, res: Response) => {
  try {
    const propertyTypes = await prisma.propertyType.findMany({
      where: { isActive: true },
      orderBy: { name: 'asc' }
    });

    res.json({
      success: true,
      data: propertyTypes
    });
  } catch (error) {
    console.error('Error fetching property types:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch property types'
    });
  }
});

// Get all property categories
router.get('/categories', async (req: Request, res: Response) => {
  try {
    const propertyCategories = await prisma.propertyCategory.findMany({
      where: { isActive: true },
      orderBy: { name: 'asc' }
    });

    res.json({
      success: true,
      data: propertyCategories
    });
  } catch (error) {
    console.error('Error fetching property categories:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch property categories'
    });
  }
});

// Create new property type (admin only)
router.post('/types', async (req: Request, res: Response) => {
  try {
    const { name, description } = req.body;

    if (!name) {
      return res.status(400).json({
        success: false,
        message: 'Name is required'
      });
    }

    const propertyType = await prisma.propertyType.create({
      data: {
        name,
        description
      }
    });

    res.status(201).json({
      success: true,
      data: propertyType
    });
  } catch (error) {
    console.error('Error creating property type:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create property type'
    });
  }
});

// Create new property category (admin only)
router.post('/categories', async (req: Request, res: Response) => {
  try {
    const { name, description } = req.body;

    if (!name) {
      return res.status(400).json({
        success: false,
        message: 'Name is required'
      });
    }

    const propertyCategory = await prisma.propertyCategory.create({
      data: {
        name,
        description
      }
    });

    res.status(201).json({
      success: true,
      data: propertyCategory
    });
  } catch (error) {
    console.error('Error creating property category:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create property category'
    });
  }
});

export default router;
