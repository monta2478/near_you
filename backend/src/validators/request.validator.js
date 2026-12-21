import { z } from 'zod';

const VEHICLE_TYPES = ['bike', 'car', 'cng', 'microbus', 'truck', 'other'];
const PROBLEM_TYPES = ['engine', 'battery', 'tyre', 'fuel', 'brake', 'electrical', 'towing', 'other'];

export const createRequestSchema = z.object({
  body: z.object({
    vehicle_type: z.enum(VEHICLE_TYPES, { required_error: 'vehicle_type is required' }),
    problem_type: z.enum(PROBLEM_TYPES, { required_error: 'problem_type is required' }),
    description: z.string().trim().max(500, 'Description must not exceed 500 characters').optional(),
    offered_charge: z.coerce
      .number({ required_error: 'offered_charge is required' })
      .positive('Offered charge must be greater than 0')
      .max(1000000, 'Offered charge cannot exceed 1,000,000'),
    latitude: z.coerce.number().min(-90).max(90).optional(),
    longitude: z.coerce.number().min(-180).max(180).optional(),
    area_id: z.coerce.number().int().positive().optional(),
    preferred_mechanic_id: z.string().uuid('Invalid preferred mechanic ID').optional(),
  }),
});

export const cancelCustomerRequestSchema = z.object({
  params: z.object({
    id: z.string().uuid('Invalid request ID'),
  }),
  body: z.object({
    cancel_reason: z.string().trim().max(255).optional(),
  }).optional(),
});

export const listRequestsQuerySchema = z.object({
  query: z.object({
    page: z.coerce.number().int().positive().default(1),
    limit: z.coerce.number().int().positive().max(50).default(10),
  }),
});

export const dispatchParamSchema = z.object({
  params: z.object({
    id: z.string().uuid('Invalid dispatch ID'),
  }),
});

export const requestParamSchema = z.object({
  params: z.object({
    id: z.string().uuid('Invalid request ID'),
  }),
});

export const cancelMechanicRequestSchema = z.object({
  params: z.object({
    id: z.string().uuid('Invalid request ID'),
  }),
  body: z.object({
    reason: z.string().trim().min(1, 'Reason for cancellation is required').max(255),
  }),
});
