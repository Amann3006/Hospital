import { Router } from 'express';
import { getAppointmentsForPatient, getMyProfile } from '../controllers/patient.controller.js';
import { authenticate } from '../middleware/authenticate.js';
import { validate } from '../middleware/validate.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import {
  patientAppointmentsQuerySchema,
  patientIdParamsSchema,
} from '../validators/patient.validator.js';

export const patientRouter = Router();

patientRouter.use(authenticate);

patientRouter.get('/me', asyncHandler(getMyProfile));
patientRouter.get(
  '/:patientId/appointments',
  validate({ params: patientIdParamsSchema, query: patientAppointmentsQuerySchema }),
  asyncHandler(getAppointmentsForPatient),
);
