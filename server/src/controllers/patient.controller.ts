import type { Request, Response } from 'express';
import { getPatientAppointments, getPatientProfile } from '../services/patient.service.js';
import { UnauthorizedError } from '../utils/AppError.js';
import { sendSuccess } from '../utils/response.js';
import type { PatientAppointmentsQuery } from '../validators/patient.validator.js';

export async function getMyProfile(req: Request, res: Response): Promise<void> {
  if (!req.user) {
    throw new UnauthorizedError();
  }
  const patient = await getPatientProfile(req.user.sub);
  sendSuccess(res, 200, { patient });
}

export async function getAppointmentsForPatient(req: Request, res: Response): Promise<void> {
  if (!req.user) {
    throw new UnauthorizedError();
  }
  const appointments = await getPatientAppointments(
    req.params.patientId,
    req.user,
    req.query as PatientAppointmentsQuery,
  );
  sendSuccess(res, 200, { appointments }, undefined, { count: appointments.length });
}
