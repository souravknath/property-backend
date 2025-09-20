import mongoose, { Document } from 'mongoose';
export interface ITenant extends Document {
    name: string;
    subdomain: string;
    email: string;
    phone?: string;
    address?: {
        street: string;
        city: string;
        state: string;
        zipCode: string;
        country: string;
    };
    settings: {
        branding?: {
            logo?: string;
            primaryColor?: string;
            secondaryColor?: string;
        };
        features?: {
            allowVirtualTours?: boolean;
            enableMortgageCalculator?: boolean;
            showMapView?: boolean;
        };
    };
    subscription: {
        plan: 'basic' | 'premium' | 'enterprise';
        status: 'active' | 'inactive' | 'suspended';
        expiresAt?: Date;
    };
    isActive: boolean;
    createdAt: Date;
    updatedAt: Date;
}
declare const _default: mongoose.Model<ITenant, {}, {}, {}, mongoose.Document<unknown, {}, ITenant, {}, {}> & ITenant & Required<{
    _id: unknown;
}> & {
    __v: number;
}, any>;
export default _default;
//# sourceMappingURL=Tenant.d.ts.map