import { Request, Response } from 'express';
import Property, { IProperty } from '../models/Property';
import { addTenantFilter } from '../middleware/tenant';
import { asyncHandler } from '../middleware/error';

// Get all properties for a tenant
export const getProperties = asyncHandler(async (req: Request, res: Response) => {
  const page = parseInt(req.query.page as string) || 1;
  const limit = parseInt(req.query.limit as string) || 10;
  const skip = (page - 1) * limit;

  // Build filter object
  let filter = addTenantFilter(req.tenantId!);

  // Add search filters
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
    if (req.query.minPrice) filter.price.$gte = parseInt(req.query.minPrice as string);
    if (req.query.maxPrice) filter.price.$lte = parseInt(req.query.maxPrice as string);
  }
  if (req.query.bedrooms) {
    filter.bedrooms = parseInt(req.query.bedrooms as string);
  }
  if (req.query.bathrooms) {
    filter.bathrooms = { $gte: parseInt(req.query.bathrooms as string) };
  }
  if (req.query.city) {
    filter['address.city'] = new RegExp(req.query.city as string, 'i');
  }
  if (req.query.state) {
    filter['address.state'] = new RegExp(req.query.state as string, 'i');
  }

  // Text search
  if (req.query.search) {
    filter.$text = { $search: req.query.search as string };
  }

  // Location-based search (nearby properties)
  if (req.query.lat && req.query.lng && req.query.radius) {
    const lat = parseFloat(req.query.lat as string);
    const lng = parseFloat(req.query.lng as string);
    const radius = parseInt(req.query.radius as string); // in meters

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

  // Sort options
  let sort: any = { createdAt: -1 }; // Default sort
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

  const properties = await Property.find(filter)
    .sort(sort)
    .skip(skip)
    .limit(limit)
    .select('-__v');

  const total = await Property.countDocuments(filter);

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

// Get single property
export const getProperty = asyncHandler(async (req: Request, res: Response) => {
  const property = await Property.findOne(
    addTenantFilter(req.tenantId!, { _id: req.params.id })
  ).select('-__v');

  if (!property) {
    return res.status(404).json({ error: 'Property not found' });
  }

  res.json(property);
});

// Create new property
export const createProperty = asyncHandler(async (req: Request, res: Response) => {
  const propertyData = {
    ...req.body,
    tenantId: req.tenantId
  };

  const property = new Property(propertyData);
  const savedProperty = await property.save();

  res.status(201).json(savedProperty);
});

// Update property
export const updateProperty = asyncHandler(async (req: Request, res: Response) => {
  const property = await Property.findOneAndUpdate(
    addTenantFilter(req.tenantId!, { _id: req.params.id }),
    req.body,
    { new: true, runValidators: true }
  ).select('-__v');

  if (!property) {
    return res.status(404).json({ error: 'Property not found' });
  }

  res.json(property);
});

// Delete property
export const deleteProperty = asyncHandler(async (req: Request, res: Response) => {
  const property = await Property.findOneAndDelete(
    addTenantFilter(req.tenantId!, { _id: req.params.id })
  );

  if (!property) {
    return res.status(404).json({ error: 'Property not found' });
  }

  res.json({ message: 'Property deleted successfully' });
});

// Get featured properties
export const getFeaturedProperties = asyncHandler(async (req: Request, res: Response) => {
  const limit = parseInt(req.query.limit as string) || 6;

  const properties = await Property.find(
    addTenantFilter(req.tenantId!, { featured: true, status: 'available' })
  )
    .sort({ createdAt: -1 })
    .limit(limit)
    .select('-__v');

  res.json(properties);
});

// Get property statistics
export const getPropertyStats = asyncHandler(async (req: Request, res: Response) => {
  const stats = await Property.aggregate([
    { $match: addTenantFilter(req.tenantId!) },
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

  // Get properties by type
  const byType = await Property.aggregate([
    { $match: addTenantFilter(req.tenantId!) },
    { $group: { _id: '$type', count: { $sum: 1 } } }
  ]);

  // Get properties by city
  const byCity = await Property.aggregate([
    { $match: addTenantFilter(req.tenantId!) },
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
