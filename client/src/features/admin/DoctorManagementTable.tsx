import { Plus } from 'lucide-react';
import { Button } from '@/components/common/Button';
import { DataTable, type TableColumn } from '@/components/dashboard/DataTable';
import type { Doctor } from '@/types/doctor';
import { formatCurrency } from '@/utils/formatters';

export interface DoctorManagementTableProps {
  doctors: Doctor[];
  busyId?: string | null;
  onToggleAvailability: (doctor: Doctor) => void;
  onAddDoctor: () => void;
}

export function DoctorManagementTable({
  doctors,
  busyId,
  onToggleAvailability,
  onAddDoctor,
}: DoctorManagementTableProps) {
  const columns: TableColumn<Doctor>[] = [
    {
      key: 'name',
      header: 'Doctor',
      isRowHeader: true,
      render: (doc) => (
        <div>
          <p className="font-medium text-orbit-ice">{doc.name}</p>
          <p className="text-xs font-normal text-orbit-muted">{doc.email}</p>
        </div>
      ),
    },
    { key: 'dept', header: 'Department', render: (doc) => doc.department },
    { key: 'exp', header: 'Experience', render: (doc) => `${doc.experienceYears} yrs` },
    { key: 'fee', header: 'Fee', render: (doc) => formatCurrency(doc.consultationFee) },
    {
      key: 'status',
      header: 'Availability',
      render: (doc) => (
        <span
          className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-medium ${
            doc.isAvailable
              ? 'border-orbit-mint/35 bg-orbit-mint/12 text-orbit-mint-soft'
              : 'border-orbit-border bg-orbit-navy text-orbit-muted'
          }`}
        >
          {doc.isAvailable ? 'Active' : 'Paused'}
        </span>
      ),
    },
    {
      key: 'action',
      header: 'Action',
      render: (doc) => (
        <Button
          size="sm"
          variant={doc.isAvailable ? 'secondary' : 'primary'}
          isLoading={busyId === doc._id}
          onClick={() => onToggleAvailability(doc)}
        >
          {doc.isAvailable ? 'Pause' : 'Activate'}
        </Button>
      ),
    },
  ];

  return (
    <section id="doctors" className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-orbit-ice">Doctor Management</h2>
          <p className="text-xs text-orbit-muted">
            Add clinicians or pause/resume booking availability
          </p>
        </div>
        <Button size="sm" onClick={onAddDoctor}>
          <Plus className="h-4 w-4" aria-hidden="true" />
          Add Doctor
        </Button>
      </div>
      <DataTable
        caption="Hospital doctors directory and availability controls"
        columns={columns}
        rows={doctors}
        rowKey={(d) => d._id}
        emptyTitle="No doctors found"
        emptyDescription="Add a doctor profile to start accepting bookings."
      />
    </section>
  );
}
