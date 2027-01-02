import { Award, CalendarPlus, Stethoscope } from 'lucide-react';
import { Button } from '@/components/common/Button';
import { EmptyState } from '@/components/common/EmptyState';
import type { Doctor } from '@/types/doctor';
import { formatCurrency } from '@/utils/formatters';

export interface DoctorDiscoveryPanelProps {
  doctors: Doctor[];
  specializations?: string[];
  selectedSpecialization?: string;
  onSelectSpecialization?: (specialization: string) => void;
  onResetFilters?: () => void;
  onBookDoctor: (doctorId: string) => void;
}

export function DoctorDiscoveryPanel({
  doctors,
  specializations = [],
  selectedSpecialization = '',
  onSelectSpecialization,
  onResetFilters,
  onBookDoctor,
}: DoctorDiscoveryPanelProps) {
  return (
    <section
      id="doctors"
      className="space-y-4 rounded-2xl border border-orbit-border/80 bg-orbit-surface/85 p-5 shadow-lg shadow-black/20"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-semibold text-orbit-ice">Find a Doctor</h2>
          <p className="text-xs text-orbit-muted">
            Discover specialists currently accepting consultations
          </p>
        </div>
        <span className="rounded-full border border-orbit-mint/30 bg-orbit-mint/10 px-2.5 py-0.5 text-xs font-medium text-orbit-mint-soft">
          {doctors.length} available
        </span>
      </div>

      {specializations.length > 0 && onSelectSpecialization && (
        <div
          className="flex flex-wrap gap-2"
          role="group"
          aria-label="Filter doctors by specialization"
        >
          <button
            type="button"
            aria-pressed={selectedSpecialization === ''}
            onClick={() => onSelectSpecialization('')}
            className={`rounded-full border px-3 py-1 text-xs font-medium transition cursor-pointer ${
              selectedSpecialization === ''
                ? 'border-orbit-mint bg-orbit-mint/15 text-orbit-mint-soft'
                : 'border-orbit-border bg-orbit-navy/60 text-orbit-muted hover:text-orbit-ice'
            }`}
          >
            All Specializations
          </button>
          {specializations.map((spec) => {
            const active = selectedSpecialization === spec;
            return (
              <button
                key={spec}
                type="button"
                aria-pressed={active}
                onClick={() => onSelectSpecialization(active ? '' : spec)}
                className={`rounded-full border px-3 py-1 text-xs font-medium transition cursor-pointer ${
                  active
                    ? 'border-orbit-mint bg-orbit-mint/15 text-orbit-mint-soft'
                    : 'border-orbit-border bg-orbit-navy/60 text-orbit-muted hover:text-orbit-ice'
                }`}
              >
                {spec}
              </button>
            );
          })}
        </div>
      )}

      {doctors.length === 0 ? (
        <EmptyState
          title="No doctors match your search"
          description="Clear the search bar or specialization filter to see all available specialists."
          icon={<Stethoscope className="h-5 w-5" aria-hidden="true" />}
          action={
            onResetFilters ? (
              <Button size="sm" variant="secondary" onClick={onResetFilters}>
                Clear filters
              </Button>
            ) : undefined
          }
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {doctors.map((doctor) => (
            <article
              key={doctor._id}
              className="flex flex-col justify-between rounded-2xl border border-orbit-border/75 bg-orbit-navy/55 p-4 transition hover:border-orbit-mint/45"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-semibold text-orbit-ice">{doctor.name}</h3>
                    <p className="text-xs font-medium text-orbit-mint-soft">
                      {doctor.specialization}
                    </p>
                  </div>
                  <span className="rounded-lg bg-orbit-elevated px-2 py-0.5 text-[11px] text-orbit-muted">
                    {doctor.department}
                  </span>
                </div>

                <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-orbit-muted">
                  {doctor.bio || `${doctor.experienceYears} years of clinical practice.`}
                </p>

                <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-orbit-muted">
                  <span className="inline-flex items-center gap-1">
                    <Award className="h-3.5 w-3.5 text-orbit-mint" aria-hidden="true" />
                    {doctor.experienceYears} yrs exp
                  </span>
                  <span className="font-semibold text-orbit-ice">
                    {formatCurrency(doctor.consultationFee)}
                  </span>
                </div>
              </div>

              <Button size="sm" className="mt-4 w-full" onClick={() => onBookDoctor(doctor._id)}>
                <CalendarPlus className="h-3.5 w-3.5" aria-hidden="true" />
                Book Slot
              </Button>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
