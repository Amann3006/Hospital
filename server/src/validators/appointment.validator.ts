import { z } from 'zod';
import {
  calendarDateSchema,
  futureDateSchema,
  objectIdSchema,
  phoneSchema,
  timeSlotSchema,
} from './common.validator.js';

export const appointmentIdParamsSchema = z.object({
  appointmentId: objectIdSchema('appointmentId'),
});

export const listAppointmentsQuerySchema = z.object({
  status: z.enum(['scheduled', 'confirmed', 'completed', 'cancelled']).optional(),
  date: calendarDateSchema.optional(),
});

export const createAppointmentSchema = z
  .object({
    doctorId: objectIdSchema('doctorId'),
    appointmentDate: futureDateSchema,
    timeSlot: timeSlotSchema,
    reason: z
      .string()
      .trim()
      .min(3, 'Reason must be at least 3 characters long')
      .max(300, 'Reason must be at most 300 characters long'),
    notes: z.string().trim().max(500, 'Notes must be at most 500 characters long').optional(),
    patientPhone: phoneSchema.optional(),
  })
  .strict();

export const updateAppointmentSchema = z
  .object({
    appointmentDate: futureDateSchema.optional(),
    timeSlot: timeSlotSchema.optional(),
    reason: z
      .string()
      .trim()
      .min(3, 'Reason must be at least 3 characters long')
      .max(300, 'Reason must be at most 300 characters long')
      .optional(),
    notes: z.string().trim().max(500, 'Notes must be at most 500 characters long').optional(),
    status: z.enum(['scheduled', 'confirmed', 'completed', 'cancelled']).optional(),
  })
  .strict()
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided to update the appointment',
  });

export const cancelAppointmentSchema = z
  .object({
    notes: z
      .string()
      .trim()
      .max(500, 'Cancellation note must be at most 500 characters long')
      .optional(),
  })
  .strict()
  .optional();

export type ListAppointmentsQuery = z.infer<typeof listAppointmentsQuerySchema>;
export type CreateAppointmentInput = z.infer<typeof createAppointmentSchema>;
export type UpdateAppointmentInput = z.infer<typeof updateAppointmentSchema>;
