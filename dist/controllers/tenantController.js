"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getTenantStats = exports.deleteTenant = exports.updateTenantSubscription = exports.getAllTenants = exports.createTenant = exports.updateTenantSettings = exports.getCurrentTenant = void 0;
const Tenant_1 = __importDefault(require("../models/Tenant"));
const error_1 = require("../middleware/error");
exports.getCurrentTenant = (0, error_1.asyncHandler)(async (req, res) => {
    if (!req.tenant) {
        return res.status(404).json({ error: 'Tenant not found' });
    }
    res.json(req.tenant);
});
exports.updateTenantSettings = (0, error_1.asyncHandler)(async (req, res) => {
    const allowedUpdates = ['name', 'phone', 'address', 'settings'];
    const updates = {};
    Object.keys(req.body).forEach(key => {
        if (allowedUpdates.includes(key)) {
            updates[key] = req.body[key];
        }
    });
    const tenant = await Tenant_1.default.findByIdAndUpdate(req.tenantId, updates, { new: true, runValidators: true }).select('-__v');
    if (!tenant) {
        return res.status(404).json({ error: 'Tenant not found' });
    }
    res.json(tenant);
});
exports.createTenant = (0, error_1.asyncHandler)(async (req, res) => {
    const { name, subdomain, email, phone, address, settings, subscription } = req.body;
    const existingTenant = await Tenant_1.default.findOne({ subdomain: subdomain.toLowerCase() });
    if (existingTenant) {
        return res.status(400).json({ error: 'Subdomain already taken' });
    }
    const existingEmail = await Tenant_1.default.findOne({ email: email.toLowerCase() });
    if (existingEmail) {
        return res.status(400).json({ error: 'Email already registered' });
    }
    const tenant = new Tenant_1.default({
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
exports.getAllTenants = (0, error_1.asyncHandler)(async (req, res) => {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;
    let filter = {};
    if (req.query.status) {
        filter['subscription.status'] = req.query.status;
    }
    if (req.query.plan) {
        filter['subscription.plan'] = req.query.plan;
    }
    if (req.query.search) {
        filter.$or = [
            { name: new RegExp(req.query.search, 'i') },
            { email: new RegExp(req.query.search, 'i') },
            { subdomain: new RegExp(req.query.search, 'i') }
        ];
    }
    const tenants = await Tenant_1.default.find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .select('-__v');
    const total = await Tenant_1.default.countDocuments(filter);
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
exports.updateTenantSubscription = (0, error_1.asyncHandler)(async (req, res) => {
    const { tenantId } = req.params;
    const { plan, status, expiresAt } = req.body;
    const tenant = await Tenant_1.default.findByIdAndUpdate(tenantId, {
        'subscription.plan': plan,
        'subscription.status': status,
        'subscription.expiresAt': expiresAt
    }, { new: true, runValidators: true }).select('-__v');
    if (!tenant) {
        return res.status(404).json({ error: 'Tenant not found' });
    }
    res.json(tenant);
});
exports.deleteTenant = (0, error_1.asyncHandler)(async (req, res) => {
    const { tenantId } = req.params;
    const tenant = await Tenant_1.default.findByIdAndDelete(tenantId);
    if (!tenant) {
        return res.status(404).json({ error: 'Tenant not found' });
    }
    res.json({ message: 'Tenant deleted successfully' });
});
exports.getTenantStats = (0, error_1.asyncHandler)(async (req, res) => {
    const stats = await Tenant_1.default.aggregate([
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
    const byPlan = await Tenant_1.default.aggregate([
        { $group: { _id: '$subscription.plan', count: { $sum: 1 } } }
    ]);
    const recentTenants = await Tenant_1.default.find()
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
//# sourceMappingURL=tenantController.js.map