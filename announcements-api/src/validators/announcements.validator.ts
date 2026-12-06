import { z } from 'zod';

const categoryEnum = z.enum(['sale', 'service', 'job', 'other']);

export const createAnnouncementSchema = z.object({
  title: z.string().min(5).max(50),
  description: z.string().min(10),
  price: z.number().positive(),
  category: categoryEnum
});

export const updateAnnouncementSchema = z.object({
  title: z.string().min(5).max(50).optional(),
  description: z.string().min(10).optional(),
  price: z.number().positive().optional(),
  category: categoryEnum.optional()
}).refine(data => Object.keys(data).length > 0, {
  message: 'At least one field is required'
});

export const listQuerySchema = z.object({
  search: z.string().optional(),
  sort: z.enum(['newest', 'oldest']).default('newest'),
  page: z.coerce.number().int().positive().default(1)
});

export const idParamSchema = z.object({
  id: z.coerce.number().int().positive()
});

export type CreateAnnouncementInput = z.infer<typeof createAnnouncementSchema>;
export type UpdateAnnouncementInput = z.infer<typeof updateAnnouncementSchema>;
export type ListQueryInput = z.infer<typeof listQuerySchema>;
