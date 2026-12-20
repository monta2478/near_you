import { z } from 'zod';

const passwordSchema = z
  .string()
  .min(8, 'Password must be at least 8 characters long')
  .max(72, 'Password cannot exceed 72 characters')
  .regex(/[A-Za-z]/, 'Password must contain at least one letter')
  .regex(/\d/, 'Password must contain at least one number');

export const registerSchema = z
  .object({
    role: z.enum(['customer', 'mechanic'], {
      errorMap: () => ({ message: "Role must be either 'customer' or 'mechanic'" }),
    }),
    full_name: z.string().trim().min(2, 'Name must be at least 2 characters').max(100),
    phone: z.string().min(1, 'Phone number is required'),
    password: passwordSchema,
    area_id: z.coerce.number().int().positive('Valid area ID is required'),
    address_line: z.string().max(255).optional(),
    latitude: z.coerce.number().min(-90).max(90).optional(),
    longitude: z.coerce.number().min(-180).max(180).optional(),

    // Mechanic-specific fields
    garage_name: z.string().trim().max(120).optional(),
    vehicle_types: z
      .array(z.enum(['bike', 'car', 'cng', 'microbus', 'truck', 'other']))
      .optional(),
    experience_years: z.coerce.number().int().min(0).max(60).optional(),
  })
  .superRefine((data, ctx) => {
    if (data.role === 'mechanic') {
      if (!data.garage_name || data.garage_name.length < 2) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Garage name is required for mechanics (minimum 2 characters)',
          path: ['garage_name'],
        });
      }
      if (!data.vehicle_types || data.vehicle_types.length === 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Mechanics must support at least one vehicle type',
          path: ['vehicle_types'],
        });
      }
    }
  });

export const loginSchema = z.object({
  phone: z.string().min(1, 'Phone number is required'),
  password: z.string().min(1, 'Password is required'),
  role: z.enum(['customer', 'mechanic']).optional(),
});

export const adminLoginSchema = z
  .object({
    email: z.string().trim().email('Valid email address is required'),
    password: z.string().min(1, 'Password is required'),
  })
  .strict();

export const forgotPasswordSchema = z.object({
  phone: z.string().min(1, 'Phone number is required'),
});

export const verifyOtpSchema = z.object({
  phone: z.string().min(1, 'Phone number is required'),
  otp: z.string().regex(/^\d{6}$/, 'OTP must be a 6-digit number'),
});

export const resetPasswordSchema = z.object({
  resetToken: z.string().min(1, 'Reset token is required'),
  newPassword: passwordSchema,
});

export const updateMeSchema = z
  .object({
    full_name: z.string().trim().min(2).max(100).optional(),
    address_line: z.string().max(255).optional(),
    area_id: z.coerce.number().int().positive().optional(),
    latitude: z.coerce.number().min(-90).max(90).optional(),
    longitude: z.coerce.number().min(-180).max(180).optional(),
  })
  .strict(); // Whitelist: reject any unexpected fields such as role or phone

export const updatePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Current password is required'),
  newPassword: passwordSchema,
});

export default {
  registerSchema,
  loginSchema,
  adminLoginSchema,
  forgotPasswordSchema,
  verifyOtpSchema,
  resetPasswordSchema,
  updateMeSchema,
  updatePasswordSchema,
};
