"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getPropertyStats = exports.getFeaturedProperties = exports.deleteProperty = exports.updateProperty = exports.createProperty = exports.getProperty = exports.getProperties = void 0;
const Property_1 = __importDefault(require("../models/Property"));
const tenant_1 = require("../middleware/tenant");
const error_1 = require("../middleware/error");
exports.getProperties = (0, error_1.asyncHandler)(async (req, res) => {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;
    let filter = (0, tenant_1.addTenantFilter)(req.tenantId);
    if (req.query.type) {
        filter.type = req.query.type;
    }
    if (req.query.status) {
        filter.status = req.query.status;
    }
    if (req.query.listingType) {
        filter.listingType = req.query.listingType;
    }
    if (req.query.minPrice || req.query.maxPrice) {
        filter.price = {};
        if (req.query.minPrice)
            filter.price.$gte = parseInt(req.query.minPrice);
        if (req.query.maxPrice)
            filter.price.$lte = parseInt(req.query.maxPrice);
    }
    if (req.query.bedrooms) {
        filter.bedrooms = parseInt(req.query.bedrooms);
    }
    if (req.query.bathrooms) {
        filter.bathrooms = { $gte: parseInt(req.query.bathrooms) };
    }
    if (req.query.city) {
        filter['address.city'] = new RegExp(req.query.city, 'i');
    }
    if (req.query.state) {
        filter['address.state'] = new RegExp(req.query.state, 'i');
    }
    if (req.query.search) {
        filter.$text = { $search: req.query.search };
    }
    if (req.query.lat && req.query.lng && req.query.radius) {
        const lat = parseFloat(req.query.lat);
        const lng = parseFloat(req.query.lng);
        const radius = parseInt(req.query.radius);
        filter['address.coordinates'] = {
            $near: {
                $geometry: {
                    type: 'Point',
                    coordinates: [lng, lat]
                },
                $maxDistance: radius
            }
        };
    }
    let sort = { createdAt: -1 };
    if (req.query.sort) {
        switch (req.query.sort) {
            case 'price_asc':
                sort = { price: 1 };
                break;
            case 'price_desc':
                sort = { price: -1 };
                break;
            case 'newest':
                sort = { createdAt: -1 };
                break;
            case 'oldest':
                sort = { createdAt: 1 };
                break;
            case 'featured':
                sort = { featured: -1, createdAt: -1 };
                break;
        }
    }
    const properties = await Property_1.default.find(filter)
        .sort(sort)
        .skip(skip)
        .limit(limit)
        .select('-__v');
    const total = await Property_1.default.countDocuments(filter);
    res.json({
        properties,
        pagination: {
            currentPage: page,
            totalPages: Math.ceil(total / limit),
            totalProperties: total,
            hasNext: page < Math.ceil(total / limit),
            hasPrev: page > 1
        },
        filters: {
            type: req.query.type,
            status: req.query.status,
            listingType: req.query.listingType,
            priceRange: {
                min: req.query.minPrice,
                max: req.query.maxPrice
            }
        }
    });
});
exports.getProperty = (0, error_1.asyncHandler)(async (req, res) => {
    const property = await Property_1.default.findOne((0, tenant_1.addTenantFilter)(req.tenantId, { _id: req.params.id })).select('-__v');
    if (!property) {
        return res.status(404).json({ error: 'Property not found' });
    }
    res.json(property);
});
exports.createProperty = (0, error_1.asyncHandler)(async (req, res) => {
    const propertyData = {
        ...req.body,
        tenantId: req.tenantId
    };
    const property = new Property_1.default(propertyData);
    const savedProperty = await property.save();
    res.status(201).json(savedProperty);
});
exports.updateProperty = (0, error_1.asyncHandler)(async (req, res) => {
    const property = await Property_1.default.findOneAndUpdate((0, tenant_1.addTenantFilter)(req.tenantId, { _id: req.params.id }), req.body, { new: true, runValidators: true }).select('-__v');
    if (!property) {
        return res.status(404).json({ error: 'Property not found' });
    }
    res.json(property);
});
exports.deleteProperty = (0, error_1.asyncHandler)(async (req, res) => {
    const property = await Property_1.default.findOneAndDelete((0, tenant_1.addTenantFilter)(req.tenantId, { _id: req.params.id }));
    if (!property) {
        return res.status(404).json({ error: 'Property not found' });
    }
    res.json({ message: 'Property deleted successfully' });
});
exports.getFeaturedProperties = (0, error_1.asyncHandler)(async (req, res) => {
    const limit = parseInt(req.query.limit) || 6;
    const properties = await Property_1.default.find((0, tenant_1.addTenantFilter)(req.tenantId, { featured: true, status: 'available' }))
        .sort({ createdAt: -1 })
        .limit(limit)
        .select('-__v');
    res.json(properties);
});
exports.getPropertyStats = (0, error_1.asyncHandler)(async (req, res) => {
    const stats = await Property_1.default.aggregate([
        { $match: (0, tenant_1.addTenantFilter)(req.tenantId) },
        {
            $group: {
                _id: null,
                totalProperties: { $sum: 1 },
                averagePrice: { $avg: '$price' },
                minPrice: { $min: '$price' },
                maxPrice: { $max: '$price' },
                availableProperties: {
                    $sum: { $cond: [{ $eq: ['$status', 'available'] }, 1, 0] }
                },
                soldProperties: {
                    $sum: { $cond: [{ $eq: ['$status', 'sold'] }, 1, 0] }
                },
                rentedProperties: {
                    $sum: { $cond: [{ $eq: ['$status', 'rented'] }, 1, 0] }
                }
            }
        }
    ]);
    const byType = await Property_1.default.aggregate([
        { $match: (0, tenant_1.addTenantFilter)(req.tenantId) },
        { $group: { _id: '$type', count: { $sum: 1 } } }
    ]);
    const byCity = await Property_1.default.aggregate([
        { $match: (0, tenant_1.addTenantFilter)(req.tenantId) },
        { $group: { _id: '$address.city', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
        { $limit: 10 }
    ]);
    res.json({
        overview: stats[0] || {
            totalProperties: 0,
            averagePrice: 0,
            minPrice: 0,
            maxPrice: 0,
            availableProperties: 0,
            soldProperties: 0,
            rentedProperties: 0
        },
        byType,
        byCity
    });
});
//# sourceMappingURL=propertyController.js.map