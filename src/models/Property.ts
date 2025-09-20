import mongoose, { Schema, Document } from 'mongoose';

export interface IProperty extends Document {
  tenantId: mongoose.Types.ObjectId;
  title: string;
  description: string;
  type: 'house' | 'apartment' | 'condo' | 'townhouse' | 'land' | 'commercial';
  status: 'available' | 'sold' | 'rented' | 'pending' | 'draft';
  price: number;
  currency: string;
  listingType: 'sale' | 'rent';
  
  // Property Details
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
  
  // Location with geospatial indexing
  address: {
    street: string;
    city: string;
    state: string;
    zipCode: string;
    country: string;
    coordinates: {
      type: 'Point';
      coordinates: [number, number]; // [longitude, latitude]
    };
  };
  
  // Features and Amenities
  features: string[];
  amenities: string[];
  
  // Media
  images: string[];
  virtualTourUrl?: string;
  floorPlanUrl?: string;
  
  // Agent/Contact Information
  agent: {
    name: string;
    email: string;
    phone: string;
    photo?: string;
  };
  
  // SEO and Marketing
  seoTitle?: string;
  seoDescription?: string;
  featured: boolean;
  
  // Timestamps
  listedAt: Date;
  updatedAt: Date;
  createdAt: Date;
}

const PropertySchema: Schema = new Schema({
  tenantId: {
    type: mongoose.Schema.Types.ObjectId,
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
  
  // Property Details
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
  
  // Location with GeoJSON for geospatial queries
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
          validator: function(coords: number[]) {
            return coords.length === 2 && 
                   coords[0] >= -180 && coords[0] <= 180 && // longitude
                   coords[1] >= -90 && coords[1] <= 90;     // latitude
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
      validator: function(url: string) {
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

// Indexes for performance
PropertySchema.index({ tenantId: 1, status: 1 });
PropertySchema.index({ tenantId: 1, listingType: 1 });
PropertySchema.index({ tenantId: 1, type: 1 });
PropertySchema.index({ tenantId: 1, price: 1 });
PropertySchema.index({ tenantId: 1, featured: -1 });
PropertySchema.index({ 'address.city': 1, 'address.state': 1 });

// Geospatial index for location-based queries
PropertySchema.index({ 'address.coordinates': '2dsphere' });

// Text index for search functionality
PropertySchema.index({ 
  title: 'text', 
  description: 'text',
  'address.street': 'text',
  'address.city': 'text'
});

// Compound index for common queries
PropertySchema.index({ 
  tenantId: 1, 
  status: 1, 
  listingType: 1, 
  price: 1 
});

export default mongoose.model<IProperty>('Property', PropertySchema);
