import { useContext } from 'react';
import {
  AppointmentContext,
  type AppointmentContextValue,
} from '@/context/appointmentContextObject';

export function useAppointments(): AppointmentContextValue {
  const ctx = useContext(AppointmentContext);
  if (!ctx) {
    throw new Error('useAppointments must be used inside an AppointmentProvider');
  }
  return ctx;
}
