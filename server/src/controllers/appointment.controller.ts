import type { Request, Response } from 'express';
import {
  cancelAppointment,
  createAppointment,
  getAppointmentById,
  listAppointmentsForCaller,
  updateAppointment,
} from '../services/appointment.service.js';
import { UnauthorizedError } from '../utils/AppError.js';
import { sendSuccess } from '../utils/response.js';
import type {
  CreateAppointmentInput,
  ListAppointmentsQuery,
  UpdateAppointmentInput,
} from '../validators/appointment.validator.js';

export async function listAppointments(req: Request, res: Response): Promise<void> {
  if (!req.user) {
    throw new UnauthorizedError();
  }
  const appointments = await listAppointmentsForCaller(
    req.user,
    req.query as ListAppointmentsQuery,
  );
  sendSuccess(res, 200, { appointments }, undefined, { count: appointments.length });
}

export async function bookAppointment(req: Request, res: Response): Promise<void> {
  if (!req.user) {
    throw new UnauthorizedError();
  }
  const appointment = await createAppointment(req.user.sub, req.body as CreateAppointmentInput);
  sendSuccess(res, 201, { appointment }, 'Appointment booked successfully');
}

export async function getAppointment(req: Request, res: Response): Promise<void> {
  if (!req.user) {
    throw new UnauthorizedError();
  }
  const appointment = await getAppointmentById(req.params.appointmentId, req.user);
  sendSuccess(res, 200, { appointment });
}

export async function modifyAppointment(req: Request, res: Response): Promise<void> {
  if (!req.user) {
    throw new UnauthorizedError();
  }
  const appointment = await updateAppointment(
    req.params.appointmentId,
    req.user,
    req.body as UpdateAppointmentInput,
  );
  sendSuccess(res, 200, { appointment }, 'Appointment updated successfully');
}

export async function cancelExistingAppointment(req: Request, res: Response): Promise<void> {
  if (!req.user) {
    throw new UnauthorizedError();
  }
  const notes = (req.body as { notes?: string } | undefined)?.notes;
  const appointment = await cancelAppointment(req.params.appointmentId, req.user, notes);
  sendSuccess(res, 200, { appointment }, 'Appointment cancelled successfully');
}
