import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Calendar } from 'lucide-react';
import { describe, expect, it, vi } from 'vitest';
import { DataTable } from '@/components/dashboard/DataTable';
import { StatisticsGrid } from '@/components/dashboard/StatisticsGrid';
import { EmptyState } from '@/components/common/EmptyState';
import { StatusBadge } from '@/components/common/StatusBadge';
import { Sidebar } from '@/components/layout/Sidebar';
import { MemoryRouter } from 'react-router-dom';

describe('Reusable dashboard & layout components', () => {
  it('renders StatisticsGrid cards and StatusBadge states accurately', () => {
    render(
      <>
        <StatisticsGrid
          stats={[{ id: 'u', label: 'Upcoming Visits', value: 4, hint: 'Active', icon: Calendar }]}
        />
        <StatusBadge status="confirmed" />
        <StatusBadge status="cancelled" />
      </>,
    );

    expect(screen.getByText('Upcoming Visits')).toBeInTheDocument();
    expect(screen.getByText('4')).toBeInTheDocument();
    expect(screen.getByText('Confirmed')).toBeInTheDocument();
    expect(screen.getByText('Cancelled')).toBeInTheDocument();
  });

  it('renders DataTable with accessible region and EmptyState fallback when empty', () => {
    const columns = [
      {
        key: 'name',
        header: 'Doctor',
        isRowHeader: true,
        render: (r: { id: string; name: string }) => r.name,
      },
    ];

    const { rerender } = render(
      <DataTable caption="Doctors table" columns={columns} rows={[]} rowKey={(r) => r.id} />,
    );
    expect(screen.getByText('No records found')).toBeInTheDocument();

    rerender(
      <DataTable
        caption="Doctors table"
        columns={columns}
        rows={[{ id: '1', name: 'Dr. Ananya Rao' }]}
        rowKey={(r) => r.id}
      />,
    );
    expect(screen.getByRole('region', { name: 'Doctors table' })).toBeInTheDocument();
    expect(screen.getByRole('rowheader', { name: 'Dr. Ananya Rao' })).toBeInTheDocument();
  });

  it('renders distinct role-based navigation links and triggers callbacks in Sidebar', async () => {
    const user = userEvent.setup();
    const onSelect = vi.fn();
    const onLogout = vi.fn();

    const { rerender } = render(
      <MemoryRouter>
        <Sidebar
          role="patient"
          activeSection="overview"
          onSelectSection={onSelect}
          onLogout={onLogout}
        />
      </MemoryRouter>,
    );

    expect(screen.getByText('Patient Portal')).toBeInTheDocument();
    expect(screen.getByText('Find a Doctor')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Find a Doctor' }));
    expect(onSelect).toHaveBeenCalledWith('doctors');

    rerender(
      <MemoryRouter>
        <Sidebar
          role="admin"
          activeSection="overview"
          onSelectSection={onSelect}
          onLogout={onLogout}
        />
      </MemoryRouter>,
    );
    expect(screen.getByText('Admin Command')).toBeInTheDocument();
    expect(screen.getByText('Departments')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Sign Out' }));
    expect(onLogout).toHaveBeenCalledOnce();
  });

  it('renders EmptyState title and optional action button', () => {
    render(
      <EmptyState
        title="Nothing scheduled"
        description="Book your first visit."
        action={<button type="button">Book Now</button>}
      />,
    );
    expect(screen.getByText('Nothing scheduled')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Book Now' })).toBeInTheDocument();
  });
});
