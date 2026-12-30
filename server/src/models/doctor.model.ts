import mongoose, { type Document, type Model, Schema } from 'mongoose';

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
  userId?: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

export interface IDoctorDocument extends IDoctor, Document {}

const doctorSchema = new Schema<IDoctorDocument>(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 120,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    specialization: {
      type: String,
      required: true,
      trim: true,
      index: true,
    },
    department: {
      type: String,
      required: true,
      trim: true,
      index: true,
    },
    qualifications: {
      type: [String],
      default: [],
    },
    experienceYears: {
      type: Number,
      required: true,
      min: 0,
      max: 70,
    },
    consultationFee: {
      type: Number,
      required: true,
      min: 0,
    },
    bio: {
      type: String,
      default: '',
      maxlength: 1000,
    },
    availableDays: {
      type: [String],
      default: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
    },
    availableSlots: {
      type: [String],
      default: ['09:00', '09:30', '10:00', '10:30', '11:00', '14:00', '14:30', '15:00', '16:00'],
    },
    isAvailable: {
      type: Boolean,
      default: true,
      index: true,
    },
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret: Record<string, unknown>) {
        delete ret.__v;
        return ret;
      },
    },
  },
);

doctorSchema.index({ name: 'text', specialization: 'text', department: 'text' });

export const DoctorModel: Model<IDoctorDocument> =
  mongoose.models.Doctor ?? mongoose.model<IDoctorDocument>('Doctor', doctorSchema);
