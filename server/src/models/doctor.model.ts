import mongoose, { type Document, type Model, Schema } from 'mongoose';
import { emailRegex, timeSlotRegex } from '../validators/common.validator.js';

export const WEEKDAYS = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
] as const;

export type Weekday = (typeof WEEKDAYS)[number];

export interface IDoctor {
  name: string;
  email: string;
  specialization: string;
  department: string;
  qualifications: string[];
  experienceYears: number;
  consultationFee: number;
  bio: string;
  availableDays: string[];
  availableSlots: string[];
  isAvailable: boolean;
  userId?: mongoose.Types.ObjectId | { name?: string; email?: string; role?: string };
  createdAt: Date;
  updatedAt: Date;
}

export interface IDoctorDocument extends IDoctor, Document {
  readonly fullName: string;
}

const doctorSchema = new Schema<IDoctorDocument>(
  {
    name: {
      type: String,
      required: [true, 'Doctor name is required'],
      trim: true,
      minlength: [2, 'Doctor name must be at least 2 characters long'],
      maxlength: [120, 'Doctor name must be at most 120 characters long'],
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [emailRegex, 'Invalid email format'],
    },
    specialization: {
      type: String,
      required: [true, 'Specialization is required'],
      trim: true,
      minlength: [2, 'Specialization must be at least 2 characters long'],
      index: true,
    },
    department: {
      type: String,
      required: [true, 'Department is required'],
      trim: true,
      minlength: [2, 'Department must be at least 2 characters long'],
      index: true,
    },
    qualifications: {
      type: [String],
      default: [],
    },
    experienceYears: {
      type: Number,
      required: [true, 'Experience years is required'],
      min: [0, 'Experience cannot be negative'],
      max: [70, 'Experience cannot exceed 70 years'],
    },
    consultationFee: {
      type: Number,
      required: [true, 'Consultation fee is required'],
      min: [0, 'Consultation fee cannot be negative'],
      max: [100000, 'Consultation fee exceeds allowed maximum'],
    },
    bio: {
      type: String,
      default: '',
      trim: true,
      maxlength: [1000, 'Bio must be at most 1000 characters long'],
    },
    availableDays: {
      type: [String],
      default: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
      validate: {
        validator: (days: string[]) => days.every((day) => WEEKDAYS.includes(day as Weekday)),
        message: 'availableDays must contain valid weekday names',
      },
    },
    availableSlots: {
      type: [String],
      default: ['09:00', '09:30', '10:00', '10:30', '11:00', '14:00', '14:30', '15:00', '16:00'],
      validate: {
        validator: (slots: string[]) => slots.every((slot) => timeSlotRegex.test(slot)),
        message: 'availableSlots must use 24-hour HH:mm format',
      },
    },
    isAvailable: {
      type: Boolean,
      default: true,
      index: true,
    },
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      // Sparse unique allows doctors without a linked login account during seeding,
      // while enforcing 1:1 linkage whenever userId is set.
      unique: true,
      sparse: true,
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

// Compound index for frequent department + availability filtering
doctorSchema.index({ department: 1, isAvailable: 1 });
doctorSchema.index({ name: 'text', specialization: 'text', department: 'text' });

// Virtual: derives fullName from populated User when present, else falls back to doctor.name
doctorSchema.virtual('fullName').get(function (this: IDoctorDocument) {
  const linked = this.userId;
  if (linked && typeof linked === 'object' && 'name' in linked && typeof linked.name === 'string') {
    return linked.name;
  }
  return this.name;
});

// Virtual relationship to all appointments for this doctor
doctorSchema.virtual('appointments', {
  ref: 'Appointment',
  localField: '_id',
  foreignField: 'doctor',
});

export const DoctorModel: Model<IDoctorDocument> =
  mongoose.models.Doctor ?? mongoose.model<IDoctorDocument>('Doctor', doctorSchema);
