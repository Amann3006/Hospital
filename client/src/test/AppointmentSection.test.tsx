import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { AppointmentSection } from '@/features/appointments/AppointmentSection';
import type { Appointment } from '@/types/appointment';

const sampleAppointments: Appointment[] = [
  {
    _id: 'a1',
    patient: { _id: 'p1', name: 'Aarav Mehta', email: 'aarav@example.com' },
    doctor: {
      _id: 'd1',
      name: 'Dr. Ananya Rao',
      specialization: 'Cardiology',
      department: 'Cardiology',
      consultationFee: 1400,
    },
    department: 'Cardiology',
    appointmentDate: '2027-01-04',
    timeSlot: '09:00',
    reason: 'Annual cardiac checkup',
    status: 'scheduled',
  },
];

describe('AppointmentSection props & callback communication', () => {
  it('propagates status filter changes, cancel, and reschedule callbacks to parent', async () => {
    const user = userEvent.setup();
    const onFilter = vi.fn();
    const onCancel = vi.fn();
    const onReschedule = vi.fn();

    render(
      <AppointmentSection
        title="My Appointments"
        appointments={sampleAppointments}
        viewerRole="patient"
        statusFilter="all"
        onStatusFilterChange={onFilter}
        onCancel={onCancel}
        onReschedule={onReschedule}
      />,
    );

    expect(screen.getByText('Dr. Ananya Rao')).toBeInTheDocument();
    await user.click(screen.getByRole('tab', { name: 'Confirmed' }));
    expect(onFilter).toHaveBeenCalledWith('confirmed');

    await user.click(screen.getByRole('button', { name: 'Reschedule' }));
    expect(onReschedule).toHaveBeenCalledWith(sampleAppointments[0]);

    await user.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(onCancel).toHaveBeenCalledWith('a1');
  });

  it('shows doctor confirmation controls for doctor role and empty state when list is empty', async () => {
    const user = userEvent.setup();
    const onStatusChange = vi.fn();

    const { rerender } = render(
      <AppointmentSection
        title="Consultations"
        appointments={sampleAppointments}
        viewerRole="doctor"
        statusFilter="all"
        onStatusFilterChange={vi.fn()}
        onStatusChange={onStatusChange}
      />,
    );

    expect(screen.getByText('Aarav Mehta')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Confirm' }));
    expect(onStatusChange).toHaveBeenCalledWith('a1', 'confirmed');

    rerender(
      <AppointmentSection
        title="Consultations"
        appointments={[]}
        viewerRole="doctor"
        statusFilter="cancelled"
        onStatusFilterChange={vi.fn()}
      />,
    );
    expect(screen.getByText('No matching appointments')).toBeInTheDocument();
  });
});
