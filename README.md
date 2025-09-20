# Real Estate Multi-Tenant Backend API

A comprehensive backend API for a multi-tenant real estate application built with Node.js, Express, TypeScript, and MongoDB.

## Features

- **Multi-tenancy**: Tenant isolation using subdomain-based routing and database-level filtering
- **Geospatial Search**: MongoDB geospatial queries for location-based property searches
- **Property Management**: Full CRUD operations for real estate properties
- **Tenant Management**: Subscription-based tenant management system
- **Advanced Filtering**: Price range, property type, location, and text search
- **Pagination**: Efficient pagination for large datasets
- **Rate Limiting**: Protection against abuse and spam
- **Error Handling**: Comprehensive error handling and validation
- **TypeScript**: Full TypeScript support for type safety

## Tech Stack

- **Runtime**: Node.js with TypeScript
- **Framework**: Express.js
- **Database**: MongoDB with Mongoose ODM
- **Security**: Helmet, CORS, Rate limiting
- **Validation**: Express-validator with Mongoose validation
- **Logging**: Morgan for HTTP request logging

## Quick Start

### Prerequisites

- Node.js (v16 or higher)
- MongoDB (local installation or MongoDB Atlas)
- npm or yarn

### Installation

1. Install dependencies:
```bash
npm install
```

2. Set up environment variables:
```bash
cp .env.example .env
```

3. Update the `.env` file with your configuration:
```env
MONGODB_URI=mongodb://localhost:27017/realestate-dev
PORT=5000
NODE_ENV=development
JWT_SECRET=your-super-secret-jwt-key
FRONTEND_URL=http://localhost:3000
```

4. Build the TypeScript code:
```bash
npm run build
```

5. Start the development server:
```bash
npm run dev
```

The API will be available at `http://localhost:5000`

## API Endpoints

### Health Check
- `GET /health` - Server health status

### Tenants
- `POST /api/tenants` - Create new tenant
- `GET /api/tenants/current` - Get current tenant info
- `PUT /api/tenants/settings` - Update tenant settings
- `GET /api/tenants/admin/all` - Get all tenants (admin)
- `GET /api/tenants/admin/stats` - Get tenant statistics (admin)

### Properties
- `GET /api/properties` - Get properties with filtering and pagination
- `GET /api/properties/:id` - Get single property
- `POST /api/properties` - Create new property
- `PUT /api/properties/:id` - Update property
- `DELETE /api/properties/:id` - Delete property
- `GET /api/properties/featured` - Get featured properties
- `GET /api/properties/stats` - Get property statistics

## Multi-Tenancy

The API supports multi-tenancy through:

1. **Subdomain Resolution**: `abc-realty.yourdomain.com` automatically resolves to the "abc-realty" tenant
2. **Header-based**: Send `X-Tenant-ID` header with tenant subdomain or ID
3. **Query Parameter**: For development, use `?tenant=abc-realty`

All data operations are automatically scoped to the current tenant.

## Property Search & Filtering

### Query Parameters

- `page` - Page number (default: 1)
- `limit` - Items per page (default: 10)
- `type` - Property type (house, apartment, condo, etc.)
- `status` - Property status (available, sold, rented, etc.)
- `listingType` - sale or rent
- `minPrice` / `maxPrice` - Price range
- `bedrooms` - Number of bedrooms
- `bathrooms` - Minimum bathrooms
- `city` / `state` - Location filters
- `search` - Text search in title/description
- `sort` - Sort options (price_asc, price_desc, newest, oldest, featured)

### Location-based Search

Find properties near a location:
```
GET /api/properties?lat=40.7128&lng=-74.0060&radius=5000
```

Parameters:
- `lat` - Latitude
- `lng` - Longitude  
- `radius` - Search radius in meters

## Database Schema

### Tenant Schema
```typescript
{
  name: string;
  subdomain: string; // unique
  email: string; // unique
  phone?: string;
  address?: Address;
  settings: TenantSettings;
  subscription: Subscription;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}
```

### Property Schema
```typescript
{
  tenantId: ObjectId; // Reference to tenant
  title: string;
  description: string;
  type: PropertyType;
  status: PropertyStatus;
  price: number;
  listingType: 'sale' | 'rent';
  bedrooms?: number;
  bathrooms?: number;
  area: { value: number; unit: string };
  address: AddressWithCoordinates; // GeoJSON for geospatial queries
  features: string[];
  amenities: string[];
  images: string[];
  agent: AgentInfo;
  featured: boolean;
  createdAt: Date;
  updatedAt: Date;
}
```

## Development

### Scripts

- `npm run dev` - Start development server with hot reload
- `npm run build` - Build TypeScript to JavaScript
- `npm run start` - Start production server
- `npm run watch` - Watch TypeScript files
- `npm test` - Run tests

### Project Structure

```
src/
├── config/
│   └── database.ts          # MongoDB connection
├── controllers/
│   ├── propertyController.ts # Property CRUD operations
│   └── tenantController.ts   # Tenant management
├── middleware/
│   ├── error.ts             # Error handling
│   └── tenant.ts            # Multi-tenancy middleware
├── models/
│   ├── Property.ts          # Property schema
│   └── Tenant.ts            # Tenant schema
├── routes/
│   ├── properties.ts        # Property routes
│   └── tenants.ts           # Tenant routes
└── index.ts                 # Main application
```

## MongoDB Setup

### Local MongoDB
1. Install MongoDB Community Edition
2. Start MongoDB service
3. Create a database named `realestate-dev`

### MongoDB Atlas (Recommended for Production)
1. Create account at https://cloud.mongodb.com
2. Create a new cluster
3. Get connection string and update `MONGODB_URI` in `.env`

Example connection string:
```
mongodb+srv://username:password@cluster.mongodb.net/realestate?retryWrites=true&w=majority
```

## Production Deployment

### Environment Variables for Production

```env
NODE_ENV=production
MONGODB_URI=mongodb+srv://user:pass@cluster.mongodb.net/realestate
PORT=5000
JWT_SECRET=your-production-secret-key
FRONTEND_URL=https://yourdomain.com
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100
```

### Build and Deploy

```bash
# Build the application
npm run build

# Start production server
npm start
```

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests for new functionality
5. Submit a pull request

## License

MIT License - see LICENSE file for details
