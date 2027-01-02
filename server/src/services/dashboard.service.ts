import { AppointmentModel } from '../models/appointment.model.js';
import { DoctorModel } from '../models/doctor.model.js';
import { PatientModel } from '../models/patient.model.js';
import { UserModel } from '../models/user.model.js';
import { NotFoundError } from '../utils/AppError.js';

function getTodayUtc(): string {
  return new Date().toISOString().slice(0, 10);
}

export async function getPatientDashboard(userId: string) {
  const today = getTodayUtc();

  const [user, patientProfile, appointments, doctors] = await Promise.all([
    UserModel.findById(userId).lean(),
    PatientModel.findOne({ userId }).lean(),
    AppointmentModel.find({ patient: userId })
      .populate('doctor', 'name specialization department consultationFee experienceYears')
      .sort({ appointmentDate: 1, timeSlot: 1 })
      .exec(),
    DoctorModel.find({ isAvailable: true }).sort({ department: 1, name: 1 }).exec(),
  ]);

  if (!user) {
    throw new NotFoundError('User not found');
  }

  const countsByStatus = {
    scheduled: 0,
    confirmed: 0,
    completed: 0,
    cancelled: 0,
  };

  for (const appt of appointments) {
    countsByStatus[appt.status] += 1;
  }

  const upcomingAppointments = appointments.filter(
    (a) => (a.status === 'scheduled' || a.status === 'confirmed') && a.appointmentDate >= today,
  );

  const recentActivity = [...appointments]
    .sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime())
    .slice(0, 6)
    .map((appt) => {
      const doc = appt.doctor as unknown as { name?: string };
      return {
        id: String(appt._id),
        title: `Appointment ${appt.status}`,
        description: `${doc?.name ?? 'Doctor'} · ${appt.department} (${appt.appointmentDate} at ${appt.timeSlot})`,
        timestamp: appt.updatedAt.toISOString(),
        type: appt.status,
      };
    });

  return {
    user: {
      id: String(user._id),
      name: user.name,
      email: user.email,
      role: user.role,
      phone: user.phone,
    },
    profile: patientProfile,
    stats: {
      total: appointments.length,
      upcoming: upcomingAppointments.length,
      completed: countsByStatus.completed,
      cancelled: countsByStatus.cancelled,
      availableDoctors: doctors.length,
    },
    countsByStatus,
    appointments,
    doctors,
    recentActivity,
  };
}

export async function getDoctorDashboard(userId: string) {
  const today = getTodayUtc();
  const doctor = await DoctorModel.findOne({ userId }).exec();

  if (!doctor) {
    throw new NotFoundError('No doctor profile linked to this account');
  }

  const appointments = await AppointmentModel.find({ doctor: doctor._id })
    .populate('patient', 'name email phone')
    .sort({ appointmentDate: 1, timeSlot: 1 })
    .exec();

  const todaySchedule = appointments.filter(
    (a) => a.appointmentDate === today && a.status !== 'cancelled',
  );

  const countsByStatus = {
    scheduled: 0,
    confirmed: 0,
    completed: 0,
    cancelled: 0,
  };

  for (const appt of appointments) {
    countsByStatus[appt.status] += 1;
  }

  const recentActivity = [...appointments]
    .sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime())
    .slice(0, 6)
    .map((appt) => {
      const pat = appt.patient as unknown as { name?: string };
      return {
        id: String(appt._id),
        title: `Consultation ${appt.status}`,
        description: `${pat?.name ?? 'Patient'} · ${appt.appointmentDate} at ${appt.timeSlot}`,
        timestamp: appt.updatedAt.toISOString(),
        type: appt.status,
      };
    });

  return {
    doctor,
    today,
    stats: {
      todayCount: todaySchedule.length,
      upcoming: appointments.filter(
        (a) => (a.status === 'scheduled' || a.status === 'confirmed') && a.appointmentDate >= today,
      ).length,
      completed: countsByStatus.completed,
      cancelled: countsByStatus.cancelled,
      totalPatients: new Set(
        appointments.map((a) => {
          const pat = a.patient as unknown as { _id?: unknown };
          return String(pat && typeof pat === 'object' && '_id' in pat ? pat._id : a.patient);
        }),
      ).size,
    },
    countsByStatus,
    todaySchedule,
    appointments,
    recentActivity,
  };
}

export async function getAdminDashboard() {
  const [totalPatients, doctors, patientProfiles, appointments, departmentStats] =
    await Promise.all([
      UserModel.countDocuments({ role: 'patient' }),
      DoctorModel.find().sort({ department: 1, name: 1 }).exec(),
      PatientModel.find().populate('userId', 'name email createdAt').sort({ createdAt: -1 }).exec(),
      AppointmentModel.find()
        .populate('patient', 'name email phone')
        .populate('doctor', 'name specialization department consultationFee')
        .sort({ appointmentDate: -1, timeSlot: 1 })
        .exec(),
      AppointmentModel.aggregate<{ _id: string; total: number; active: number; completed: number }>(
        [
          {
            $group: {
              _id: '$department',
              total: { $sum: 1 },
              active: {
                $sum: {
                  $cond: [{ $in: ['$status', ['scheduled', 'confirmed']] }, 1, 0],
                },
              },
              completed: {
                $sum: {
                  $cond: [{ $eq: ['$status', 'completed'] }, 1, 0],
                },
              },
            },
          },
          { $sort: { total: -1 } },
        ],
      ),
    ]);

  const countsByStatus = {
    scheduled: 0,
    confirmed: 0,
    completed: 0,
    cancelled: 0,
  };

  for (const appt of appointments) {
    countsByStatus[appt.status] += 1;
  }

  const departmentMap = new Map<
    string,
    {
      department: string;
      doctors: number;
      totalAppointments: number;
      active: number;
      completed: number;
    }
  >();

  for (const doc of doctors) {
    const entry = departmentMap.get(doc.department) ?? {
      department: doc.department,
      doctors: 0,
      totalAppointments: 0,
      active: 0,
      completed: 0,
    };
    entry.doctors += 1;
    departmentMap.set(doc.department, entry);
  }

  for (const stat of departmentStats) {
    const entry = departmentMap.get(stat._id) ?? {
      department: stat._id,
      doctors: 0,
      totalAppointments: 0,
      active: 0,
      completed: 0,
    };
    entry.totalAppointments = stat.total;
    entry.active = stat.active;
    entry.completed = stat.completed;
    departmentMap.set(stat._id, entry);
  }

  const recentActivity = [...appointments]
    .sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime())
    .slice(0, 6)
    .map((appt) => {
      const pat = appt.patient as unknown as { name?: string };
      const doc = appt.doctor as unknown as { name?: string };
      return {
        id: String(appt._id),
        title: `${appt.department} · ${appt.status}`,
        description: `${pat?.name ?? 'Patient'} with ${doc?.name ?? 'Doctor'} (${appt.appointmentDate} at ${appt.timeSlot})`,
        timestamp: appt.updatedAt.toISOString(),
        type: appt.status,
      };
    });

  return {
    stats: {
      totalPatients,
      totalDoctors: doctors.length,
      availableDoctors: doctors.filter((d) => d.isAvailable).length,
      totalAppointments: appointments.length,
      activeAppointments: countsByStatus.scheduled + countsByStatus.confirmed,
      completedAppointments: countsByStatus.completed,
      departments: departmentMap.size,
    },
    countsByStatus,
    departments: Array.from(departmentMap.values()),
    doctors,
    patients: patientProfiles,
    appointments,
    recentActivity,
  };
}
