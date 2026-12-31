import type { Request, Response } from 'express';
import {
  getAdminDashboard,
  getDoctorDashboard,
  getPatientDashboard,
} from '../services/dashboard.service.js';
import { UnauthorizedError } from '../utils/AppError.js';
import { sendSuccess } from '../utils/response.js';

export async function patientDashboard(req: Request, res: Response): Promise<void> {
  if (!req.user) throw new UnauthorizedError();
  const data = await getPatientDashboard(req.user.sub);
  sendSuccess(res, 200, data);
}

export async function doctorDashboard(req: Request, res: Response): Promise<void> {
  if (!req.user) throw new UnauthorizedError();
  const data = await getDoctorDashboard(req.user.sub);
  sendSuccess(res, 200, data);
}

export async function adminDashboard(_req: Request, res: Response): Promise<void> {
  const data = await getAdminDashboard();
  sendSuccess(res, 200, data);
}
