import { z } from 'zod';

export const objectIdRegex = /^[a-fA-F0-9]{24}$/;
export const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const isoDateRegex = /^\d{4}-\d{2}-\d{2}$/;
export const timeSlotRegex = /^([01]\d|2[0-3]):[0-5]\d$/;
export const phoneRegex = /^[+]?[\d\s()-]{7,20}$/;

export function isValidCalendarDate(dateStr: string): boolean {
  if (!isoDateRegex.test(dateStr)) return false;
  const [yearStr, monthStr, dayStr] = dateStr.split('-');
  const year = Number(yearStr);
  const month = Number(monthStr);
  const day = Number(dayStr);
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day
  );
}

export function isNotPastDate(dateStr: string): boolean {
  if (!isValidCalendarDate(dateStr)) return false;
  const todayUtc = new Date().toISOString().slice(0, 10);
  return dateStr >= todayUtc;
}

export const objectIdSchema = (label = 'ID') =>
  z.string().trim().regex(objectIdRegex, `Invalid ${label} format (expected 24-character hex ID)`);

export const emailSchema = z
  .string()
  .trim()
  .min(1, 'Email is required')
  .email('Invalid email address')
  .max(254, 'Email is too long')
  .transform((value) => value.toLowerCase());

export const passwordSchema = z
  .string()
  .min(8, 'Password must be at least 8 characters long')
  .max(72, 'Password must be at most 72 characters long')
  .regex(/[A-Z]/, 'Password must include at least one uppercase letter')
  .regex(/[a-z]/, 'Password must include at least one lowercase letter')
  .regex(/\d/, 'Password must include at least one number');

export const futureDateSchema = z
  .string()
  .trim()
  .regex(isoDateRegex, 'Date must be in YYYY-MM-DD format')
  .refine(isValidCalendarDate, 'Date is not a valid calendar date')
  .refine(isNotPastDate, 'Appointment date cannot be in the past');

export const calendarDateSchema = z
  .string()
  .trim()
  .regex(isoDateRegex, 'Date must be in YYYY-MM-DD format')
  .refine(isValidCalendarDate, 'Date is not a valid calendar date');

export const timeSlotSchema = z
  .string()
  .trim()
  .regex(timeSlotRegex, 'Time slot must be in 24-hour HH:mm format');

export const phoneSchema = z.string().trim().regex(phoneRegex, 'Phone number format is invalid');
