import { Router } from 'express';
import { getAvailability, getDoctor, getDoctors } from '../controllers/doctor.controller.js';
import { validate } from '../middleware/validate.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import {
  doctorAvailabilityQuerySchema,
  doctorIdParamsSchema,
  listDoctorsQuerySchema,
} from '../validators/doctor.validator.js';

export const doctorRouter = Router();

doctorRouter.get('/', validate({ query: listDoctorsQuerySchema }), asyncHandler(getDoctors));
doctorRouter.get('/:doctorId', validate({ params: doctorIdParamsSchema }), asyncHandler(getDoctor));
doctorRouter.get(
  '/:doctorId/availability',
  validate({ params: doctorIdParamsSchema, query: doctorAvailabilityQuerySchema }),
  asyncHandler(getAvailability),
);
