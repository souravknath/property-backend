"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const prisma_1 = require("../generated/prisma");
const router = express_1.default.Router();
const prisma = new prisma_1.PrismaClient();
router.get('/types', async (req, res) => {
    try {
        const propertyTypes = await prisma.propertyType.findMany({
            where: { isActive: true },
            orderBy: { name: 'asc' }
        });
        res.json({
            success: true,
            data: propertyTypes
        });
    }
    catch (error) {
        console.error('Error fetching property types:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch property types'
        });
    }
});
router.get('/categories', async (req, res) => {
    try {
        const propertyCategories = await prisma.propertyCategory.findMany({
            where: { isActive: true },
            orderBy: { name: 'asc' }
        });
        res.json({
            success: true,
            data: propertyCategories
        });
    }
    catch (error) {
        console.error('Error fetching property categories:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch property categories'
        });
    }
});
router.post('/types', async (req, res) => {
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
    }
    catch (error) {
        console.error('Error creating property type:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to create property type'
        });
    }
});
router.post('/categories', async (req, res) => {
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
    }
    catch (error) {
        console.error('Error creating property category:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to create property category'
        });
    }
});
exports.default = router;
//# sourceMappingURL=master-data.js.map