import { Request, Response, NextFunction } from 'express';
import { ITenant } from '../models/Tenant';
declare global {
    namespace Express {
        interface Request {
            tenant?: ITenant;
            tenantId?: string;
        }
    }
}
export declare const resolveTenant: (req: Request, res: Response, next: NextFunction) => Promise<Response<any, Record<string, any>> | undefined>;
export declare const requireTenant: (req: Request, res: Response, next: NextFunction) => Response<any, Record<string, any>> | undefined;
export declare const addTenantFilter: (tenantId: string, filter?: any) => any;
export declare const optionalTenant: (req: Request, res: Response, next: NextFunction) => Promise<void>;
//# sourceMappingURL=tenant.d.ts.map