import { Router } from 'express';
import {
  adminDashboard,
  doctorDashboard,
  patientDashboard,
} from '../controllers/dashboard.controller.js';
import { authenticate } from '../middleware/authenticate.js';
import { authorize } from '../middleware/authorize.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const dashboardRouter = Router();

dashboardRouter.use(authenticate);

dashboardRouter.get('/patient', authorize('patient', 'admin'), asyncHandler(patientDashboard));
dashboardRouter.get('/doctor', authorize('doctor', 'admin'), asyncHandler(doctorDashboard));
dashboardRouter.get('/admin', authorize('admin'), asyncHandler(adminDashboard));
