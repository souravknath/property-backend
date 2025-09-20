"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const express_validator_1 = require("express-validator");
const tenantController_1 = require("../controllers/tenantController");
const tenant_1 = require("../middleware/tenant");
const error_1 = require("../middleware/error");
const router = express_1.default.Router();
router.post('/', [
    (0, express_validator_1.body)('name')
        .trim()
        .isLength({ min: 2, max: 100 })
        .withMessage('Tenant name must be between 2 and 100 characters'),
    (0, express_validator_1.body)('subdomain')
        .trim()
        .isLength({ min: 3, max: 50 })
        .matches(/^[a-z0-9-]+$/)
        .withMessage('Subdomain must be 3-50 characters, lowercase letters, numbers, and hyphens only'),
    (0, express_validator_1.body)('email')
        .isEmail()
        .normalizeEmail()
        .withMessage('Please provide a valid email address'),
    (0, express_validator_1.body)('phone')
        .optional()
        .isMobilePhone('any')
        .withMessage('Please provide a valid phone number'),
    (0, express_validator_1.body)('address.street').optional().trim().isLength({ max: 200 }),
    (0, express_validator_1.body)('address.city').optional().trim().isLength({ max: 100 }),
    (0, express_validator_1.body)('address.state').optional().trim().isLength({ max: 50 }),
    (0, express_validator_1.body)('address.zipCode').optional().trim().isLength({ max: 20 }),
    (0, express_validator_1.body)('address.country').optional().trim().isLength({ max: 50 })
], tenantController_1.createTenant);
router.get('/check-availability/:subdomain', [
    (0, express_validator_1.param)('subdomain')
        .trim()
        .isLength({ min: 3, max: 50 })
        .matches(/^[a-z0-9-]+$/)
        .withMessage('Invalid subdomain format')
], (0, error_1.asyncHandler)(async (req, res) => {
    const { subdomain } = req.params;
    const Tenant = require('../models/Tenant').default;
    const existing = await Tenant.findOne({
        subdomain: subdomain.toLowerCase()
    });
    res.json({
        available: !existing,
        subdomain: subdomain.toLowerCase()
    });
}));
router.get('/admin/all', [
    (0, express_validator_1.query)('page').optional().isInt({ min: 1 }).withMessage('Page must be a positive integer'),
    (0, express_validator_1.query)('limit').optional().isInt({ min: 1, max: 100 }).withMessage('Limit must be between 1 and 100'),
    (0, express_validator_1.query)('status').optional().isIn(['active', 'inactive', 'suspended']).withMessage('Invalid status'),
    (0, express_validator_1.query)('plan').optional().isIn(['basic', 'premium', 'enterprise']).withMessage('Invalid plan'),
    (0, express_validator_1.query)('search').optional().trim().isLength({ min: 1, max: 100 })
], tenantController_1.getAllTenants);
router.get('/admin/stats', tenantController_1.getTenantStats);
router.get('/admin/:tenantId', [
    (0, express_validator_1.param)('tenantId').isMongoId().withMessage('Invalid tenant ID')
], (0, error_1.asyncHandler)(async (req, res) => {
    const { tenantId } = req.params;
    const Tenant = require('../models/Tenant').default;
    const tenant = await Tenant.findById(tenantId).select('-__v');
    if (!tenant) {
        return res.status(404).json({ error: 'Tenant not found' });
    }
    res.json(tenant);
}));
router.put('/admin/:tenantId/subscription', [
    (0, express_validator_1.param)('tenantId').isMongoId().withMessage('Invalid tenant ID'),
    (0, express_validator_1.body)('plan').isIn(['basic', 'premium', 'enterprise']).withMessage('Invalid subscription plan'),
    (0, express_validator_1.body)('status').isIn(['active', 'inactive', 'suspended']).withMessage('Invalid subscription status'),
    (0, express_validator_1.body)('expiresAt').optional().isISO8601().withMessage('Invalid expiration date')
], tenantController_1.updateTenantSubscription);
router.put('/admin/:tenantId/status', [
    (0, express_validator_1.param)('tenantId').isMongoId().withMessage('Invalid tenant ID'),
    (0, express_validator_1.body)('isActive').isBoolean().withMessage('isActive must be a boolean value')
], (0, error_1.asyncHandler)(async (req, res) => {
    const { tenantId } = req.params;
    const { isActive } = req.body;
    const Tenant = require('../models/Tenant').default;
    const tenant = await Tenant.findByIdAndUpdate(tenantId, { isActive }, { new: true, runValidators: true }).select('-__v');
    if (!tenant) {
        return res.status(404).json({ error: 'Tenant not found' });
    }
    res.json({
        message: `Tenant ${isActive ? 'activated' : 'deactivated'} successfully`,
        tenant
    });
}));
router.delete('/admin/:tenantId', [
    (0, express_validator_1.param)('tenantId').isMongoId().withMessage('Invalid tenant ID')
], tenantController_1.deleteTenant);
router.use(tenant_1.resolveTenant);
router.use(tenant_1.requireTenant);
router.get('/current', tenantController_1.getCurrentTenant);
router.put('/settings', [
    (0, express_validator_1.body)('name')
        .optional()
        .trim()
        .isLength({ min: 2, max: 100 })
        .withMessage('Name must be between 2 and 100 characters'),
    (0, express_validator_1.body)('phone')
        .optional()
        .isMobilePhone('any')
        .withMessage('Please provide a valid phone number'),
    (0, express_validator_1.body)('address.street').optional().trim().isLength({ max: 200 }),
    (0, express_validator_1.body)('address.city').optional().trim().isLength({ max: 100 }),
    (0, express_validator_1.body)('address.state').optional().trim().isLength({ max: 50 }),
    (0, express_validator_1.body)('address.zipCode').optional().trim().isLength({ max: 20 }),
    (0, express_validator_1.body)('address.country').optional().trim().isLength({ max: 50 }),
    (0, express_validator_1.body)('settings.branding.primaryColor')
        .optional()
        .matches(/^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/)
        .withMessage('Primary color must be a valid hex color'),
    (0, express_validator_1.body)('settings.branding.secondaryColor')
        .optional()
        .matches(/^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/)
        .withMessage('Secondary color must be a valid hex color'),
    (0, express_validator_1.body)('settings.features.allowVirtualTours').optional().isBoolean(),
    (0, express_validator_1.body)('settings.features.enableMortgageCalculator').optional().isBoolean(),
    (0, express_validator_1.body)('settings.features.showMapView').optional().isBoolean()
], tenantController_1.updateTenantSettings);
router.get('/subscription', (0, error_1.asyncHandler)(async (req, res) => {
    if (!req.tenant) {
        return res.status(404).json({ error: 'Tenant not found' });
    }
    const subscription = req.tenant.subscription;
    const now = new Date();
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
router.put('/branding', [
    (0, express_validator_1.body)('logo').optional().isURL().withMessage('Logo must be a valid URL'),
    (0, express_validator_1.body)('primaryColor')
        .optional()
        .matches(/^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/)
        .withMessage('Primary color must be a valid hex color'),
    (0, express_validator_1.body)('secondaryColor')
        .optional()
        .matches(/^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/)
        .withMessage('Secondary color must be a valid hex color')
], (0, error_1.asyncHandler)(async (req, res) => {
    const { logo, primaryColor, secondaryColor } = req.body;
    const Tenant = require('../models/Tenant').default;
    const updateData = {};
    if (logo !== undefined)
        updateData['settings.branding.logo'] = logo;
    if (primaryColor !== undefined)
        updateData['settings.branding.primaryColor'] = primaryColor;
    if (secondaryColor !== undefined)
        updateData['settings.branding.secondaryColor'] = secondaryColor;
    const tenant = await Tenant.findByIdAndUpdate(req.tenantId, updateData, { new: true, runValidators: true }).select('-__v');
    if (!tenant) {
        return res.status(404).json({ error: 'Tenant not found' });
    }
    res.json({
        message: 'Branding updated successfully',
        branding: tenant.settings.branding
    });
}));
router.put('/features', [
    (0, express_validator_1.body)('allowVirtualTours').optional().isBoolean(),
    (0, express_validator_1.body)('enableMortgageCalculator').optional().isBoolean(),
    (0, express_validator_1.body)('showMapView').optional().isBoolean()
], (0, error_1.asyncHandler)(async (req, res) => {
    const { allowVirtualTours, enableMortgageCalculator, showMapView } = req.body;
    const Tenant = require('../models/Tenant').default;
    const updateData = {};
    if (allowVirtualTours !== undefined)
        updateData['settings.features.allowVirtualTours'] = allowVirtualTours;
    if (enableMortgageCalculator !== undefined)
        updateData['settings.features.enableMortgageCalculator'] = enableMortgageCalculator;
    if (showMapView !== undefined)
        updateData['settings.features.showMapView'] = showMapView;
    const tenant = await Tenant.findByIdAndUpdate(req.tenantId, updateData, { new: true, runValidators: true }).select('-__v');
    if (!tenant) {
        return res.status(404).json({ error: 'Tenant not found' });
    }
    res.json({
        message: 'Features updated successfully',
        features: tenant.settings.features
    });
}));
exports.default = router;
//# sourceMappingURL=tenants.js.map