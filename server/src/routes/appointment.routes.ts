import { Router } from 'express';
import {
  bookAppointment,
  cancelExistingAppointment,
  getAppointment,
  modifyAppointment,
} from '../controllers/appointment.controller.js';
import { authenticate } from '../middleware/authenticate.js';
import { validate } from '../middleware/validate.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import {
  appointmentIdParamsSchema,
  cancelAppointmentSchema,
  createAppointmentSchema,
  updateAppointmentSchema,
} from '../validators/appointment.validator.js';

export const appointmentRouter = Router();

appointmentRouter.use(authenticate);

appointmentRouter.post(
  '/',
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
