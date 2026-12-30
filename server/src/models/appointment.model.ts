import mongoose, { type Document, type Model, Schema } from 'mongoose';
import {
  isValidCalendarDate,
  isoDateRegex,
  timeSlotRegex,
} from '../validators/common.validator.js';

export type AppointmentStatus = 'scheduled' | 'confirmed' | 'completed' | 'cancelled';

export interface IAppointment {
  patient: mongoose.Types.ObjectId;
  doctor: mongoose.Types.ObjectId;
  department: string;
  appointmentDate: string; // YYYY-MM-DD
  timeSlot: string; // HH:mm
  reason: string;
  notes?: string;
  status: AppointmentStatus;
  createdAt: Date;
  updatedAt: Date;
}

export interface IAppointmentDocument extends IAppointment, Document {
  readonly formattedDate: string;
  readonly dateTimeLabel: string;
  readonly isActive: boolean;
}

const appointmentSchema = new Schema<IAppointmentDocument>(
  {
    patient: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Patient reference is required'],
      index: true,
    },
    doctor: {
      type: Schema.Types.ObjectId,
      ref: 'Doctor',
      required: [true, 'Doctor reference is required'],
      index: true,
    },
    department: {
      type: String,
      required: [true, 'Department is required'],
      trim: true,
      minlength: [2, 'Department must be at least 2 characters long'],
    },
    appointmentDate: {
      type: String,
      required: [true, 'Appointment date is required'],
      trim: true,
      match: [isoDateRegex, 'Appointment date must be in YYYY-MM-DD format'],
      validate: {
        validator: isValidCalendarDate,
        message: 'Appointment date is not a valid calendar date',
      },
    },
    timeSlot: {
      type: String,
      required: [true, 'Time slot is required'],
      trim: true,
      match: [timeSlotRegex, 'Time slot must be in 24-hour HH:mm format'],
    },
    reason: {
      type: String,
      required: [true, 'Reason for visit is required'],
      trim: true,
      minlength: [3, 'Reason must be at least 3 characters long'],
      maxlength: [300, 'Reason must be at most 300 characters long'],
    },
    notes: {
      type: String,
      trim: true,
      maxlength: [500, 'Notes must be at most 500 characters long'],
    },
    status: {
      type: String,
      enum: {
        values: ['scheduled', 'confirmed', 'completed', 'cancelled'],
        message: 'Status must be scheduled, confirmed, completed, or cancelled',
      },
      default: 'scheduled',
      index: true,
    },
  },
  {
    timestamps: true,
    toJSON: {
      virtuals: true,
      transform(_doc, ret: Record<string, unknown>) {
        delete ret.__v;
        return ret;
      },
    },
    toObject: {
      virtuals: true,
      transform(_doc, ret: Record<string, unknown>) {
        delete ret.__v;
        return ret;
      },
    },
  },
);

// Prevent concurrent double-bookings for the same doctor, date, and slot while active.
// Cancelled slots become available again automatically.
appointmentSchema.index(
  { doctor: 1, appointmentDate: 1, timeSlot: 1 },
  {
    unique: true,
    partialFilterExpression: { status: { $in: ['scheduled', 'confirmed'] } },
  },
);

// Optimize patient appointment history queries filtered by status and date
appointmentSchema.index({ patient: 1, appointmentDate: 1, status: 1 });

appointmentSchema.virtual('formattedDate').get(function (this: IAppointmentDocument) {
  if (!isValidCalendarDate(this.appointmentDate)) {
    return this.appointmentDate;
  }
  const [year, month, day] = this.appointmentDate.split('-').map(Number);
  const utc = new Date(Date.UTC(year, month - 1, day));
  return new Intl.DateTimeFormat('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(utc);
});

appointmentSchema.virtual('dateTimeLabel').get(function (this: IAppointmentDocument) {
  return `${this.appointmentDate} at ${this.timeSlot}`;
});

appointmentSchema.virtual('isActive').get(function (this: IAppointmentDocument) {
  return this.status === 'scheduled' || this.status === 'confirmed';
});

export const AppointmentModel: Model<IAppointmentDocument> =
  mongoose.models.Appointment ??
  mongoose.model<IAppointmentDocument>('Appointment', appointmentSchema);
