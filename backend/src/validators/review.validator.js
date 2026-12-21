import { z } from 'zod';

export const createReviewBodySchema = z.object({
  request_id: z.string().uuid('Invalid service request ID'),
  rating: z.coerce
    .number({ required_error: 'Rating is required' })
    .int('Rating must be a whole number')
    .min(1, 'Rating must be between 1 and 5')
    .max(5, 'Rating must be between 1 and 5'),
  comment: z
    .string()
    .trim()
    .max(500, 'Comment must not exceed 500 characters')
    .optional()
    .nullable(),
});

export const mechanicIdParamSchema = z.object({
  mechanicId: z.string().uuid('Invalid mechanic ID'),
});

export const nearbyMechanicsQuerySchema = z.object({
  latitude: z.coerce.number().min(-90).max(90),
  longitude: z.coerce.number().min(-180).max(180),
  vehicle_type: z
    .enum(['bike', 'car', 'cng', 'microbus', 'truck', 'other'])
    .optional(),
  radius_km: z.coerce.number().positive().max(50).optional(),
});
