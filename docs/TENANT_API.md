# Tenant Management API Documentation

This document describes the comprehensive Tenant Management API for the multi-tenant property management system.

## Overview

The tenant system supports multi-tenancy through subdomains (e.g., `abc-realty.yourdomain.com`) and provides both public and tenant-specific endpoints for managing tenant accounts, settings, and subscriptions.

## Authentication & Tenant Resolution

### Tenant Context Resolution Methods

1. **Subdomain-based** (Primary): `abc-realty.yourdomain.com`
2. **Header-based**: `X-Tenant-ID` or `X-Tenant-Subdomain`
3. **Query Parameter** (Development only): `?tenant=abc-realty`

### Route Categories

- **Public Routes**: No tenant context required
- **Admin Routes**: Platform administration (requires admin authentication)
- **Tenant Routes**: Requires tenant context resolution

---

## Public Routes

### 1. Create Tenant (Registration)

```http
POST /api/tenants
Content-Type: application/json

{
  "name": "ABC Realty",
  "subdomain": "abc-realty",
  "email": "admin@abcrealty.com",
  "phone": "+1234567890",
  "address": {
    "street": "123 Main St",
    "city": "Anytown",
    "state": "CA",
    "zipCode": "12345",
    "country": "USA"
  },
  "settings": {
    "branding": {
      "primaryColor": "#007bff",
      "secondaryColor": "#6c757d"
    },
    "features": {
      "allowVirtualTours": true,
      "enableMortgageCalculator": true,
      "showMapView": true
    }
  }
}
```

**Response:**
```json
{
  "_id": "tenant_id",
  "name": "ABC Realty",
  "subdomain": "abc-realty",
  "email": "admin@abcrealty.com",
  "phone": "+1234567890",
  "address": { /* address object */ },
  "settings": { /* settings object */ },
  "subscription": {
    "plan": "basic",
    "status": "active"
  },
  "isActive": true,
  "createdAt": "2025-09-15T10:00:00.000Z",
  "updatedAt": "2025-09-15T10:00:00.000Z"
}
```

### 2. Check Subdomain Availability

```http
GET /api/tenants/check-availability/abc-realty
```

**Response:**
```json
{
  "available": false,
  "subdomain": "abc-realty"
}
```

---

## Admin Routes

### 1. Get All Tenants (with Pagination & Filtering)

```http
GET /api/tenants/admin/all?page=1&limit=10&status=active&plan=premium&search=realty
```

**Query Parameters:**
- `page` (optional): Page number (default: 1)
- `limit` (optional): Items per page (default: 10, max: 100)
- `status` (optional): Filter by subscription status (`active`, `inactive`, `suspended`)
- `plan` (optional): Filter by subscription plan (`basic`, `premium`, `enterprise`)
- `search` (optional): Search in name, email, or subdomain

**Response:**
```json
{
  "tenants": [
    {
      "_id": "tenant_id",
      "name": "ABC Realty",
      "subdomain": "abc-realty",
      "email": "admin@abcrealty.com",
      "subscription": {
        "plan": "premium",
        "status": "active"
      },
      "createdAt": "2025-09-15T10:00:00.000Z"
    }
  ],
  "pagination": {
    "currentPage": 1,
    "totalPages": 5,
    "totalTenants": 47,
    "hasNext": true,
    "hasPrev": false
  }
}
```

### 2. Get Tenant Statistics

```http
GET /api/tenants/admin/stats
```

**Response:**
```json
{
  "overview": {
    "totalTenants": 150,
    "activeTenants": 135,
    "inactiveTenants": 10,
    "suspendedTenants": 5
  },
  "byPlan": [
    { "_id": "basic", "count": 80 },
    { "_id": "premium", "count": 50 },
    { "_id": "enterprise", "count": 20 }
  ],
  "recentTenants": [
    {
      "_id": "tenant_id",
      "name": "New Realty Corp",
      "email": "contact@newrealty.com",
      "subdomain": "new-realty",
      "createdAt": "2025-09-15T09:00:00.000Z",
      "subscription": { "plan": "basic" }
    }
  ]
}
```

### 3. Get Specific Tenant Details

```http
GET /api/tenants/admin/609c1f77bcf86cd799439011
```

### 4. Update Tenant Subscription

```http
PUT /api/tenants/admin/609c1f77bcf86cd799439011/subscription
Content-Type: application/json

{
  "plan": "premium",
  "status": "active",
  "expiresAt": "2026-09-15T00:00:00.000Z"
}
```

### 5. Activate/Deactivate Tenant

```http
PUT /api/tenants/admin/609c1f77bcf86cd799439011/status
Content-Type: application/json

{
  "isActive": false
}
```

**Response:**
```json
{
  "message": "Tenant deactivated successfully",
  "tenant": { /* updated tenant object */ }
}
```

### 6. Delete Tenant

```http
DELETE /api/tenants/admin/609c1f77bcf86cd799439011
```

---

## Tenant-Specific Routes

All routes below require tenant context (subdomain, header, or query parameter).

### 1. Get Current Tenant

```http
GET /api/tenants/current
X-Tenant-ID: abc-realty
```

**Response:**
```json
{
  "_id": "tenant_id",
  "name": "ABC Realty",
  "subdomain": "abc-realty",
  "email": "admin@abcrealty.com",
  "phone": "+1234567890",
  "address": { /* address object */ },
  "settings": { /* settings object */ },
  "subscription": { /* subscription object */ },
  "isActive": true,
  "createdAt": "2025-09-15T10:00:00.000Z",
  "updatedAt": "2025-09-15T10:00:00.000Z"
}
```

### 2. Update Tenant Settings

```http
PUT /api/tenants/settings
X-Tenant-ID: abc-realty
Content-Type: application/json

{
  "name": "ABC Premium Realty",
  "phone": "+1987654321",
  "address": {
    "street": "456 Business Ave",
    "city": "Downtown",
    "state": "CA",
    "zipCode": "54321"
  },
  "settings": {
    "branding": {
      "primaryColor": "#ff6b35",
      "secondaryColor": "#004225"
    },
    "features": {
      "allowVirtualTours": true,
      "enableMortgageCalculator": false,
      "showMapView": true
    }
  }
}
```

### 3. Get Subscription Details

```http
GET /api/tenants/subscription
X-Tenant-ID: abc-realty
```

**Response:**
```json
{
  "plan": "premium",
  "status": "active",
  "expiresAt": "2026-09-15T00:00:00.000Z",
  "daysUntilExpiry": 365,
  "isExpired": false
}
```

### 4. Update Branding Settings

```http
PUT /api/tenants/branding
X-Tenant-ID: abc-realty
Content-Type: application/json

{
  "logo": "https://example.com/logo.png",
  "primaryColor": "#ff6b35",
  "secondaryColor": "#004225"
}
```

**Response:**
```json
{
  "message": "Branding updated successfully",
  "branding": {
    "logo": "https://example.com/logo.png",
    "primaryColor": "#ff6b35",
    "secondaryColor": "#004225"
  }
}
```

### 5. Update Feature Settings

```http
PUT /api/tenants/features
X-Tenant-ID: abc-realty
Content-Type: application/json

{
  "allowVirtualTours": true,
  "enableMortgageCalculator": false,
  "showMapView": true
}
```

**Response:**
```json
{
  "message": "Features updated successfully",
  "features": {
    "allowVirtualTours": true,
    "enableMortgageCalculator": false,
    "showMapView": true
  }
}
```

---

## Validation Rules

### Tenant Creation
- `name`: 2-100 characters, required
- `subdomain`: 3-50 characters, lowercase, alphanumeric + hyphens only, required, unique
- `email`: Valid email format, required, unique
- `phone`: Valid mobile phone format (optional)
- `address.*`: Various length limits (optional)

### Settings Update
- `name`: 2-100 characters (optional)
- `phone`: Valid mobile phone format (optional)
- Color fields: Valid hex color format (#RGB or #RRGGBB)
- Feature flags: Boolean values

### Admin Operations
- `tenantId`: Valid MongoDB ObjectId
- `plan`: Must be one of: `basic`, `premium`, `enterprise`
- `status`: Must be one of: `active`, `inactive`, `suspended`
- `expiresAt`: Valid ISO 8601 date format

---

## Error Responses

### 400 Bad Request
```json
{
  "error": "Validation failed",
  "details": [
    {
      "field": "subdomain",
      "message": "Subdomain must be 3-50 characters, lowercase letters, numbers, and hyphens only"
    }
  ]
}
```

### 404 Not Found
```json
{
  "error": "Tenant not found",
  "message": "The specified tenant does not exist or is inactive"
}
```

### 403 Forbidden
```json
{
  "error": "Subscription expired",
  "message": "Tenant subscription has expired"
}
```

### 500 Internal Server Error
```json
{
  "error": "Internal server error",
  "message": "Failed to process request"
}
```

---

## Usage Examples

### Creating a New Tenant (SaaS Registration)

```javascript
const response = await fetch('/api/tenants', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json'
  },
  body: JSON.stringify({
    name: 'Premier Real Estate',
    subdomain: 'premier-realty',
    email: 'contact@premierrealty.com',
    phone: '+1555123456',
    address: {
      street: '789 Business Park Dr',
      city: 'Metropolitan',
      state: 'NY',
      zipCode: '10001',
      country: 'USA'
    }
  })
});

const tenant = await response.json();
console.log('New tenant created:', tenant.subdomain);
```

### Updating Tenant Branding (Client-side)

```javascript
const updateBranding = async (branding) => {
  const response = await fetch('/api/tenants/branding', {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      'X-Tenant-ID': 'premier-realty'
    },
    body: JSON.stringify(branding)
  });
  
  if (response.ok) {
    const result = await response.json();
    console.log('Branding updated:', result.branding);
  }
};
```

### Admin Dashboard - Get Tenant Statistics

```javascript
const getTenantStats = async () => {
  const response = await fetch('/api/tenants/admin/stats', {
    headers: {
      'Authorization': 'Bearer admin_token'
    }
  });
  
  const stats = await response.json();
  return stats;
};
```

This comprehensive tenant management system provides all the necessary endpoints for a robust multi-tenant SaaS property management platform with proper validation, error handling, and TypeScript support.
