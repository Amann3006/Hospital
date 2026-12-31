import { useState } from 'react';
import type { AppointmentStatus } from '@/types/appointment';

export type StatusFilter = 'all' | AppointmentStatus;

export function useDashboardFilters(initialStatus: StatusFilter = 'all') {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>(initialStatus);

  const resetFilters = () => {
    setSearchQuery('');
    setStatusFilter('all');
  };

  return {
    searchQuery,
    setSearchQuery,
    statusFilter,
    setStatusFilter,
    resetFilters,
  };
}
