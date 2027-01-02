import { useState, type FormEvent } from 'react';
import { useAppointments } from '@/hooks/useAppointments';
import type { Appointment } from '@/types/appointment';
import { extractApiErrorMessage } from '@/utils/errors';
import { Button } from '../common/Button';
import { Modal } from '../common/Modal';
import { InputField } from './InputField';

export interface RescheduleModalProps {
  appointment: Appointment | null;
  onClose: () => void;
  onRescheduled: () => Promise<void> | void;
}

function RescheduleForm({
  appointment,
  onClose,
  onRescheduled,
}: {
  appointment: Appointment;
  onClose: () => void;
  onRescheduled: () => Promise<void> | void;
}) {
  const { rescheduleAppointment } = useAppointments();
  const [date, setDate] = useState(appointment.appointmentDate);
  const [slot, setSlot] = useState(appointment.timeSlot);
  const [reason, setReason] = useState(appointment.reason);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      await rescheduleAppointment(appointment._id, {
        appointmentDate: date,
        timeSlot: slot,
        reason: reason.trim(),
      });
      await onRescheduled();
      onClose();
    } catch (err) {
      setError(extractApiErrorMessage(err, 'Failed to reschedule appointment'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <InputField
        label="New Date"
        type="date"
        min={new Date().toISOString().slice(0, 10)}
        value={date}
        onChange={(e) => setDate(e.target.value)}
        required
        autoFocus
      />
      <InputField
        label="New Time Slot (HH:mm)"
        value={slot}
        onChange={(e) => setSlot(e.target.value)}
        placeholder="10:30"
        pattern="^([01]\d|2[0-3]):[0-5]\d$"
        required
      />
      <InputField
        label="Reason"
        value={reason}
        onChange={(e) => setReason(e.target.value)}
        required
      />

      {error && (
        <p
          role="alert"
          className="rounded-xl border border-orbit-danger/40 bg-orbit-danger/10 px-3 py-2 text-xs text-red-300"
        >
          {error}
        </p>
      )}

      <div className="flex justify-end gap-2.5 pt-2">
        <Button variant="secondary" onClick={onClose}>
          Cancel
        </Button>
        <Button type="submit" isLoading={submitting}>
          Save Changes
        </Button>
      </div>
    </form>
  );
}

export function RescheduleModal({ appointment, onClose, onRescheduled }: RescheduleModalProps) {
  return (
    <Modal
      open={Boolean(appointment)}
      onClose={onClose}
      title="Reschedule Appointment"
      description="Select a new date and time slot (24-hour HH:mm format)."
    >
      {appointment && (
        <RescheduleForm
          key={appointment._id}
          appointment={appointment}
          onClose={onClose}
          onRescheduled={onRescheduled}
        />
      )}
    </Modal>
  );
}
