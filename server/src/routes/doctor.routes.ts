import { Router } from 'express';
import {
  addDoctor,
  editDoctor,
  editMyAvailability,
  getAvailability,
  getDoctor,
  getDoctors,
} from '../controllers/doctor.controller.js';
import { authenticate } from '../middleware/authenticate.js';
import { authorize } from '../middleware/authorize.js';
import { validate } from '../middleware/validate.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import {
  createDoctorSchema,
  doctorAvailabilityQuerySchema,
  doctorIdParamsSchema,
  listDoctorsQuerySchema,
  updateAvailabilitySchema,
  updateDoctorSchema,
} from '../validators/doctor.validator.js';

export const doctorRouter = Router();

doctorRouter.get('/', validate({ query: listDoctorsQuerySchema }), asyncHandler(getDoctors));
doctorRouter.patch(
  '/me/availability',
  authenticate,
  authorize('doctor'),
  validate({ body: updateAvailabilitySchema }),
  asyncHandler(editMyAvailability),
);
doctorRouter.post(
  '/',
  authenticate,
  authorize('admin'),
  validate({ body: createDoctorSchema }),
  asyncHandler(addDoctor),
);
doctorRouter.get('/:doctorId', validate({ params: doctorIdParamsSchema }), asyncHandler(getDoctor));
doctorRouter.patch(
  '/:doctorId',
  authenticate,
  authorize('admin'),
  validate({ params: doctorIdParamsSchema, body: updateDoctorSchema }),
  asyncHandler(editDoctor),
);
doctorRouter.get(
  '/:doctorId/availability',
  validate({ params: doctorIdParamsSchema, query: doctorAvailabilityQuerySchema }),
  asyncHandler(getAvailability),
);
