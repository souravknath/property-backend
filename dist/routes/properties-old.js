"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const prisma_1 = require("../generated/prisma");
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const express_validator_1 = require("express-validator");
const router = express_1.default.Router();
const prisma = new prisma_1.PrismaClient();
const authenticateToken = (req, res, next) => {
    const token = req.header('Authorization')?.replace('Bearer ', '');
    if (!token) {
        return res.status(401).json({ message: 'No token provided' });
    }
    try {
        const decoded = jsonwebtoken_1.default.verify(token, process.env.JWT_SECRET || 'your-secret-key');
        req.user = decoded;
        next();
    }
    catch (error) {
        res.status(401).json({ message: 'Invalid token' });
    }
};
router.get('/', async (req, res) => {
    try {
        const { category, type, location, minPrice, maxPrice } = req.query;
        const where = {};
        if (category)
            where.category = category;
        if (type)
            where.type = type;
        if (location)
            where.location = { contains: location, mode: 'insensitive' };
        if (minPrice)
            where.price = { gte: parseFloat(minPrice) };
        if (maxPrice)
            where.price = { ...where.price, lte: parseFloat(maxPrice) };
        const properties = await prisma.property.findMany({
            where,
            include: {
                user: {
                    select: { name: true, email: true }
                }
            },
            orderBy: { createdAt: 'desc' }
        });
        res.json(properties);
    }
    catch (error) {
        console.error('Get properties error:', error);
        res.status(500).json({ message: 'Internal server error' });
    }
});
router.get('/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const property = await prisma.property.findUnique({
            where: { id: parseInt(id) },
            include: {
                user: {
                    select: { name: true, email: true }
                }
            }
        });
        if (!property) {
            return res.status(404).json({ message: 'Property not found' });
        }
        res.json(property);
    }
    catch (error) {
        console.error('Get property error:', error);
        res.status(500).json({ message: 'Internal server error' });
    }
});
router.post('/', authenticateToken, [
    (0, express_validator_1.body)('title').notEmpty().trim(),
    (0, express_validator_1.body)('price').isNumeric(),
    (0, express_validator_1.body)('location').notEmpty().trim(),
    (0, express_validator_1.body)('type').isIn(['Flat', 'House', 'Plot', 'Commercial', 'Villa']),
    (0, express_validator_1.body)('category').isIn(['Buy', 'Rent', 'Commercial'])
], async (req, res) => {
    try {
        const errors = (0, express_validator_1.validationResult)(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }
        const { title, description, price, location, type, category, bedrooms, bathrooms, area, imageUrl } = req.body;
        const property = await prisma.property.create({
            data: {
                title,
                description: description || null,
                price: parseFloat(price),
                location,
                type,
                category,
                bedrooms: bedrooms ? parseInt(bedrooms) : null,
                bathrooms: bathrooms ? parseInt(bathrooms) : null,
                area: area ? parseFloat(area) : null,
                imageUrl: imageUrl || null,
                userId: req.user.userId
            },
            include: {
                user: {
                    select: { name: true, email: true }
                }
            }
        });
        res.status(201).json({
            message: 'Property created successfully',
            property
        });
    }
    catch (error) {
        console.error('Create property error:', error);
        res.status(500).json({ message: 'Internal server error' });
    }
});
router.put('/:id', authenticateToken, async (req, res) => {
    try {
        const { id } = req.params;
        const propertyId = parseInt(id);
        const existingProperty = await prisma.property.findUnique({
            where: { id: propertyId }
        });
        if (!existingProperty) {
            return res.status(404).json({ message: 'Property not found' });
        }
        if (existingProperty.userId !== req.user.userId) {
            return res.status(403).json({ message: 'Not authorized to update this property' });
        }
        const { title, description, price, location, type, category, bedrooms, bathrooms, area, imageUrl } = req.body;
        const updatedProperty = await prisma.property.update({
            where: { id: propertyId },
            data: {
                title: title || existingProperty.title,
                description: description !== undefined ? description : existingProperty.description,
                price: price ? parseFloat(price) : existingProperty.price,
                location: location || existingProperty.location,
                type: type || existingProperty.type,
                category: category || existingProperty.category,
                bedrooms: bedrooms !== undefined ? (bedrooms ? parseInt(bedrooms) : null) : existingProperty.bedrooms,
                bathrooms: bathrooms !== undefined ? (bathrooms ? parseInt(bathrooms) : null) : existingProperty.bathrooms,
                area: area !== undefined ? (area ? parseFloat(area) : null) : existingProperty.area,
                imageUrl: imageUrl !== undefined ? imageUrl : existingProperty.imageUrl
            },
            include: {
                user: {
                    select: { name: true, email: true }
                }
            }
        });
        res.json({
            message: 'Property updated successfully',
            property: updatedProperty
        });
    }
    catch (error) {
        console.error('Update property error:', error);
        res.status(500).json({ message: 'Internal server error' });
    }
});
router.delete('/:id', authenticateToken, async (req, res) => {
    try {
        const { id } = req.params;
        const propertyId = parseInt(id);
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
    }
    catch (error) {
        console.error('Delete property error:', error);
        res.status(500).json({ message: 'Internal server error' });
    }
});
exports.default = router;
//# sourceMappingURL=properties-old.js.map