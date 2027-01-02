import { Router } from 'express';
import {
  bookAppointment,
  cancelExistingAppointment,
  getAppointment,
  listAppointments,
  modifyAppointment,
} from '../controllers/appointment.controller.js';
import { authenticate } from '../middleware/authenticate.js';
import { authorize } from '../middleware/authorize.js';
import { validate } from '../middleware/validate.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import {
  appointmentIdParamsSchema,
  cancelAppointmentSchema,
  createAppointmentSchema,
  listAppointmentsQuerySchema,
  updateAppointmentSchema,
} from '../validators/appointment.validator.js';

export const appointmentRouter = Router();

appointmentRouter.use(authenticate);

appointmentRouter.get(
  '/',
  validate({ query: listAppointmentsQuerySchema }),
  asyncHandler(listAppointments),
);
appointmentRouter.post(
  '/',
  authorize('patient'),
  validate({ body: createAppointmentSchema }),
  asyncHandler(bookAppointment),
);
appointmentRouter.get(
  '/:appointmentId',
  validate({ params: appointmentIdParamsSchema }),
  asyncHandler(getAppointment),
);
appointmentRouter.patch(
  '/:appointmentId',
  validate({ params: appointmentIdParamsSchema, body: updateAppointmentSchema }),
  asyncHandler(modifyAppointment),
);
appointmentRouter.patch(
  '/:appointmentId/cancel',
  validate({ params: appointmentIdParamsSchema, body: cancelAppointmentSchema }),
  asyncHandler(cancelExistingAppointment),
);
