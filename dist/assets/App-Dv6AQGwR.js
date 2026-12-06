var e=`import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppLayout } from './components/layout/AppLayout';
import { ErrorBoundary } from './components/ui/ErrorBoundary';
import { DataProvider, useData } from './context/DataContext';
import { ToastProvider } from './context/ToastContext';
import { ActivityLogPage } from './pages/admin/ActivityLogPage';
import { AdminAttendancePage } from './pages/admin/AdminAttendancePage';
import { AdminDashboard } from './pages/admin/AdminDashboard';
import { GroupDetailPage } from './pages/admin/GroupDetailPage';
import { GroupsPage } from './pages/admin/GroupsPage';
import { ReportsPage } from './pages/admin/ReportsPage';
import { SchedulePage } from './pages/admin/SchedulePage';
import { SettingsPage } from './pages/admin/SettingsPage';
import { StudentDetailPage } from './pages/admin/StudentDetailPage';
import { StudentsPage } from './pages/admin/StudentsPage';
import { TeacherDetailPage } from './pages/admin/TeacherDetailPage';
import { TeachersPage } from './pages/admin/TeachersPage';
import { LoginPage } from './pages/LoginPage';
import { TeacherDashboard } from './pages/teacher/TeacherDashboard';
import { TeacherGroupDetailPage } from './pages/teacher/TeacherGroupDetailPage';
import { TeacherGroupsPage } from './pages/teacher/TeacherGroupsPage';
import { TeacherReportsPage } from './pages/teacher/TeacherReportsPage';
import { TeacherSchedulePage } from './pages/teacher/TeacherSchedulePage';
import { TeacherStudentsPage } from './pages/teacher/TeacherStudentsPage';
import { Role } from './types';

const AuthLoadingScreen: React.FC = () => (
  <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
    <div className="flex flex-col items-center gap-3 text-center">
      <div className="w-10 h-10 rounded-full border-3 border-slate-200 border-t-[#0B1A33] animate-spin" />
      <p className="text-sm font-medium text-slate-600">Ma'lumotlar yuklanmoqda...</p>
    </div>
  </div>
);

const RequireAuth: React.FC<{ role?: Role; children: React.ReactNode }> = ({ role, children }) => {
  const { session, authLoading } = useData();
  if (authLoading) return <AuthLoadingScreen />;
  if (!session) {
    return <Navigate to="/login" replace />;
  }
  if (role && session.role !== role) {
    return <Navigate to={session.role === 'admin' ? '/admin' : '/teacher'} replace />;
  }
  return <>{children}</>;
};

const RootRedirect: React.FC = () => {
  const { session, authLoading } = useData();
  if (authLoading) return <AuthLoadingScreen />;
  if (!session) return <Navigate to="/login" replace />;
  return <Navigate to={session.role === 'admin' ? '/admin' : '/teacher'} replace />;
};

const LoginGuard: React.FC = () => {
  const { session, authLoading } = useData();
  if (authLoading) return <AuthLoadingScreen />;
  if (session) {
    return <Navigate to={session.role === 'admin' ? '/admin' : '/teacher'} replace />;
  }
  return <LoginPage />;
};

export default function App() {
  return (
    <ErrorBoundary>
      <ToastProvider>
        <DataProvider>
          <BrowserRouter>
            <Routes>
              <Route path="/" element={<RootRedirect />} />
              <Route path="/login" element={<LoginGuard />} />

              {/* Protected Admin Routes */}
              <Route
                path="/admin"
                element={
                  <RequireAuth role="admin">
                    <AppLayout />
                  </RequireAuth>
                }
              >
                <Route index element={<AdminDashboard />} />
                <Route path="teachers" element={<TeachersPage />} />
                <Route path="teachers/:id" element={<TeacherDetailPage />} />
                <Route path="groups" element={<GroupsPage />} />
                <Route path="groups/:id" element={<GroupDetailPage />} />
                <Route path="students" element={<StudentsPage />} />
                <Route path="students/:id" element={<StudentDetailPage />} />
                <Route path="attendance" element={<AdminAttendancePage />} />
                <Route path="schedule" element={<SchedulePage />} />
                <Route path="reports" element={<ReportsPage />} />
                <Route path="activity" element={<ActivityLogPage />} />
                <Route path="settings" element={<SettingsPage />} />
              </Route>

              {/* Protected Teacher Routes */}
              <Route
                path="/teacher"
                element={
                  <RequireAuth role="teacher">
                    <AppLayout />
                  </RequireAuth>
                }
              >
                <Route index element={<TeacherDashboard />} />
                <Route path="groups" element={<TeacherGroupsPage />} />
                <Route path="groups/:id" element={<TeacherGroupDetailPage />} />
                <Route path="students" element={<TeacherStudentsPage />} />
                <Route path="schedule" element={<TeacherSchedulePage />} />
                <Route path="reports" element={<TeacherReportsPage />} />
              </Route>

              <Route path="*" element={<RootRedirect />} />
            </Routes>
          </BrowserRouter>
        </DataProvider>
      </ToastProvider>
    </ErrorBoundary>
  );
}
`;export{e as default};