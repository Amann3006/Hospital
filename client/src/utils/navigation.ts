import {
  Activity,
  Building2,
  Calendar,
  CalendarClock,
  ClipboardList,
  LayoutDashboard,
  Search,
  Stethoscope,
  Users,
  type LucideIcon,
} from 'lucide-react';
import type { UserRole } from '@/types/auth';

export interface NavItem {
  id: string;
  label: string;
  to: string;
  icon: LucideIcon;
}

export const ROLE_NAV_ITEMS: Record<UserRole, NavItem[]> = {
  patient: [
    { id: 'overview', label: 'Overview', to: '/patient#overview', icon: LayoutDashboard },
    { id: 'appointments', label: 'My Appointments', to: '/patient#appointments', icon: Calendar },
    { id: 'doctors', label: 'Find a Doctor', to: '/patient#doctors', icon: Search },
    { id: 'timeline', label: 'Care Timeline', to: '/patient#timeline', icon: Activity },
  ],
  doctor: [
    { id: 'overview', label: "Today's Schedule", to: '/doctor#overview', icon: LayoutDashboard },
    {
      id: 'consultations',
      label: 'Consultations',
      to: '/doctor#consultations',
      icon: ClipboardList,
    },
    { id: 'availability', label: 'Availability', to: '/doctor#availability', icon: CalendarClock },
    { id: 'activity', label: 'Daily Activity', to: '/doctor#activity', icon: Activity },
  ],
  admin: [
    { id: 'overview', label: 'Hospital Overview', to: '/admin#overview', icon: LayoutDashboard },
    { id: 'departments', label: 'Departments', to: '/admin#departments', icon: Building2 },
    { id: 'doctors', label: 'Doctors', to: '/admin#doctors', icon: Stethoscope },
    { id: 'patients', label: 'Patients', to: '/admin#patients', icon: Users },
    { id: 'appointments', label: 'Monitoring', to: '/admin#appointments', icon: Calendar },
  ],
};

export const ROLE_LABELS: Record<UserRole, string> = {
  patient: 'Patient Portal',
  doctor: 'Doctor Workspace',
  admin: 'Admin Command',
};

export const ROLE_HOME_PATH: Record<UserRole, string> = {
  patient: '/patient',
  doctor: '/doctor',
  admin: '/admin',
};
