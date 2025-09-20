"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
const mongoose_1 = __importStar(require("mongoose"));
const PropertySchema = new mongoose_1.Schema({
    tenantId: {
        type: mongoose_1.default.Schema.Types.ObjectId,
        ref: 'Tenant',
        required: [true, 'Tenant ID is required'],
        index: true
    },
    title: {
        type: String,
        required: [true, 'Property title is required'],
        trim: true,
        maxlength: [200, 'Title cannot exceed 200 characters']
    },
    description: {
        type: String,
        required: [true, 'Property description is required'],
        maxlength: [2000, 'Description cannot exceed 2000 characters']
    },
    type: {
        type: String,
        enum: ['house', 'apartment', 'condo', 'townhouse', 'land', 'commercial'],
        required: [true, 'Property type is required']
    },
    status: {
        type: String,
        enum: ['available', 'sold', 'rented', 'pending', 'draft'],
        default: 'available',
        index: true
    },
    price: {
        type: Number,
        required: [true, 'Price is required'],
        min: [0, 'Price cannot be negative']
    },
    currency: {
        type: String,
        default: 'USD',
        uppercase: true
    },
    listingType: {
        type: String,
        enum: ['sale', 'rent'],
        required: [true, 'Listing type is required'],
        index: true
    },
    bedrooms: {
        type: Number,
        min: [0, 'Bedrooms cannot be negative']
    },
    bathrooms: {
        type: Number,
        min: [0, 'Bathrooms cannot be negative']
    },
    area: {
        value: {
            type: Number,
            required: [true, 'Area value is required'],
            min: [1, 'Area must be at least 1']
        },
        unit: {
            type: String,
            enum: ['sqft', 'sqm'],
            default: 'sqft'
        }
    },
    yearBuilt: {
        type: Number,
        min: [1800, 'Year built seems too old'],
        max: [new Date().getFullYear() + 2, 'Year built cannot be in the future']
    },
    lotSize: {
        value: Number,
        unit: {
            type: String,
            enum: ['sqft', 'sqm', 'acres']
        }
    },
    address: {
        street: {
            type: String,
            required: [true, 'Street address is required']
        },
        city: {
            type: String,
            required: [true, 'City is required'],
            index: true
        },
        state: {
            type: String,
            required: [true, 'State is required'],
            index: true
        },
        zipCode: {
            type: String,
            required: [true, 'Zip code is required']
        },
        country: {
            type: String,
            default: 'USA'
        },
        coordinates: {
            type: {
                type: String,
                enum: ['Point'],
                required: true
            },
            coordinates: {
                type: [Number],
                required: true,
                validate: {
                    validator: function (coords) {
                        return coords.length === 2 &&
                            coords[0] >= -180 && coords[0] <= 180 &&
                            coords[1] >= -90 && coords[1] <= 90;
                    },
                    message: 'Invalid coordinates format'
                }
            }
        }
    },
    features: [{
            type: String,
            trim: true
        }],
    amenities: [{
            type: String,
            trim: true
        }],
    images: [{
            type: String,
            validate: {
                validator: function (url) {
                    return /^https?:\/\/.+\.(jpg|jpeg|png|gif|webp)$/i.test(url);
                },
                message: 'Invalid image URL format'
            }
        }],
    virtualTourUrl: String,
    floorPlanUrl: String,
    agent: {
        name: {
            type: String,
            required: [true, 'Agent name is required']
        },
        email: {
            type: String,
            required: [true, 'Agent email is required'],
            match: [/^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/, 'Please enter a valid email']
        },
        phone: {
            type: String,
            required: [true, 'Agent phone is required']
        },
        photo: String
    },
    seoTitle: {
        type: String,
        maxlength: [60, 'SEO title cannot exceed 60 characters']
    },
    seoDescription: {
        type: String,
        maxlength: [160, 'SEO description cannot exceed 160 characters']
    },
    featured: {
        type: Boolean,
        default: false,
        index: true
    },
    listedAt: {
        type: Date,
        default: Date.now
    }
}, {
    timestamps: true
});
PropertySchema.index({ tenantId: 1, status: 1 });
PropertySchema.index({ tenantId: 1, listingType: 1 });
PropertySchema.index({ tenantId: 1, type: 1 });
PropertySchema.index({ tenantId: 1, price: 1 });
PropertySchema.index({ tenantId: 1, featured: -1 });
PropertySchema.index({ 'address.city': 1, 'address.state': 1 });
PropertySchema.index({ 'address.coordinates': '2dsphere' });
PropertySchema.index({
    title: 'text',
    description: 'text',
    'address.street': 'text',
    'address.city': 'text'
});
PropertySchema.index({
    tenantId: 1,
    status: 1,
    listingType: 1,
    price: 1
});
exports.default = mongoose_1.default.model('Property', PropertySchema);
//# sourceMappingURL=Property.js.map