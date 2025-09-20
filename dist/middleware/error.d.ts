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
interface AppError extends Error {
    statusCode?: number;
    status?: string;
    isOperational?: boolean;
}
export declare const errorHandler: (error: AppError, req: Request, res: Response, next: NextFunction) => void;
export declare const notFound: (req: Request, res: Response, next: NextFunction) => void;
export declare const asyncHandler: (fn: Function) => (req: Request, res: Response, next: NextFunction) => void;
export {};
//# sourceMappingURL=error.d.ts.map