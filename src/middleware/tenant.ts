import { Request, Response, NextFunction } from 'express';
import Tenant, { ITenant } from '../models/Tenant';

// Extend Request interface to include tenant information
declare global {
  namespace Express {
    interface Request {
      tenant?: ITenant;
      tenantId?: string;
    }
  }
}

export const resolveTenant = async (req: Request, res: Response, next: NextFunction) => {
  try {
    let tenantIdentifier: string | undefined;

    // Method 1: Get tenant from subdomain (e.g., abc-realty.yourdomain.com)
    const host = req.get('host');
    if (host) {
      const subdomain = host.split('.')[0];
      if (subdomain && subdomain !== 'www' && subdomain !== 'api') {
        tenantIdentifier = subdomain;
      }
    }

    // Method 2: Get tenant from custom header (fallback for development/testing)
    if (!tenantIdentifier) {
      tenantIdentifier = req.get('X-Tenant-ID') || req.get('X-Tenant-Subdomain');
    }

    // Method 3: Get tenant from query parameter (for testing purposes)
    if (!tenantIdentifier && process.env.NODE_ENV === 'development') {
      tenantIdentifier = req.query.tenant as string;
    }

    if (!tenantIdentifier) {
      return res.status(400).json({
        error: 'Tenant not specified',
        message: 'Please provide tenant information via subdomain or X-Tenant-ID header'
      });
    }

    // Find tenant by subdomain or ID
    const tenant = await Tenant.findOne({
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

    // Check subscription status
    if (tenant.subscription.expiresAt && tenant.subscription.expiresAt < new Date()) {
      return res.status(403).json({
        error: 'Subscription expired',
        message: 'Tenant subscription has expired'
      });
    }

    // Attach tenant information to request
    req.tenant = tenant;
    req.tenantId = (tenant._id as any).toString();

    next();
  } catch (error) {
    console.error('Error resolving tenant:', error);
    res.status(500).json({
      error: 'Internal server error',
      message: 'Failed to resolve tenant'
    });
  }
};

// Middleware to ensure tenant context for database operations
export const requireTenant = (req: Request, res: Response, next: NextFunction) => {
  if (!req.tenant || !req.tenantId) {
    return res.status(400).json({
      error: 'Tenant context required',
      message: 'This operation requires tenant context'
    });
  }
  next();
};

// Helper function to add tenant filter to mongoose queries
export const addTenantFilter = (tenantId: string, filter: any = {}) => {
  return {
    ...filter,
    tenantId: tenantId
  };
};

// Middleware for optional tenant resolution (for public endpoints)
export const optionalTenant = async (req: Request, res: Response, next: NextFunction) => {
  try {
    // Try to resolve tenant but don't fail if not found
    await resolveTenant(req, res, () => {
      // Continue regardless of tenant resolution success
      next();
    });
  } catch (error) {
    // Continue without tenant context
    next();
  }
};
