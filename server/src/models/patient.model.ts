import mongoose, { type Document, type Model, Schema } from 'mongoose';
import { phoneRegex } from '../validators/common.validator.js';

export type Gender = 'male' | 'female' | 'other' | 'prefer-not-to-say';
export type BloodGroup = 'A+' | 'A-' | 'B+' | 'B-' | 'AB+' | 'AB-' | 'O+' | 'O-';

export interface IMedicalHistoryItem {
  condition: string;
  diagnosedYear?: number;
  notes?: string;
  isChronic: boolean;
}

export interface IEmergencyContact {
  name: string;
  relationship: string;
  phone: string;
}

export interface IPatient {
  userId: mongoose.Types.ObjectId | { name?: string; email?: string; role?: string };
  age: number;
  gender: Gender;
  phone: string;
  bloodGroup?: BloodGroup;
  medicalHistory: IMedicalHistoryItem[];
  emergencyContact?: IEmergencyContact;
  createdAt: Date;
  updatedAt: Date;
}

export interface IPatientDocument extends IPatient, Document {
  readonly fullName: string | undefined;
}

const medicalHistorySchema = new Schema<IMedicalHistoryItem>(
  {
    condition: {
      type: String,
      required: [true, 'Medical condition is required'],
      trim: true,
      minlength: [2, 'Condition must be at least 2 characters long'],
      maxlength: [150, 'Condition must be at most 150 characters long'],
    },
    diagnosedYear: {
      type: Number,
      min: [1900, 'Diagnosed year cannot be before 1900'],
      max: [new Date().getUTCFullYear(), 'Diagnosed year cannot be in the future'],
    },
    notes: {
      type: String,
      trim: true,
      maxlength: [500, 'Notes must be at most 500 characters long'],
    },
    isChronic: {
      type: Boolean,
      default: false,
    },
  },
  { _id: false },
);

const emergencyContactSchema = new Schema<IEmergencyContact>(
  {
    name: {
      type: String,
      required: [true, 'Emergency contact name is required'],
      trim: true,
      minlength: [2, 'Emergency contact name must be at least 2 characters'],
      maxlength: [100, 'Emergency contact name must be at most 100 characters'],
    },
    relationship: {
      type: String,
      required: [true, 'Emergency contact relationship is required'],
      trim: true,
      maxlength: [60, 'Relationship must be at most 60 characters'],
    },
    phone: {
      type: String,
      required: [true, 'Emergency contact phone is required'],
      trim: true,
      match: [phoneRegex, 'Emergency contact phone format is invalid'],
    },
  },
  { _id: false },
);

const patientSchema = new Schema<IPatientDocument>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Associated User reference is required'],
      // Unique index enforces 1:1 profile per User account
      unique: true,
    },
    age: {
      type: Number,
      required: [true, 'Age is required'],
      min: [0, 'Age cannot be negative'],
      max: [130, 'Age cannot exceed 130'],
    },
    gender: {
      type: String,
      required: [true, 'Gender is required'],
      enum: {
        values: ['male', 'female', 'other', 'prefer-not-to-say'],
        message: 'Gender must be male, female, other, or prefer-not-to-say',
      },
    },
    phone: {
      type: String,
      required: [true, 'Phone number is required'],
      trim: true,
      match: [phoneRegex, 'Phone number format is invalid'],
    },
    bloodGroup: {
      type: String,
      enum: {
        values: ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'],
        message: 'Invalid blood group',
      },
    },
    medicalHistory: {
      type: [medicalHistorySchema],
      default: [],
    },
    emergencyContact: {
      type: emergencyContactSchema,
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

patientSchema.index({ gender: 1, age: 1 });

// Virtual: derives patient full name from populated User document without duplicating storage
patientSchema.virtual('fullName').get(function (this: IPatientDocument) {
  const linked = this.userId;
  if (linked && typeof linked === 'object' && 'name' in linked && typeof linked.name === 'string') {
    return linked.name;
  }
  return undefined;
});

// Virtual relationship matching Day 9 Appointment.patient -> User._id linkage
patientSchema.virtual('appointments', {
  ref: 'Appointment',
  localField: 'userId',
  foreignField: 'patient',
});

export const PatientModel: Model<IPatientDocument> =
  mongoose.models.Patient ?? mongoose.model<IPatientDocument>('Patient', patientSchema);
