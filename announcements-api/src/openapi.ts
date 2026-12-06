import {
  extendZodWithOpenApi,
  OpenApiGeneratorV3,
  OpenAPIRegistry,
} from "@asteasolutions/zod-to-openapi";
import { z } from "zod";

extendZodWithOpenApi(z);

export const registry = new OpenAPIRegistry();

registry.registerComponent("securitySchemes", "bearerAuth", {
  type: "http",
  scheme: "bearer",
  bearerFormat: "JWT",
});

const UserSchema = z.object({
  id: z.number(),
  username: z.string(),
  email: z.string(),
  name: z.string()
});

const AnnouncementSchema = z.object({
  id: z.number(),
  title: z.string(),
  description: z.string(),
  price: z.number(),
  category: z.string(),
  userId: z.number(),
  createdAt: z.string(),
  updatedAt: z.string(),
  user: z.object({
    id: z.number(),
    username: z.string(),
    name: z.string()
  })
});

registry.registerPath({
  method: 'post',
  path: '/auth/register',
  tags: ['Auth'],
  summary: 'Register new user',
  request: {
    body: {
      content: {
        'application/json': {
          schema: z.object({
            username: z.string().min(3).max(30),
            email: z.string().email(),
            password: z.string().min(6),
            name: z.string().min(2)
          })
        }
      }
    }
  },
  responses: {
    201: {
      description: 'User registered',
      content: {
        'application/json': {
          schema: z.object({
            user: UserSchema,
            accessToken: z.string(),
            refreshToken: z.string()
          })
        }
      }
    },
    409: { description: 'User already exists' },
    422: { description: 'Validation error' }
  }
});

registry.registerPath({
  method: 'post',
  path: '/auth/login',
  tags: ['Auth'],
  summary: 'Login user',
  request: {
    body: {
      content: {
        'application/json': {
          schema: z.object({
            email: z.string().email(),
            password: z.string()
          })
        }
      }
    }
  },
  responses: {
    200: {
      description: 'Login successful',
      content: {
        'application/json': {
          schema: z.object({
            user: UserSchema,
            accessToken: z.string(),
            refreshToken: z.string()
          })
        }
      }
    },
    401: { description: 'Invalid credentials' }
  }
});

registry.registerPath({
  method: 'post',
  path: '/auth/refresh',
  tags: ['Auth'],
  summary: 'Refresh tokens',
  request: {
    body: {
      content: {
        'application/json': {
          schema: z.object({
            refreshToken: z.string()
          })
        }
      }
    }
  },
  responses: {
    200: {
      description: 'Tokens refreshed',
      content: {
        'application/json': {
          schema: z.object({
            accessToken: z.string(),
            refreshToken: z.string()
          })
        }
      }
    },
    401: { description: 'Invalid token' }
  }
});

registry.registerPath({
  method: 'post',
  path: '/auth/logout',
  tags: ['Auth'],
  summary: 'Logout user',
  security: [{ bearerAuth: [] }],
  responses: {
    204: { description: 'Logged out' },
    401: { description: 'Unauthorized' }
  }
});

registry.registerPath({
  method: 'get',
  path: '/auth/me',
  tags: ['Auth'],
  summary: 'Get current user',
  security: [{ bearerAuth: [] }],
  responses: {
    200: {
      description: 'Current user',
      content: {
        'application/json': {
          schema: UserSchema.extend({ createdAt: z.string() })
        }
      }
    },
    401: { description: 'Unauthorized' }
  }
});

registry.registerPath({
  method: 'get',
  path: '/announcements',
  tags: ['Announcements'],
  summary: 'List announcements',
  request: {
    query: z.object({
      search: z.string().optional(),
      sort: z.enum(['newest', 'oldest']).optional(),
      page: z.coerce.number().optional()
    })
  },
  responses: {
    200: {
      description: 'List of announcements',
      content: {
        'application/json': {
          schema: z.object({
            data: z.array(AnnouncementSchema),
            pagination: z.object({
              total: z.number(),
              page: z.number(),
              totalPages: z.number(),
              perPage: z.number()
            })
          })
        }
      }
    }
  }
});

registry.registerPath({
  method: 'get',
  path: '/announcements/{id}',
  tags: ['Announcements'],
  summary: 'Get announcement by ID',
  request: {
    params: z.object({ id: z.coerce.number() })
  },
  responses: {
    200: {
      description: 'Announcement details',
      content: { 'application/json': { schema: AnnouncementSchema } }
    },
    404: { description: 'Not found' }
  }
});

registry.registerPath({
  method: 'post',
  path: '/announcements',
  tags: ['Announcements'],
  summary: 'Create announcement',
  security: [{ bearerAuth: [] }],
  request: {
    body: {
      content: {
        'application/json': {
          schema: z.object({
            title: z.string().min(5).max(50),
            description: z.string().min(10),
            price: z.number().positive(),
            category: z.enum(['sale', 'service', 'job', 'other'])
          })
        }
      }
    }
  },
  responses: {
    201: {
      description: 'Created',
      content: { 'application/json': { schema: AnnouncementSchema } }
    },
    401: { description: 'Unauthorized' },
    422: { description: 'Validation error' }
  }
});

registry.registerPath({
  method: 'patch',
  path: '/announcements/{id}',
  tags: ['Announcements'],
  summary: 'Update announcement',
  security: [{ bearerAuth: [] }],
  request: {
    params: z.object({ id: z.coerce.number() }),
    body: {
      content: {
        'application/json': {
          schema: z.object({
            title: z.string().min(5).max(50).optional(),
            description: z.string().min(10).optional(),
            price: z.number().positive().optional(),
            category: z.enum(['sale', 'service', 'job', 'other']).optional()
          })
        }
      }
    }
  },
  responses: {
    200: {
      description: 'Updated',
      content: { 'application/json': { schema: AnnouncementSchema } }
    },
    401: { description: 'Unauthorized' },
    403: { description: 'Forbidden' },
    404: { description: 'Not found' }
  }
});

registry.registerPath({
  method: 'delete',
  path: '/announcements/{id}',
  tags: ['Announcements'],
  summary: 'Delete announcement',
  security: [{ bearerAuth: [] }],
  request: {
    params: z.object({ id: z.coerce.number() })
  },
  responses: {
    204: { description: 'Deleted' },
    401: { description: 'Unauthorized' },
    403: { description: 'Forbidden' },
    404: { description: 'Not found' }
  }
});

export function generateOpenApiDocument() {
  const generator = new OpenApiGeneratorV3(registry.definitions);

  return generator.generateDocument({
    openapi: "3.0.0",
    info: {
      title: "Announcements API",
      version: "1.0.0",
      description: "REST API for announcements board",
    },
    servers: [{ url: "http://localhost:3000" }],
  });
}
