import { DataTable, type TableColumn } from '@/components/dashboard/DataTable';
import type { PatientProfileSummary } from '@/types/dashboard';

export function PatientOverviewTable({ patients }: { patients: PatientProfileSummary[] }) {
  const columns: TableColumn<PatientProfileSummary>[] = [
    {
      key: 'name',
      header: 'Patient',
      isRowHeader: true,
      render: (pat) => {
        const user = typeof pat.userId === 'object' ? pat.userId : null;
        return (
          <div>
            <p className="font-medium text-orbit-ice">{user?.name ?? 'Registered Patient'}</p>
            <p className="text-xs font-normal text-orbit-muted">{user?.email ?? '—'}</p>
          </div>
        );
      },
    },
    { key: 'age', header: 'Age', render: (pat) => `${pat.age} yrs` },
    {
      key: 'gender',
      header: 'Gender',
      render: (pat) => <span className="capitalize">{pat.gender}</span>,
    },
    { key: 'blood', header: 'Blood Group', render: (pat) => pat.bloodGroup ?? '—' },
    { key: 'phone', header: 'Phone', render: (pat) => pat.phone },
  ];

  return (
    <section id="patients" className="space-y-3">
      <div>
        <h2 className="text-base font-semibold text-orbit-ice">Patient Profiles</h2>
        <p className="text-xs text-orbit-muted">
          Registered patient records linked via the Patient Mongoose schema
        </p>
      </div>
      <DataTable
        caption="Registered hospital patient profiles"
        columns={columns}
        rows={patients}
        rowKey={(p) => p._id}
        emptyTitle="No patient profiles yet"
        emptyDescription="Clinical patient profiles appear here once created."
      />
    </section>
  );
}
