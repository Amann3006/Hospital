import { useEffect, useState, type FormEvent } from 'react';
import { isAbortError } from '@/api/axiosInstance';
import { useAppointments } from '@/hooks/useAppointments';
import { doctorService } from '@/services/doctorService';
import type { Doctor } from '@/types/doctor';
import { extractApiErrorMessage } from '@/utils/errors';
import { formatCurrency, getTomorrowIsoDate } from '@/utils/formatters';
import { Button } from '../common/Button';
import { Modal } from '../common/Modal';
import { InputField } from './InputField';
import { SelectField } from './SelectField';

export interface BookAppointmentModalProps {
  open: boolean;
  onClose: () => void;
  doctors: Doctor[];
  initialDoctorId?: string;
  onBooked: () => Promise<void> | void;
}

interface SlotLookupResult {
  key: string;
  slots: string[];
  error: string;
}

function BookAppointmentForm({
  doctors,
  initialDoctorId,
  onClose,
  onBooked,
}: {
  doctors: Doctor[];
  initialDoctorId?: string;
  onClose: () => void;
  onBooked: () => Promise<void> | void;
}) {
  const { createAppointment } = useAppointments();
  const [doctorId, setDoctorId] = useState(initialDoctorId || doctors[0]?._id || '');
  const [appointmentDate, setAppointmentDate] = useState(getTomorrowIsoDate());
  const [slotResult, setSlotResult] = useState<SlotLookupResult | null>(null);
  const [selectedSlot, setSelectedSlot] = useState('');
  const [reason, setReason] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  const lookupKey = doctorId && appointmentDate ? `${doctorId}|${appointmentDate}` : '';
  const loadingSlots = Boolean(lookupKey && slotResult?.key !== lookupKey);
  const availableSlots = slotResult?.key === lookupKey ? slotResult.slots : [];
  const activeSlot = availableSlots.includes(selectedSlot)
    ? selectedSlot
    : (availableSlots[0] ?? '');
  const error = formError || (slotResult?.key === lookupKey ? slotResult.error : '');

  useEffect(() => {
    if (!lookupKey) return;
    const controller = new AbortController();

    doctorService
      .getAvailability(doctorId, appointmentDate, controller.signal)
      .then((res) => {
        if (!controller.signal.aborted) {
          setSlotResult({ key: lookupKey, slots: res.availableSlots, error: '' });
        }
      })
      .catch((err) => {
        if (isAbortError(err) || controller.signal.aborted) return;
        setSlotResult({
          key: lookupKey,
          slots: [],
          error: extractApiErrorMessage(err, 'Failed to fetch available slots'),
        });
      });

    return () => {
      controller.abort();
    };
  }, [lookupKey, doctorId, appointmentDate]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!doctorId || !appointmentDate || !activeSlot) {
      setFormError('Please choose a doctor, date, and available time slot.');
      return;
    }
    if (reason.trim().length < 3) {
      setFormError('Reason for visit must be at least 3 characters.');
      return;
    }

    setSubmitting(true);
    setFormError('');
    try {
      await createAppointment({
        doctorId,
        appointmentDate,
        timeSlot: activeSlot,
        reason: reason.trim(),
        notes: notes.trim() || undefined,
      });
      await onBooked();
      onClose();
    } catch (err) {
      setFormError(extractApiErrorMessage(err, 'Could not book appointment'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <SelectField
        label="Doctor"
        value={doctorId}
        onChange={(e) => {
          setDoctorId(e.target.value);
          setFormError('');
        }}
        options={doctors.map((d) => ({
          value: d._id,
          label: `${d.name} — ${d.department} (${formatCurrency(d.consultationFee)})`,
        }))}
        autoFocus
      />

      <InputField
        label="Appointment Date"
        type="date"
        min={new Date().toISOString().slice(0, 10)}
        value={appointmentDate}
        onChange={(e) => {
          setAppointmentDate(e.target.value);
          setFormError('');
        }}
        required
      />

      <div className="space-y-1.5">
        <p className="text-xs font-medium text-orbit-muted">Available Time Slots</p>
        {loadingSlots ? (
          <p className="text-xs text-orbit-muted">Checking doctor schedule...</p>
        ) : availableSlots.length === 0 ? (
          <p className="rounded-xl border border-orbit-border bg-orbit-navy/60 p-3 text-xs text-amber-300">
            No slots available on this date. Try another weekday.
          </p>
        ) : (
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
            {availableSlots.map((slot) => (
              <button
                key={slot}
                type="button"
                onClick={() => setSelectedSlot(slot)}
                aria-pressed={activeSlot === slot}
                className={`rounded-lg border px-2 py-2 text-xs font-medium transition cursor-pointer ${
                  activeSlot === slot
                    ? 'border-orbit-mint bg-orbit-mint text-orbit-navy'
                    : 'border-orbit-border bg-orbit-navy/70 text-orbit-ice hover:border-orbit-mint/50'
                }`}
              >
                {slot}
              </button>
            ))}
          </div>
        )}
      </div>

      <InputField
        label="Reason for Visit"
        value={reason}
        onChange={(e) => setReason(e.target.value)}
        placeholder="e.g., Annual cardiac wellness checkup"
        required
      />

      <InputField
        label="Additional Notes (optional)"
        value={notes}
        onChange={(e) => setNotes(e.target.value)}
        placeholder="Any symptoms or questions for your doctor"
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
        <Button type="submit" isLoading={submitting} disabled={availableSlots.length === 0}>
          Confirm Booking
        </Button>
      </div>
    </form>
  );
}

export function BookAppointmentModal({
  open,
  onClose,
  doctors,
  initialDoctorId,
  onBooked,
}: BookAppointmentModalProps) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Book Appointment"
      description="Live slot availability is verified directly against the server."
    >
      {open && (
        <BookAppointmentForm
          key={`${initialDoctorId ?? 'default'}-${open ? '1' : '0'}`}
          doctors={doctors}
          initialDoctorId={initialDoctorId}
          onClose={onClose}
          onBooked={onBooked}
        />
      )}
    </Modal>
  );
}
