import bcrypt from 'bcrypt';
import { connectDatabase, disconnectDatabase } from '../src/config/db.js';
import { env } from '../src/config/env.js';
import { AppointmentModel } from '../src/models/appointment.model.js';
import { DoctorModel } from '../src/models/doctor.model.js';
import { PatientModel } from '../src/models/patient.model.js';
import { UserModel } from '../src/models/user.model.js';

function getFutureDate(daysFromNow: number): string {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() + daysFromNow);
  return date.toISOString().slice(0, 10);
}

function getNextWeekday(targetUtcDay: number, offsetWeeks = 0): string {
  const date = new Date();
  const diff = (targetUtcDay - date.getUTCDay() + 7) % 7 || 7;
  date.setUTCDate(date.getUTCDate() + diff + offsetWeeks * 7);
  return date.toISOString().slice(0, 10);
}

async function seed() {
  await connectDatabase(env.MONGODB_URI);
  await Promise.all([
    UserModel.syncIndexes(),
    DoctorModel.syncIndexes(),
    PatientModel.syncIndexes(),
    AppointmentModel.syncIndexes(),
  ]);

  const demoPassword = await bcrypt.hash('MediOrbit123', env.BCRYPT_SALT_ROUNDS);

  const admin = await UserModel.findOneAndUpdate(
    { email: 'admin@mediorbit.dev' },
    {
      name: 'Siddharth Rao',
      email: 'admin@mediorbit.dev',
      password: demoPassword,
      role: 'admin',
      isActive: true,
      tokenVersion: 0,
      phone: '+91 9876500001',
    },
    { upsert: true, new: true },
  );

  const doctorConfigs = [
    {
      name: 'Dr. Ananya Rao',
      email: 'ananya.rao@mediorbit.dev',
      specialization: 'Interventional Cardiology',
      department: 'Cardiology',
      qualifications: ['MBBS', 'MD', 'DM Cardiology'],
      experienceYears: 12,
      consultationFee: 1400,
      bio: 'Preventive cardiology specialist focused on non-invasive diagnostics and long-term cardiac care.',
      availableDays: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
      availableSlots: ['09:00', '09:30', '10:00', '11:00', '14:00', '15:00'],
    },
    {
      name: 'Dr. Vikram Nair',
      email: 'vikram.nair@mediorbit.dev',
      specialization: 'Clinical Neurology',
      department: 'Neurology',
      qualifications: ['MBBS', 'MD', 'DM Neurology'],
      experienceYears: 9,
      consultationFee: 1600,
      bio: 'Specializes in migraine care, sleep neurology, and outpatient neurological rehabilitation.',
      availableDays: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
      availableSlots: ['09:30', '10:30', '11:30', '14:30', '16:00'],
    },
    {
      name: 'Dr. Meera Iyer',
      email: 'meera.iyer@mediorbit.dev',
      specialization: 'Pediatric Care',
      department: 'Pediatrics',
      qualifications: ['MBBS', 'MD Pediatrics'],
      experienceYears: 8,
      consultationFee: 950,
      bio: 'Comprehensive infant, child, and adolescent preventive healthcare and immunization guidance.',
      availableDays: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
      availableSlots: ['09:00', '10:00', '11:00', '14:00', '15:30'],
    },
  ];

  const doctors = [];
  for (const config of doctorConfigs) {
    const docUser = await UserModel.findOneAndUpdate(
      { email: config.email },
      {
        name: config.name,
        email: config.email,
        password: demoPassword,
        role: 'doctor',
        isActive: true,
        tokenVersion: 0,
        phone: '+91 9876501000',
      },
      { upsert: true, new: true },
    );

    const doc = await DoctorModel.findOneAndUpdate(
      { email: config.email },
      { ...config, userId: docUser._id, isAvailable: true },
      { upsert: true, new: true },
    );
    doctors.push(doc);
  }

  const patient1 = await UserModel.findOneAndUpdate(
    { email: 'aarav.mehta@example.com' },
    {
      name: 'Aarav Mehta',
      email: 'aarav.mehta@example.com',
      password: demoPassword,
      role: 'patient',
      isActive: true,
      tokenVersion: 0,
      phone: '+91 9876543210',
      dateOfBirth: '1994-06-18',
    },
    { upsert: true, new: true },
  );

  await PatientModel.findOneAndUpdate(
    { userId: patient1._id },
    {
      userId: patient1._id,
      age: 32,
      gender: 'male',
      phone: '+91 9876543210',
      bloodGroup: 'O+',
      medicalHistory: [
        {
          condition: 'Seasonal allergic rhinitis',
          diagnosedYear: 2019,
          notes: 'Antihistamine during spring',
          isChronic: false,
        },
      ],
      emergencyContact: {
        name: 'Riya Mehta',
        relationship: 'Sister',
        phone: '+91 9876543219',
      },
    },
    { upsert: true, new: true },
  );

  const patient2 = await UserModel.findOneAndUpdate(
    { email: 'neha.kulkarni@example.com' },
    {
      name: 'Neha Kulkarni',
      email: 'neha.kulkarni@example.com',
      password: demoPassword,
      role: 'patient',
      isActive: true,
      tokenVersion: 0,
      phone: '+91 9822011223',
      dateOfBirth: '1991-11-04',
    },
    { upsert: true, new: true },
  );

  await PatientModel.findOneAndUpdate(
    { userId: patient2._id },
    {
      userId: patient2._id,
      age: 35,
      gender: 'female',
      phone: '+91 9822011223',
      bloodGroup: 'A+',
      medicalHistory: [
        {
          condition: 'Mild asthma',
          diagnosedYear: 2017,
          notes: 'Rescue inhaler as needed',
          isChronic: true,
        },
      ],
      emergencyContact: {
        name: 'Arjun Kulkarni',
        relationship: 'Brother',
        phone: '+91 9822099988',
      },
    },
    { upsert: true, new: true },
  );

  const today = getFutureDate(0);
  const nextMon = getNextWeekday(1);
  const nextWed = getNextWeekday(3);
  const pastDate = '2026-12-10';

  const appointmentsData = [
    {
      patient: patient1._id,
      doctor: doctors[0]._id,
      department: 'Cardiology',
      appointmentDate: today,
      timeSlot: '10:00',
      reason: 'Annual cardiac wellness checkup',
      status: 'confirmed' as const,
    },
    {
      patient: patient1._id,
      doctor: doctors[1]._id,
      department: 'Neurology',
      appointmentDate: nextMon,
      timeSlot: '10:30',
      reason: 'Migraine frequency review',
      status: 'scheduled' as const,
    },
    {
      patient: patient1._id,
      doctor: doctors[2]._id,
      department: 'Pediatrics',
      appointmentDate: pastDate,
      timeSlot: '09:00',
      reason: 'Family vaccination consultation',
      status: 'completed' as const,
    },
    {
      patient: patient2._id,
      doctor: doctors[0]._id,
      department: 'Cardiology',
      appointmentDate: nextWed,
      timeSlot: '11:00',
      reason: 'Blood pressure follow-up',
      status: 'scheduled' as const,
    },
    {
      patient: patient2._id,
      doctor: doctors[1]._id,
      department: 'Neurology',
      appointmentDate: today,
      timeSlot: '14:30',
      reason: 'Sleep pattern evaluation',
      status: 'confirmed' as const,
    },
  ];

  for (const appt of appointmentsData) {
    await AppointmentModel.findOneAndUpdate(
      {
        doctor: appt.doctor,
        appointmentDate: appt.appointmentDate,
        timeSlot: appt.timeSlot,
      },
      appt,
      { upsert: true, new: true },
    );
  }

  console.log('[mediorbit-seed] Seeded demo data successfully:');
  console.log(`  Admin:   ${admin.email} / MediOrbit123`);
  console.log(`  Doctor:  ananya.rao@mediorbit.dev / MediOrbit123`);
  console.log(`  Patient: aarav.mehta@example.com / MediOrbit123`);

  await disconnectDatabase();
}

seed().catch(async (error) => {
  console.error('[mediorbit-seed] Failed:', error);
  await disconnectDatabase();
  process.exit(1);
});
