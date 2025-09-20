import { ITenant } from '../models/Tenant';

declare global {
  namespace Express {
    interface Request {
      tenant?: ITenant;
      tenantId?: string;
    }
  }
}
