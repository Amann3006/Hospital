import { useContext, useMemo } from 'react';
import { DoctorContext, type DoctorContextValue } from '@/context/doctorContextObject';

export interface UseDoctorsReturn extends DoctorContextValue {
  specializations: string[];
  departments: string[];
}

export function useDoctors(): UseDoctorsReturn {
  const ctx = useContext(DoctorContext);
  if (!ctx) {
    throw new Error('useDoctors must be used inside a DoctorProvider');
  }

  // Derived filter options computed during render (never mirrored with useEffect)
  const specializations = useMemo(
    () => Array.from(new Set(ctx.doctors.map((d) => d.specialization))).sort(),
    [ctx.doctors],
  );

  const departments = useMemo(
    () => Array.from(new Set(ctx.doctors.map((d) => d.department))).sort(),
    [ctx.doctors],
  );

  return {
    ...ctx,
    specializations,
    departments,
  };
}
