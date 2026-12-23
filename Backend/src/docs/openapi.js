import swaggerUi from 'swagger-ui-express';
import { z } from 'zod';
import {
  changePasswordSchema,
  createSuperAdminSchema,
  loginSchema,
  logoutSchema,
  updateAdminStatusSchema,
} from '../modules/auth/auth.schema.js';
import {
  adminCarsQuerySchema,
  createCarSchema,
  featuredCarsQuerySchema,
  publicCarsQuerySchema,
  searchCarsQuerySchema,
  similarCarsQuerySchema,
  updateCarDiscountSchema,
  updateCarSchema,
  updateCarStatusSchema,
} from '../modules/cars/cars.schema.js';
import { brandsQuerySchema } from '../modules/catalog/catalog.schema.js';
import { adminInquiriesQuerySchema, createWhatsappInquirySchema } from '../modules/inquiries/inquiries.schema.js';
import { recommendationsQuerySchema } from '../modules/recommendations/recommendation.schema.js';
import {
  adminShowroomQueriesQuerySchema,
  createShowroomQuerySchema,
  updateShowroomQueryStatusSchema,
} from '../modules/showroomQueries/showroomQueries.schema.js';

function toSchema(zodSchema) {
  return z.toJSONSchema(zodSchema, {
    target: 'openapi-3.0',
    unrepresentable: 'any',
  });
}

function queryParametersFromZod(zodSchema) {
  const json = toSchema(zodSchema);
  const requiredSet = new Set(json.required || []);
  return Object.entries(json.properties || {}).map(([name, schema]) => ({
    name,
    in: 'query',
    required: requiredSet.has(name),
    schema,
  }));
}

export function buildOpenApiSpec() {
  return {
    openapi: '3.0.3',
    info: {
      title: 'Autoza Used Car Reselling Platform API',
      version: '1.0.0',
      description:
        'Production REST API for Autoza (Express.js, TiDB Cloud, Redis Cache-Aside, Cloudinary, Hybrid WhatsApp).',
    },
    servers: [{ url: '/api/v1', description: 'API v1 Base' }],
    tags: [
      { name: 'Public Catalog' },
      { name: 'Public Cars' },
      { name: 'Recommendations' },
      { name: 'Inquiries' },
      { name: 'Admin Auth' },
      { name: 'Admin Dashboard' },
      { name: 'Admin Cars' },
      { name: 'Admin Media' },
      { name: 'Admin Inquiries' },
    ],
    components: {
      securitySchemes: {
        BearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
        },
      },
      schemas: {
        ErrorResponse: {
          type: 'object',
          properties: {
            success: { type: 'boolean', example: false },
            error: {
              type: 'object',
              properties: {
                code: { type: 'string' },
                message: { type: 'string' },
                details: { type: 'array', items: { type: 'object' } },
              },
            },
            requestId: { type: 'string' },
          },
        },
        LoginRequest: toSchema(loginSchema),
        LogoutRequest: toSchema(logoutSchema),
        ChangePasswordRequest: toSchema(changePasswordSchema),
        CreateSuperAdminRequest: toSchema(createSuperAdminSchema),
        UpdateAdminStatusRequest: toSchema(updateAdminStatusSchema),
        CreateCarRequest: toSchema(createCarSchema),
        UpdateCarRequest: toSchema(updateCarSchema),
        UpdateCarStatusRequest: toSchema(updateCarStatusSchema),
        UpdateCarDiscountRequest: toSchema(updateCarDiscountSchema),
        CreateWhatsappInquiryRequest: toSchema(createWhatsappInquirySchema),
        CreateShowroomQueryRequest: toSchema(createShowroomQuerySchema),
        UpdateShowroomQueryStatusRequest: toSchema(updateShowroomQueryStatusSchema),
      },
    },
    paths: {
      '/categories': {
        get: {
          tags: ['Public Catalog'],
          summary: 'List active vehicle categories',
          responses: { 200: { description: 'Active categories' } },
        },
      },
      '/brands': {
        get: {
          tags: ['Public Catalog'],
          summary: 'List active vehicle brands',
          parameters: queryParametersFromZod(brandsQuerySchema),
          responses: { 200: { description: 'Active brands' } },
        },
      },
      '/filters/metadata': {
        get: {
          tags: ['Public Catalog'],
          summary: 'Fetch categories, brands, fuel types, and transmission types in one cached call',
          responses: { 200: { description: 'Filter metadata' } },
        },
      },
      '/cars': {
        get: {
          tags: ['Public Cars'],
          summary: 'Browse, filter, sort, and paginate available cars',
          parameters: queryParametersFromZod(publicCarsQuerySchema),
          responses: { 200: { description: 'Paginated available cars' }, 400: { description: 'Validation error' } },
        },
      },
      '/cars/featured': {
        get: {
          tags: ['Public Cars'],
          summary: 'Get featured available cars',
          parameters: queryParametersFromZod(featuredCarsQuerySchema),
          responses: { 200: { description: 'Featured cars' } },
        },
      },
      '/cars/search': {
        get: {
          tags: ['Public Cars'],
          summary: 'Search available cars by name, model, variant, or brand',
          parameters: queryParametersFromZod(searchCarsQuerySchema),
          responses: { 200: { description: 'Search results' }, 400: { description: 'Missing/invalid query' } },
        },
      },
      '/cars/{carIdOrSlug}': {
        get: {
          tags: ['Public Cars'],
          summary: 'Get car detail & gallery (includes SOLD banner view; 404 for DRAFT/ARCHIVED)',
          parameters: [{ name: 'carIdOrSlug', in: 'path', required: true, schema: { type: 'string' } }],
          responses: { 200: { description: 'Car detail' }, 404: { description: 'Not found' } },
        },
      },
      '/cars/{carId}/similar': {
        get: {
          tags: ['Public Cars'],
          summary: 'Get similar available cars in the same category and +/-25% price band',
          parameters: [
            { name: 'carId', in: 'path', required: true, schema: { type: 'integer' } },
            ...queryParametersFromZod(similarCarsQuerySchema),
          ],
          responses: { 200: { description: 'Similar cars' }, 404: { description: 'Parent car not found' } },
        },
      },
      '/recommendations': {
        get: {
          tags: ['Recommendations'],
          summary: 'Rule-based weighted vehicle recommendations (40/25/20/15 weights + fallback)',
          parameters: queryParametersFromZod(recommendationsQuerySchema),
          responses: { 200: { description: 'Ranked recommendations' }, 400: { description: 'Validation error' } },
        },
      },
      '/inquiries/whatsapp': {
        post: {
          tags: ['Inquiries'],
          summary: 'Log WhatsApp inquiry and return prefilled wa.me link',
          requestBody: {
            required: true,
            content: { 'application/json': { schema: { $ref: '#/components/schemas/CreateWhatsappInquiryRequest' } } },
          },
          responses: {
            201: { description: 'Inquiry logged & WhatsApp URL returned' },
            404: { description: 'Car not found' },
            409: { description: 'Car already sold' },
          },
        },
      },
      '/showroom-queries': {
        post: {
          tags: ['Inquiries'],
          summary: 'Submit a Pandara showroom enquiry (test drive, re-finance, Car Spa, or general)',
          requestBody: {
            required: true,
            content: { 'application/json': { schema: { $ref: '#/components/schemas/CreateShowroomQueryRequest' } } },
          },
          responses: {
            201: { description: 'Showroom query persisted' },
            404: { description: 'Selected car not found' },
            409: { description: 'Selected car already sold' },
          },
        },
      },
      '/admin/auth/login': {
        post: {
          tags: ['Admin Auth'],
          summary: 'Super Admin login (issues JWT access token + HttpOnly refresh cookie)',
          requestBody: {
            required: true,
            content: { 'application/json': { schema: { $ref: '#/components/schemas/LoginRequest' } } },
          },
          responses: { 200: { description: 'Authenticated' }, 401: { description: 'Invalid credentials' }, 423: { description: 'Locked' } },
        },
      },
      '/admin/auth/refresh': {
        post: {
          tags: ['Admin Auth'],
          summary: 'Rotate refresh token cookie and issue new JWT access token',
          responses: { 200: { description: 'Tokens rotated' }, 401: { description: 'Invalid/reused token' }, 403: { description: 'CSRF check failed' } },
        },
      },
      '/admin/auth/logout': {
        post: {
          tags: ['Admin Auth'],
          summary: 'Revoke refresh session and clear cookie',
          requestBody: { content: { 'application/json': { schema: { $ref: '#/components/schemas/LogoutRequest' } } } },
          responses: { 200: { description: 'Logged out' } },
        },
      },
      '/admin/auth/change-password': {
        post: {
          tags: ['Admin Auth'],
          security: [{ BearerAuth: [] }],
          summary: 'Change Super Admin password and revoke all active sessions',
          requestBody: {
            required: true,
            content: { 'application/json': { schema: { $ref: '#/components/schemas/ChangePasswordRequest' } } },
          },
          responses: { 200: { description: 'Password changed' }, 401: { description: 'Unauthorized' } },
        },
      },
      '/admin/auth/me': {
        get: {
          tags: ['Admin Auth'],
          security: [{ BearerAuth: [] }],
          summary: 'Return current authenticated Super Admin profile',
          responses: { 200: { description: 'Admin profile' }, 401: { description: 'Unauthorized' } },
        },
      },
      '/admin/dashboard': {
        get: {
          tags: ['Admin Dashboard'],
          security: [{ BearerAuth: [] }],
          summary: 'Inventory KPIs, recent additions/updates, and inquiry statistics',
          responses: { 200: { description: 'Dashboard KPIs' }, 401: { description: 'Unauthorized' } },
        },
      },
      '/admin/cars': {
        get: {
          tags: ['Admin Cars'],
          security: [{ BearerAuth: [] }],
          summary: 'List all cars for Super Admin management',
          parameters: queryParametersFromZod(adminCarsQuerySchema),
          responses: { 200: { description: 'Paginated admin car list' } },
        },
        post: {
          tags: ['Admin Cars'],
          security: [{ BearerAuth: [] }],
          summary: 'Create a new car listing in DRAFT status',
          requestBody: {
            required: true,
            content: { 'application/json': { schema: { $ref: '#/components/schemas/CreateCarRequest' } } },
          },
          responses: { 201: { description: 'Car created' }, 400: { description: 'Validation error' } },
        },
      },
      '/admin/cars/{carId}': {
        get: {
          tags: ['Admin Cars'],
          security: [{ BearerAuth: [] }],
          summary: 'Get full admin car record',
          parameters: [{ name: 'carId', in: 'path', required: true, schema: { type: 'integer' } }],
          responses: { 200: { description: 'Admin car record' }, 404: { description: 'Not found' } },
        },
        put: {
          tags: ['Admin Cars'],
          security: [{ BearerAuth: [] }],
          summary: 'Update car specifications and pricing',
          parameters: [{ name: 'carId', in: 'path', required: true, schema: { type: 'integer' } }],
          requestBody: {
            required: true,
            content: { 'application/json': { schema: { $ref: '#/components/schemas/UpdateCarRequest' } } },
          },
          responses: { 200: { description: 'Car updated' }, 404: { description: 'Not found' } },
        },
        delete: {
          tags: ['Admin Cars'],
          security: [{ BearerAuth: [] }],
          summary: 'Soft-delete / archive a car listing',
          parameters: [{ name: 'carId', in: 'path', required: true, schema: { type: 'integer' } }],
          responses: { 200: { description: 'Car archived' }, 404: { description: 'Not found' } },
        },
      },
      '/admin/cars/{carId}/status': {
        patch: {
          tags: ['Admin Cars'],
          security: [{ BearerAuth: [] }],
          summary: 'Transition publication_status, availability_status, or is_featured',
          parameters: [{ name: 'carId', in: 'path', required: true, schema: { type: 'integer' } }],
          requestBody: {
            required: true,
            content: { 'application/json': { schema: { $ref: '#/components/schemas/UpdateCarStatusRequest' } } },
          },
          responses: { 200: { description: 'Status updated' }, 409: { description: 'Business invariant violation' } },
        },
      },
      '/admin/cars/{carId}/discount': {
        patch: {
          tags: ['Admin Cars'],
          security: [{ BearerAuth: [] }],
          summary: 'Apply or update a flat or percentage discount on a car',
          parameters: [{ name: 'carId', in: 'path', required: true, schema: { type: 'integer' } }],
          requestBody: {
            required: true,
            content: { 'application/json': { schema: { $ref: '#/components/schemas/UpdateCarDiscountRequest' } } },
          },
          responses: { 200: { description: 'Discount applied' }, 400: { description: 'Invalid discount' }, 404: { description: 'Not found' } },
        },
        delete: {
          tags: ['Admin Cars'],
          security: [{ BearerAuth: [] }],
          summary: 'Remove active discount and restore base price',
          parameters: [{ name: 'carId', in: 'path', required: true, schema: { type: 'integer' } }],
          responses: { 200: { description: 'Discount cleared' }, 404: { description: 'Not found' } },
        },
      },
      '/admin/cars/{carId}/images': {
        post: {
          tags: ['Admin Media'],
          security: [{ BearerAuth: [] }],
          summary: 'Upload up to 10 validated images to Cloudinary via Base64 Data URI',
          parameters: [{ name: 'carId', in: 'path', required: true, schema: { type: 'integer' } }],
          responses: { 201: { description: 'Images uploaded' }, 413: { description: 'Too large' }, 415: { description: 'Invalid image bytes' } },
        },
      },
      '/admin/cars/{carId}/images/{imageId}/primary': {
        patch: {
          tags: ['Admin Media'],
          security: [{ BearerAuth: [] }],
          summary: 'Set a car image as primary atomically',
          parameters: [
            { name: 'carId', in: 'path', required: true, schema: { type: 'integer' } },
            { name: 'imageId', in: 'path', required: true, schema: { type: 'integer' } },
          ],
          responses: { 200: { description: 'Primary image updated' }, 404: { description: 'Not found' } },
        },
      },
      '/admin/images/{imageId}': {
        delete: {
          tags: ['Admin Media'],
          security: [{ BearerAuth: [] }],
          summary: 'Delete an image from DB + Cloudinary and auto-promote next primary',
          parameters: [{ name: 'imageId', in: 'path', required: true, schema: { type: 'integer' } }],
          responses: { 200: { description: 'Image deleted' }, 404: { description: 'Not found' } },
        },
      },
      '/admin/inquiries': {
        get: {
          tags: ['Admin Inquiries'],
          security: [{ BearerAuth: [] }],
          summary: 'List customer WhatsApp inquiries',
          parameters: queryParametersFromZod(adminInquiriesQuerySchema),
          responses: { 200: { description: 'Paginated inquiries' } },
        },
      },
      '/admin/showroom-queries': {
        get: {
          tags: ['Admin Inquiries'],
          security: [{ BearerAuth: [] }],
          summary: 'List homepage showroom queries',
          parameters: queryParametersFromZod(adminShowroomQueriesQuerySchema),
          responses: { 200: { description: 'Paginated showroom queries' } },
        },
      },
      '/admin/showroom-queries/{queryId}/status': {
        patch: {
          tags: ['Admin Inquiries'],
          security: [{ BearerAuth: [] }],
          summary: 'Update status on a showroom query',
          parameters: [{ name: 'queryId', in: 'path', required: true, schema: { type: 'integer' } }],
          requestBody: {
            required: true,
            content: { 'application/json': { schema: { $ref: '#/components/schemas/UpdateShowroomQueryStatusRequest' } } },
          },
          responses: { 200: { description: 'Updated showroom query' }, 404: { description: 'Not found' } },
        },
      },
      '/admin/admins': {
        get: {
          tags: ['Admin Auth'],
          security: [{ BearerAuth: [] }],
          summary: 'List Super Admin accounts',
          responses: { 200: { description: 'List of Super Admins' } },
        },
        post: {
          tags: ['Admin Auth'],
          security: [{ BearerAuth: [] }],
          summary: 'Create a new Super Admin account',
          requestBody: {
            required: true,
            content: { 'application/json': { schema: { $ref: '#/components/schemas/CreateSuperAdminRequest' } } },
          },
          responses: { 201: { description: 'Super Admin created' }, 409: { description: 'Email already exists' } },
        },
      },
      '/admin/admins/{adminId}/status': {
        patch: {
          tags: ['Admin Auth'],
          security: [{ BearerAuth: [] }],
          summary: 'Activate or deactivate a Super Admin account',
          parameters: [{ name: 'adminId', in: 'path', required: true, schema: { type: 'integer' } }],
          requestBody: {
            required: true,
            content: { 'application/json': { schema: { $ref: '#/components/schemas/UpdateAdminStatusRequest' } } },
          },
          responses: { 200: { description: 'Status updated' }, 409: { description: 'Self-deactivation blocked' } },
        },
      },
    },
  };
}

export function mountOpenApiDocs(app) {
  const spec = buildOpenApiSpec();

  app.get('/api/v1/openapi.json', (_req, res) => {
    res.json(spec);
  });

  // Apply scoped CSP on Swagger UI so UI renders without stripping framing/base-uri protections
  app.use(
    '/api/v1/docs',
    (_req, res, next) => {
      res.setHeader(
        'Content-Security-Policy',
        "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; object-src 'none'; frame-ancestors 'none'; base-uri 'self'"
      );
      next();
    },
    swaggerUi.serve,
    swaggerUi.setup(spec, {
      customSiteTitle: 'Autoza API Docs',
    })
  );
}
