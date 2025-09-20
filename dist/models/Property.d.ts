import mongoose, { Document } from 'mongoose';
export interface IProperty extends Document {
    tenantId: mongoose.Types.ObjectId;
    title: string;
    description: string;
    type: 'house' | 'apartment' | 'condo' | 'townhouse' | 'land' | 'commercial';
    status: 'available' | 'sold' | 'rented' | 'pending' | 'draft';
    price: number;
    currency: string;
    listingType: 'sale' | 'rent';
    bedrooms?: number;
    bathrooms?: number;
    area: {
        value: number;
        unit: 'sqft' | 'sqm';
    };
    yearBuilt?: number;
    lotSize?: {
        value: number;
        unit: 'sqft' | 'sqm' | 'acres';
    };
    address: {
        street: string;
        city: string;
        state: string;
        zipCode: string;
        country: string;
        coordinates: {
            type: 'Point';
            coordinates: [number, number];
        };
    };
    features: string[];
    amenities: string[];
    images: string[];
    virtualTourUrl?: string;
    floorPlanUrl?: string;
    agent: {
        name: string;
        email: string;
        phone: string;
        photo?: string;
    };
    seoTitle?: string;
    seoDescription?: string;
    featured: boolean;
    listedAt: Date;
    updatedAt: Date;
    createdAt: Date;
}
declare const _default: mongoose.Model<IProperty, {}, {}, {}, mongoose.Document<unknown, {}, IProperty, {}, {}> & IProperty & Required<{
    _id: unknown;
}> & {
    __v: number;
}, any>;
export default _default;
//# sourceMappingURL=Property.d.ts.map