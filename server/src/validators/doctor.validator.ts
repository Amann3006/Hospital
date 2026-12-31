import { z } from 'zod';
import { WEEKDAYS } from '../models/doctor.model.js';
import {
  calendarDateSchema,
  emailSchema,
  objectIdSchema,
  timeSlotSchema,
} from './common.validator.js';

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

export const updateAvailabilitySchema = z
  .object({
    availableDays: z.array(z.enum(WEEKDAYS)).min(1, 'Select at least one available day').optional(),
    availableSlots: z.array(timeSlotSchema).min(1, 'Provide at least one time slot').optional(),
    isAvailable: z.boolean().optional(),
  })
  .strict()
  .refine((d) => Object.keys(d).length > 0, { message: 'Provide at least one field to update' });

export const createDoctorSchema = z
  .object({
    name: z.string().trim().min(2).max(120),
    email: emailSchema,
    specialization: z.string().trim().min(2).max(100),
    department: z.string().trim().min(2).max(100),
    qualifications: z.array(z.string().trim().min(1)).default([]),
    experienceYears: z.coerce.number().min(0).max(70),
    consultationFee: z.coerce.number().min(0).max(100000),
    bio: z.string().trim().max(1000).optional(),
    availableDays: z.array(z.enum(WEEKDAYS)).min(1).optional(),
    availableSlots: z.array(timeSlotSchema).min(1).optional(),
    isAvailable: z.boolean().optional(),
  })
  .strict();

export const updateDoctorSchema = z
  .object({
    specialization: z.string().trim().min(2).max(100).optional(),
    department: z.string().trim().min(2).max(100).optional(),
    consultationFee: z.coerce.number().min(0).max(100000).optional(),
    isAvailable: z.boolean().optional(),
    availableDays: z.array(z.enum(WEEKDAYS)).min(1).optional(),
    availableSlots: z.array(timeSlotSchema).min(1).optional(),
  })
  .strict()
  .refine((d) => Object.keys(d).length > 0, { message: 'Provide at least one field to update' });

export type ListDoctorsQuery = z.infer<typeof listDoctorsQuerySchema>;
export type CreateDoctorInput = z.infer<typeof createDoctorSchema>;
export type UpdateDoctorInput = z.infer<typeof updateDoctorSchema>;
export type UpdateAvailabilityInput = z.infer<typeof updateAvailabilitySchema>;
