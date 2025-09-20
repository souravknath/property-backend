import express, { Request, Response } from 'express';
import { body, param, query } from 'express-validator';
import {
  getCurrentTenant,
  updateTenantSettings,
  createTenant,
  getAllTenants,
  updateTenantSubscription,
  deleteTenant,
  getTenantStats
} from '../controllers/tenantController';
import { resolveTenant, requireTenant, optionalTenant } from '../middleware/tenant';
import { asyncHandler } from '../middleware/error';

const router = express.Router();

// ==========================================
// PUBLIC ROUTES (No tenant context needed)
// ==========================================

/**
 * @route   POST /api/tenants
 * @desc    Create a new tenant (public registration)
 * @access  Public
 * @body    {name, subdomain, email, phone?, address?, settings?, subscription?}
 */
router.post('/',
  [
    body('name')
      .trim()
      .isLength({ min: 2, max: 100 })
      .withMessage('Tenant name must be between 2 and 100 characters'),
    body('subdomain')
      .trim()
      .isLength({ min: 3, max: 50 })
      .matches(/^[a-z0-9-]+$/)
      .withMessage('Subdomain must be 3-50 characters, lowercase letters, numbers, and hyphens only'),
    body('email')
      .isEmail()
      .normalizeEmail()
      .withMessage('Please provide a valid email address'),
    body('phone')
      .optional()
      .isMobilePhone('any')
      .withMessage('Please provide a valid phone number'),
    body('address.street').optional().trim().isLength({ max: 200 }),
    body('address.city').optional().trim().isLength({ max: 100 }),
    body('address.state').optional().trim().isLength({ max: 50 }),
    body('address.zipCode').optional().trim().isLength({ max: 20 }),
    body('address.country').optional().trim().isLength({ max: 50 })
  ],
  createTenant
);

/**
 * @route   GET /api/tenants/check-availability/:subdomain
 * @desc    Check if subdomain is available
 * @access  Public
 */
router.get('/check-availability/:subdomain',
  [
    param('subdomain')
      .trim()
      .isLength({ min: 3, max: 50 })
      .matches(/^[a-z0-9-]+$/)
      .withMessage('Invalid subdomain format')
  ],
  asyncHandler(async (req: Request, res: Response) => {
    const { subdomain } = req.params;
    const Tenant = require('../models/Tenant').default;
    
    const existing = await Tenant.findOne({ 
      subdomain: subdomain.toLowerCase() 
    });
    
    res.json({ 
      available: !existing,
      subdomain: subdomain.toLowerCase()
    });
  })
);

// ==========================================
// ADMIN ROUTES (Platform administration)
// ==========================================

/**
 * @route   GET /api/tenants/admin/all
 * @desc    Get all tenants with pagination and filtering
 * @access  Admin
 * @query   {page?, limit?, status?, plan?, search?}
 */
router.get('/admin/all',
  [
    query('page').optional().isInt({ min: 1 }).withMessage('Page must be a positive integer'),
    query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('Limit must be between 1 and 100'),
    query('status').optional().isIn(['active', 'inactive', 'suspended']).withMessage('Invalid status'),
    query('plan').optional().isIn(['basic', 'premium', 'enterprise']).withMessage('Invalid plan'),
    query('search').optional().trim().isLength({ min: 1, max: 100 })
  ],
  getAllTenants
);

/**
 * @route   GET /api/tenants/admin/stats
 * @desc    Get tenant statistics and analytics
 * @access  Admin
 */
router.get('/admin/stats', getTenantStats);

/**
 * @route   GET /api/tenants/admin/:tenantId
 * @desc    Get specific tenant details
 * @access  Admin
 */
router.get('/admin/:tenantId',
  [
    param('tenantId').isMongoId().withMessage('Invalid tenant ID')
  ],
  asyncHandler(async (req: Request, res: Response) => {
    const { tenantId } = req.params;
    const Tenant = require('../models/Tenant').default;
    
    const tenant = await Tenant.findById(tenantId).select('-__v');
    
    if (!tenant) {
      return res.status(404).json({ error: 'Tenant not found' });
    }
    
    res.json(tenant);
  })
);

/**
 * @route   PUT /api/tenants/admin/:tenantId/subscription
 * @desc    Update tenant subscription
 * @access  Admin
 */
router.put('/admin/:tenantId/subscription',
  [
    param('tenantId').isMongoId().withMessage('Invalid tenant ID'),
    body('plan').isIn(['basic', 'premium', 'enterprise']).withMessage('Invalid subscription plan'),
    body('status').isIn(['active', 'inactive', 'suspended']).withMessage('Invalid subscription status'),
    body('expiresAt').optional().isISO8601().withMessage('Invalid expiration date')
  ],
  updateTenantSubscription
);

/**
 * @route   PUT /api/tenants/admin/:tenantId/status
 * @desc    Activate/deactivate tenant account
 * @access  Admin
 */
router.put('/admin/:tenantId/status',
  [
    param('tenantId').isMongoId().withMessage('Invalid tenant ID'),
    body('isActive').isBoolean().withMessage('isActive must be a boolean value')
  ],
  asyncHandler(async (req: Request, res: Response) => {
    const { tenantId } = req.params;
    const { isActive } = req.body;
    const Tenant = require('../models/Tenant').default;
    
    const tenant = await Tenant.findByIdAndUpdate(
      tenantId,
      { isActive },
      { new: true, runValidators: true }
    ).select('-__v');
    
    if (!tenant) {
      return res.status(404).json({ error: 'Tenant not found' });
    }
    
    res.json({
      message: `Tenant ${isActive ? 'activated' : 'deactivated'} successfully`,
      tenant
    });
  })
);

/**
 * @route   DELETE /api/tenants/admin/:tenantId
 * @desc    Delete tenant (admin only)
 * @access  Admin
 */
router.delete('/admin/:tenantId',
  [
    param('tenantId').isMongoId().withMessage('Invalid tenant ID')
  ],
  deleteTenant
);

// ==========================================
// TENANT-SPECIFIC ROUTES (Requires tenant context)
// ==========================================

// Apply tenant resolution middleware for all routes below
router.use(resolveTenant);
router.use(requireTenant);

/**
 * @route   GET /api/tenants/current
 * @desc    Get current tenant information
 * @access  Tenant
 */
router.get('/current', getCurrentTenant);

/**
 * @route   PUT /api/tenants/settings
 * @desc    Update tenant settings
 * @access  Tenant
 * @body    {name?, phone?, address?, settings?}
 */
router.put('/settings',
  [
    body('name')
      .optional()
      .trim()
      .isLength({ min: 2, max: 100 })
      .withMessage('Name must be between 2 and 100 characters'),
    body('phone')
      .optional()
      .isMobilePhone('any')
      .withMessage('Please provide a valid phone number'),
    body('address.street').optional().trim().isLength({ max: 200 }),
    body('address.city').optional().trim().isLength({ max: 100 }),
    body('address.state').optional().trim().isLength({ max: 50 }),
    body('address.zipCode').optional().trim().isLength({ max: 20 }),
    body('address.country').optional().trim().isLength({ max: 50 }),
    body('settings.branding.primaryColor')
      .optional()
      .matches(/^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/)
      .withMessage('Primary color must be a valid hex color'),
    body('settings.branding.secondaryColor')
      .optional()
      .matches(/^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/)
      .withMessage('Secondary color must be a valid hex color'),
    body('settings.features.allowVirtualTours').optional().isBoolean(),
    body('settings.features.enableMortgageCalculator').optional().isBoolean(),
    body('settings.features.showMapView').optional().isBoolean()
  ],
  updateTenantSettings
);

/**
 * @route   GET /api/tenants/subscription
 * @desc    Get current tenant subscription details
 * @access  Tenant
 */
router.get('/subscription', asyncHandler(async (req: Request, res: Response) => {
  if (!req.tenant) {
    return res.status(404).json({ error: 'Tenant not found' });
  }

  const subscription = req.tenant.subscription;
  const now = new Date();
  
  // Calculate days until expiration
  let daysUntilExpiry = null;
  if (subscription.expiresAt) {
    const timeDiff = subscription.expiresAt.getTime() - now.getTime();
    daysUntilExpiry = Math.ceil(timeDiff / (1000 * 3600 * 24));
  }

  res.json({
    ...subscription,
    daysUntilExpiry,
    isExpired: subscription.expiresAt ? subscription.expiresAt < now : false
  });
}));

/**
 * @route   PUT /api/tenants/branding
 * @desc    Update tenant branding settings
 * @access  Tenant
 */
router.put('/branding',
  [
    body('logo').optional().isURL().withMessage('Logo must be a valid URL'),
    body('primaryColor')
      .optional()
      .matches(/^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/)
      .withMessage('Primary color must be a valid hex color'),
    body('secondaryColor')
      .optional()
      .matches(/^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/)
      .withMessage('Secondary color must be a valid hex color')
  ],
  asyncHandler(async (req: Request, res: Response) => {
    const { logo, primaryColor, secondaryColor } = req.body;
    const Tenant = require('../models/Tenant').default;
    
    const updateData: any = {};
    if (logo !== undefined) updateData['settings.branding.logo'] = logo;
    if (primaryColor !== undefined) updateData['settings.branding.primaryColor'] = primaryColor;
    if (secondaryColor !== undefined) updateData['settings.branding.secondaryColor'] = secondaryColor;

    const tenant = await Tenant.findByIdAndUpdate(
      req.tenantId,
      updateData,
      { new: true, runValidators: true }
    ).select('-__v');

    if (!tenant) {
      return res.status(404).json({ error: 'Tenant not found' });
    }

    res.json({
      message: 'Branding updated successfully',
      branding: tenant.settings.branding
    });
  })
);

/**
 * @route   PUT /api/tenants/features
 * @desc    Update tenant feature settings
 * @access  Tenant
 */
router.put('/features',
  [
    body('allowVirtualTours').optional().isBoolean(),
    body('enableMortgageCalculator').optional().isBoolean(),
    body('showMapView').optional().isBoolean()
  ],
  asyncHandler(async (req: Request, res: Response) => {
    const { allowVirtualTours, enableMortgageCalculator, showMapView } = req.body;
    const Tenant = require('../models/Tenant').default;
    
    const updateData: any = {};
    if (allowVirtualTours !== undefined) updateData['settings.features.allowVirtualTours'] = allowVirtualTours;
    if (enableMortgageCalculator !== undefined) updateData['settings.features.enableMortgageCalculator'] = enableMortgageCalculator;
    if (showMapView !== undefined) updateData['settings.features.showMapView'] = showMapView;

    const tenant = await Tenant.findByIdAndUpdate(
      req.tenantId,
      updateData,
      { new: true, runValidators: true }
    ).select('-__v');

    if (!tenant) {
      return res.status(404).json({ error: 'Tenant not found' });
    }

    res.json({
      message: 'Features updated successfully',
      features: tenant.settings.features
    });
  })
);

export default router;
