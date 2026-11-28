import { z } from 'zod';

export const locationIdParamSchema = z.object({
  id: z.coerce.number().int().positive('ID must be a positive integer'),
});

export default {
  locationIdParamSchema,
};
