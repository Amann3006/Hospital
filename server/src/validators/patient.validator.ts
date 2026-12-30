import { z } from 'zod';
import { objectIdSchema } from './common.validator.js';

export const patientIdParamsSchema = z.object({
  patientId: objectIdSchema('patientId'),
});

export const patientAppointmentsQuerySchema = z.object({
  status: z.enum(['scheduled', 'confirmed', 'completed', 'cancelled']).optional(),
});

export type PatientAppointmentsQuery = z.infer<typeof patientAppointmentsQuerySchema>;
