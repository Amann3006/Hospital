import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { ErrorBoundary } from '@/components/common/ErrorBoundary';
import { AppointmentProvider } from '@/context/AppointmentContext';
import { AuthProvider } from '@/context/AuthContext';
import { DoctorProvider } from '@/context/DoctorContext';
import { ProtectedRoute } from '@/features/authentication/ProtectedRoute';
import { PublicRoute } from '@/features/authentication/PublicRoute';
import { RoleBasedRoute } from '@/features/authentication/RoleBasedRoute';
import { RoleRedirect } from '@/features/authentication/RoleRedirect';
import { AdminDashboardPage } from '@/pages/AdminDashboardPage';
import { DoctorDashboardPage } from '@/pages/DoctorDashboardPage';
import { LoginPage } from '@/pages/LoginPage';
import { NotFoundPage } from '@/pages/NotFoundPage';
import { PatientDashboardPage } from '@/pages/PatientDashboardPage';
import { RegisterPage } from '@/pages/RegisterPage';

export function App() {
  return (
    <ErrorBoundary>
      <BrowserRouter>
        <AuthProvider>
          <AppointmentProvider>
            <DoctorProvider>
              <Routes>
                <Route path="/" element={<RoleRedirect />} />
                <Route
                  path="/login"
                  element={
                    <PublicRoute>
                      <LoginPage />
                    </PublicRoute>
                  }
                />
                <Route
                  path="/register"
                  element={
                    <PublicRoute>
                      <RegisterPage />
                    </PublicRoute>
                  }
                />

                <Route
                  path="/patient/*"
                  element={
                    <ProtectedRoute>
                      <RoleBasedRoute allowedRoles={['patient', 'admin']}>
                        <PatientDashboardPage />
                      </RoleBasedRoute>
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/doctor/*"
                  element={
                    <ProtectedRoute>
                      <RoleBasedRoute allowedRoles={['doctor', 'admin']}>
                        <DoctorDashboardPage />
                      </RoleBasedRoute>
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/admin/*"
                  element={
                    <ProtectedRoute>
                      <RoleBasedRoute allowedRoles={['admin']}>
                        <AdminDashboardPage />
                      </RoleBasedRoute>
                    </ProtectedRoute>
                  }
                />

                <Route path="*" element={<NotFoundPage />} />
              </Routes>
            </DoctorProvider>
          </AppointmentProvider>
        </AuthProvider>
      </BrowserRouter>
    </ErrorBoundary>
  );
}
