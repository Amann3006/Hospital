import mongoose, { type Document, type Model, Schema } from 'mongoose';
import type { UserRole } from '../utils/token.js';
import { emailRegex, isValidCalendarDate, phoneRegex } from '../validators/common.validator.js';

export interface IUser {
  name: string;
  email: string;
  password: string;
  role: UserRole;
  phone?: string;
  dateOfBirth?: string;
  isActive: boolean;
  tokenVersion: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface IUserDocument extends IUser, Document {}

const userSchema = new Schema<IUserDocument>(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
      minlength: [2, 'Name must be at least 2 characters long'],
      maxlength: [100, 'Name must be at most 100 characters long'],
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      // Note: unique creates a MongoDB unique index (E11000 on duplicates), not a Mongoose validator.
      unique: true,
      lowercase: true,
      trim: true,
      match: [emailRegex, 'Invalid email format'],
    },
    password: {
      type: String,
      required: [true, 'Password is required'],
      minlength: [8, 'Password hash must be at least 8 characters'],
      select: false,
    },
    role: {
      type: String,
      enum: {
        values: ['patient', 'doctor', 'admin'],
        message: 'Role must be patient, doctor, or admin',
      },
      default: 'patient',
      index: true,
    },
    phone: {
      type: String,
      trim: true,
      match: [phoneRegex, 'Phone number format is invalid'],
    },
    dateOfBirth: {
      type: String,
      trim: true,
      validate: {
        validator: (value: string | undefined) => !value || isValidCalendarDate(value),
        message: 'dateOfBirth must be a valid YYYY-MM-DD calendar date',
      },
    },
    isActive: {
      type: Boolean,
      default: true,
      index: true,
    },
    tokenVersion: {
      type: Number,
      default: 0,
      min: 0,
    },
  },
  {
    timestamps: true,
    toJSON: {
      virtuals: true,
      transform(_doc, ret: Record<string, unknown>) {
        delete ret.password;
        delete ret.tokenVersion;
        delete ret.__v;
        return ret;
      },
    },
    toObject: {
      virtuals: true,
      transform(_doc, ret: Record<string, unknown>) {
        delete ret.password;
        delete ret.tokenVersion;
        delete ret.__v;
        return ret;
      },
    },
  },
);

// Virtual relationships (not stored on User documents; resolved via .populate())
userSchema.virtual('doctorProfile', {
  ref: 'Doctor',
  localField: '_id',
  foreignField: 'userId',
  justOne: true,
});

userSchema.virtual('patientProfile', {
  ref: 'Patient',
  localField: '_id',
  foreignField: 'userId',
  justOne: true,
});

userSchema.virtual('appointments', {
  ref: 'Appointment',
  localField: '_id',
  foreignField: 'patient',
});

export const UserModel: Model<IUserDocument> =
  mongoose.models.User ?? mongoose.model<IUserDocument>('User', userSchema);
