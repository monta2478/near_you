import { z } from 'zod';

const VEHICLE_TYPES = ['bike', 'car', 'cng', 'microbus', 'truck', 'other'];

export const updateMechanicProfileSchema = z.object({
  body: z.object({
    garage_name: z.string().trim().min(2, 'Garage name must be at least 2 characters').max(120, 'Garage name must not exceed 120 characters'),
    vehicle_types: z.array(z.enum(VEHICLE_TYPES)).min(1, 'Select at least one vehicle type'),
    experience_years: z.coerce.number().int().min(0, 'Experience years must be >= 0').max(60, 'Experience years must be <= 60'),
  }),
});

export const updateAvailabilitySchema = z.object({
  body: z.object({
    is_available: z.boolean({ required_error: 'is_available is required' }),
  }),
});

export const submitNidSchema = z.object({
  body: z.object({
    nid_number: z.string().trim().regex(/^(\d{10}|\d{13}|\d{17})$/, 'NID number must be 10, 13, or 17 digits'),
  }),
});
