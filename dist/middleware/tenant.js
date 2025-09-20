"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.optionalTenant = exports.addTenantFilter = exports.requireTenant = exports.resolveTenant = void 0;
const Tenant_1 = __importDefault(require("../models/Tenant"));
const resolveTenant = async (req, res, next) => {
    try {
        let tenantIdentifier;
        const host = req.get('host');
        if (host) {
            const subdomain = host.split('.')[0];
            if (subdomain && subdomain !== 'www' && subdomain !== 'api') {
                tenantIdentifier = subdomain;
            }
        }
        if (!tenantIdentifier) {
            tenantIdentifier = req.get('X-Tenant-ID') || req.get('X-Tenant-Subdomain');
        }
        if (!tenantIdentifier && process.env.NODE_ENV === 'development') {
            tenantIdentifier = req.query.tenant;
        }
        if (!tenantIdentifier) {
            return res.status(400).json({
                error: 'Tenant not specified',
                message: 'Please provide tenant information via subdomain or X-Tenant-ID header'
            });
        }
        const tenant = await Tenant_1.default.findOne({
            $or: [
                { subdomain: tenantIdentifier.toLowerCase() },
                { _id: tenantIdentifier }
            ],
            isActive: true,
            'subscription.status': 'active'
        });
        if (!tenant) {
            return res.status(404).json({
                error: 'Tenant not found',
                message: 'The specified tenant does not exist or is inactive'
            });
        }
        if (tenant.subscription.expiresAt && tenant.subscription.expiresAt < new Date()) {
            return res.status(403).json({
                error: 'Subscription expired',
                message: 'Tenant subscription has expired'
            });
        }
        req.tenant = tenant;
        req.tenantId = tenant._id.toString();
        next();
    }
    catch (error) {
        console.error('Error resolving tenant:', error);
        res.status(500).json({
            error: 'Internal server error',
            message: 'Failed to resolve tenant'
        });
    }
};
exports.resolveTenant = resolveTenant;
const requireTenant = (req, res, next) => {
    if (!req.tenant || !req.tenantId) {
        return res.status(400).json({
            error: 'Tenant context required',
            message: 'This operation requires tenant context'
        });
    }
    next();
};
exports.requireTenant = requireTenant;
const addTenantFilter = (tenantId, filter = {}) => {
    return {
        ...filter,
        tenantId: tenantId
    };
};
exports.addTenantFilter = addTenantFilter;
const optionalTenant = async (req, res, next) => {
    try {
        await (0, exports.resolveTenant)(req, res, () => {
            next();
        });
    }
    catch (error) {
        next();
    }
};
exports.optionalTenant = optionalTenant;
//# sourceMappingURL=tenant.js.map