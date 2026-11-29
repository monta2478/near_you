import { z } from 'zod';

export const reviewNidSchema = z.object({
  params: z.object({
    id: z.string().uuid('Invalid verification ID'),
  }),
  body: z
    .object({
      decision: z.enum(['approved', 'rejected'], { required_error: 'decision must be approved or rejected' }),
      reject_reason: z.string().trim().optional(),
    })
    .superRefine((data, ctx) => {
      if (data.decision === 'rejected' && (!data.reject_reason || data.reject_reason.length === 0)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['reject_reason'],
          message: 'reject_reason is required when decision is rejected',
        });
      }
    }),
});

export const listNidQuerySchema = z.object({
  query: z.object({
    status: z.enum(['pending', 'approved', 'rejected']).optional(),
    page: z.coerce.number().int().positive().default(1),
    limit: z.coerce.number().int().positive().max(100).default(20),
  }),
});

export const nidParamSchema = z.object({
  params: z.object({
    id: z.string().uuid('Invalid verification ID'),
  }),
});

export const nidImageParamSchema = z.object({
  params: z.object({
    id: z.string().uuid('Invalid verification ID'),
    side: z.enum(['front', 'back']),
  }),
});
