import type { Request, Response } from 'express';
import { getDoctorAvailability, getDoctorById, listDoctors } from '../services/doctor.service.js';
import { sendSuccess } from '../utils/response.js';
import type { ListDoctorsQuery } from '../validators/doctor.validator.js';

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
