import type { Request, Response } from 'express';
import {
  createDoctor,
  getDoctorAvailability,
  getDoctorById,
  listDoctors,
  updateDoctorAvailabilityByUser,
  updateDoctorById,
} from '../services/doctor.service.js';
import { UnauthorizedError } from '../utils/AppError.js';
import { sendSuccess } from '../utils/response.js';
import type {
  CreateDoctorInput,
  ListDoctorsQuery,
  UpdateAvailabilityInput,
  UpdateDoctorInput,
} from '../validators/doctor.validator.js';

export async function getDoctors(req: Request, res: Response): Promise<void> {
  const doctors = await listDoctors(req.query as ListDoctorsQuery);
  sendSuccess(res, 200, { doctors }, undefined, { count: doctors.length });
}

export async function getDoctor(req: Request, res: Response): Promise<void> {
  const doctor = await getDoctorById(req.params.doctorId);
  sendSuccess(res, 200, { doctor });
}

export async function getAvailability(req: Request, res: Response): Promise<void> {
  const date = String(req.query.date);
  const availability = await getDoctorAvailability(req.params.doctorId, date);
  sendSuccess(res, 200, availability);
}

export async function addDoctor(req: Request, res: Response): Promise<void> {
  const doctor = await createDoctor(req.body as CreateDoctorInput);
  sendSuccess(res, 201, { doctor }, 'Doctor profile created');
}

export async function editDoctor(req: Request, res: Response): Promise<void> {
  const doctor = await updateDoctorById(req.params.doctorId, req.body as UpdateDoctorInput);
  sendSuccess(res, 200, { doctor }, 'Doctor updated');
}

export async function editMyAvailability(req: Request, res: Response): Promise<void> {
  if (!req.user) throw new UnauthorizedError();
  const doctor = await updateDoctorAvailabilityByUser(
    req.user.sub,
    req.body as UpdateAvailabilityInput,
  );
  sendSuccess(res, 200, { doctor }, 'Availability updated');
}
