import { useState, type FormEvent } from 'react';
import { CalendarClock } from 'lucide-react';
import { Button } from '@/components/common/Button';
import { useDoctors } from '@/hooks/useDoctors';
import type { Doctor } from '@/types/doctor';
import { extractApiErrorMessage } from '@/utils/errors';

const ALL_DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const ALL_SLOTS = [
  '09:00',
  '09:30',
  '10:00',
  '10:30',
  '11:00',
  '11:30',
  '14:00',
  '14:30',
  '15:00',
  '15:30',
  '16:00',
];

export function AvailabilityManager({
  doctor,
  onSaved,
}: {
  doctor: Doctor;
  onSaved: (updated: Doctor) => void;
}) {
  const { updateMyAvailability } = useDoctors();
  const [days, setDays] = useState<string[]>(doctor.availableDays);
  const [slots, setSlots] = useState<string[]>(doctor.availableSlots);
  const [isAvailable, setIsAvailable] = useState(doctor.isAvailable);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const toggleItem = (list: string[], value: string, setter: (v: string[]) => void) => {
    setter(list.includes(value) ? list.filter((i) => i !== value) : [...list, value]);
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    if (days.length === 0 || slots.length === 0) {
      setFeedback({ type: 'err', text: 'Select at least one day and one time slot.' });
      return;
    }

    setSaving(true);
    setFeedback(null);
    try {
      const updated = await updateMyAvailability({
        availableDays: days,
        availableSlots: slots,
        isAvailable,
      });
      onSaved(updated);
      setFeedback({ type: 'ok', text: 'Availability saved to server.' });
    } catch (err) {
      setFeedback({ type: 'err', text: extractApiErrorMessage(err, 'Could not update schedule') });
    } finally {
      setSaving(false);
    }
  };

  return (
    <section
      id="availability"
      className="rounded-2xl border border-orbit-border/80 bg-orbit-surface/85 p-5 shadow-lg shadow-black/20"
    >
      <div className="mb-4 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <CalendarClock className="h-4 w-4 text-orbit-mint" aria-hidden="true" />
          <h2 className="text-base font-semibold text-orbit-ice">Manage Availability</h2>
        </div>

        <label className="inline-flex items-center gap-2 text-xs text-orbit-ice cursor-pointer">
          <input
            type="checkbox"
            checked={isAvailable}
            onChange={(e) => setIsAvailable(e.target.checked)}
            className="h-4 w-4 rounded accent-teal-300"
          />
          Accepting bookings
        </label>
      </div>

      <form onSubmit={handleSave} className="space-y-4">
        <div>
          <p className="mb-2 text-xs font-medium text-orbit-muted">Working Days</p>
          <div className="flex flex-wrap gap-2">
            {ALL_DAYS.map((day) => {
              const active = days.includes(day);
              return (
                <button
                  key={day}
                  type="button"
                  aria-pressed={active}
                  onClick={() => toggleItem(days, day, setDays)}
                  className={`rounded-lg border px-2.5 py-1.5 text-xs font-medium transition cursor-pointer ${
                    active
                      ? 'border-orbit-mint bg-orbit-mint/15 text-orbit-mint-soft'
                      : 'border-orbit-border bg-orbit-navy/60 text-orbit-muted hover:text-orbit-ice'
                  }`}
                >
                  {day.slice(0, 3)}
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <p className="mb-2 text-xs font-medium text-orbit-muted">Consultation Time Slots</p>
          <div className="flex flex-wrap gap-2">
            {ALL_SLOTS.map((slot) => {
              const active = slots.includes(slot);
              return (
                <button
                  key={slot}
                  type="button"
                  aria-pressed={active}
                  onClick={() => toggleItem(slots, slot, setSlots)}
                  className={`rounded-lg border px-2.5 py-1.5 text-xs font-medium transition cursor-pointer ${
                    active
                      ? 'border-orbit-mint bg-orbit-mint text-orbit-navy font-semibold'
                      : 'border-orbit-border bg-orbit-navy/60 text-orbit-muted hover:text-orbit-ice'
                  }`}
                >
                  {slot}
                </button>
              );
            })}
          </div>
        </div>

        {feedback && (
          <p
            role="status"
            className={`text-xs ${feedback.type === 'ok' ? 'text-emerald-300' : 'text-red-300'}`}
          >
            {feedback.text}
          </p>
        )}

        <Button type="submit" size="sm" isLoading={saving}>
          Save Schedule
        </Button>
      </form>
    </section>
  );
}
