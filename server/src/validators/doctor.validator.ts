import { z } from 'zod';
import { calendarDateSchema, objectIdSchema } from './common.validator.js';

export const doctorIdParamsSchema = z.object({
  doctorId: objectIdSchema('doctorId'),
});

export const listDoctorsQuerySchema = z.object({
  search: z.string().trim().max(100).optional(),
  department: z.string().trim().max(100).optional(),
  specialization: z.string().trim().max(100).optional(),
  availableDate: calendarDateSchema.optional(),
  onlyAvailable: z
    .enum(['true', 'false'])
    .transform((v) => v === 'true')
    .optional(),
});

export const doctorAvailabilityQuerySchema = z.object({
  date: calendarDateSchema,
});

export type ListDoctorsQuery = z.infer<typeof listDoctorsQuerySchema>;
