import { Request, Response } from 'express';
import Tenant, { ITenant } from '../models/Tenant';
import { asyncHandler } from '../middleware/error';

// Get current tenant
export const getCurrentTenant = asyncHandler(async (req: Request, res: Response) => {
  if (!req.tenant) {
    return res.status(404).json({ error: 'Tenant not found' });
  }

  res.json(req.tenant);
});

// Update tenant settings
export const updateTenantSettings = asyncHandler(async (req: Request, res: Response) => {
  const allowedUpdates = ['name', 'phone', 'address', 'settings'];
  const updates: any = {};

  // Filter allowed updates
  Object.keys(req.body).forEach(key => {
    if (allowedUpdates.includes(key)) {
      updates[key] = req.body[key];
    }
  });

  const tenant = await Tenant.findByIdAndUpdate(
    req.tenantId,
    updates,
    { new: true, runValidators: true }
  ).select('-__v');

  if (!tenant) {
    return res.status(404).json({ error: 'Tenant not found' });
  }

  res.json(tenant);
});

// Create new tenant (admin function)
export const createTenant = asyncHandler(async (req: Request, res: Response) => {
  const { name, subdomain, email, phone, address, settings, subscription } = req.body;

  // Check if subdomain is already taken
  const existingTenant = await Tenant.findOne({ subdomain: subdomain.toLowerCase() });
  if (existingTenant) {
    return res.status(400).json({ error: 'Subdomain already taken' });
  }

  // Check if email is already taken
  const existingEmail = await Tenant.findOne({ email: email.toLowerCase() });
  if (existingEmail) {
    return res.status(400).json({ error: 'Email already registered' });
  }

  const tenant = new Tenant({
    name,
    subdomain: subdomain.toLowerCase(),
    email: email.toLowerCase(),
    phone,
    address,
    settings: {
      branding: {
        primaryColor: settings?.branding?.primaryColor || '#007bff',
        secondaryColor: settings?.branding?.secondaryColor || '#6c757d',
        ...settings?.branding
      },
      features: {
        allowVirtualTours: true,
        enableMortgageCalculator: true,
        showMapView: true,
        ...settings?.features
      }
    },
    subscription: {
      plan: subscription?.plan || 'basic',
      status: subscription?.status || 'active',
      expiresAt: subscription?.expiresAt
    }
  });

  const savedTenant = await tenant.save();
  res.status(201).json(savedTenant);
});

// Get all tenants (admin function)
export const getAllTenants = asyncHandler(async (req: Request, res: Response) => {
  const page = parseInt(req.query.page as string) || 1;
  const limit = parseInt(req.query.limit as string) || 10;
  const skip = (page - 1) * limit;

  let filter: any = {};

  // Add filters
  if (req.query.status) {
    filter['subscription.status'] = req.query.status;
  }
  if (req.query.plan) {
    filter['subscription.plan'] = req.query.plan;
  }
  if (req.query.search) {
    filter.$or = [
      { name: new RegExp(req.query.search as string, 'i') },
      { email: new RegExp(req.query.search as string, 'i') },
      { subdomain: new RegExp(req.query.search as string, 'i') }
    ];
  }

  const tenants = await Tenant.find(filter)
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limit)
    .select('-__v');

  const total = await Tenant.countDocuments(filter);

  res.json({
    tenants,
    pagination: {
      currentPage: page,
      totalPages: Math.ceil(total / limit),
      totalTenants: total,
      hasNext: page < Math.ceil(total / limit),
      hasPrev: page > 1
    }
  });
});

// Update tenant subscription (admin function)
export const updateTenantSubscription = asyncHandler(async (req: Request, res: Response) => {
  const { tenantId } = req.params;
  const { plan, status, expiresAt } = req.body;

  const tenant = await Tenant.findByIdAndUpdate(
    tenantId,
    {
      'subscription.plan': plan,
      'subscription.status': status,
      'subscription.expiresAt': expiresAt
    },
    { new: true, runValidators: true }
  ).select('-__v');

  if (!tenant) {
    return res.status(404).json({ error: 'Tenant not found' });
  }

  res.json(tenant);
});

// Delete tenant (admin function)
export const deleteTenant = asyncHandler(async (req: Request, res: Response) => {
  const { tenantId } = req.params;

  const tenant = await Tenant.findByIdAndDelete(tenantId);

  if (!tenant) {
    return res.status(404).json({ error: 'Tenant not found' });
  }

  // Note: In production, you might want to soft delete and clean up related data
  res.json({ message: 'Tenant deleted successfully' });
});

// Get tenant statistics (admin function)
export const getTenantStats = asyncHandler(async (req: Request, res: Response) => {
  const stats = await Tenant.aggregate([
    {
      $group: {
        _id: null,
        totalTenants: { $sum: 1 },
        activeTenants: {
          $sum: { $cond: [{ $eq: ['$subscription.status', 'active'] }, 1, 0] }
        },
        inactiveTenants: {
          $sum: { $cond: [{ $eq: ['$subscription.status', 'inactive'] }, 1, 0] }
        },
        suspendedTenants: {
          $sum: { $cond: [{ $eq: ['$subscription.status', 'suspended'] }, 1, 0] }
        }
      }
    }
  ]);

  // Get tenants by plan
  const byPlan = await Tenant.aggregate([
    { $group: { _id: '$subscription.plan', count: { $sum: 1 } } }
  ]);

  // Recent tenants
  const recentTenants = await Tenant.find()
    .sort({ createdAt: -1 })
    .limit(5)
    .select('name email subdomain createdAt subscription.plan');

  res.json({
    overview: stats[0] || {
      totalTenants: 0,
      activeTenants: 0,
      inactiveTenants: 0,
      suspendedTenants: 0
    },
    byPlan,
    recentTenants
  });
});
