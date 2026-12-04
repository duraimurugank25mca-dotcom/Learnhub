import React from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import { ThemeProvider } from "./context/ThemeContext";
import { ToastProvider } from "./context/ToastContext";
import { ProtectedRoute } from "./components/auth/ProtectedRoute";

import { LandingPage } from "./pages/public/LandingPage";
import { CollegeSelectPage } from "./pages/auth/CollegeSelectPage";
import { LoginTypePage } from "./pages/auth/LoginTypePage";
import { LoginPage } from "./pages/auth/LoginPage";
import { FirstLoginPasswordPage } from "./pages/auth/FirstLoginPasswordPage";

import { AdminDashboardPage } from "./pages/admin/AdminDashboardPage";
import { CollegesPage } from "./pages/admin/CollegesPage";
import { SuperAdminAdminsPage } from "./pages/admin/SuperAdminAdminsPage";
import { AuditLogsPage } from "./pages/admin/AuditLogsPage";
import { StudentsPage } from "./pages/admin/StudentsPage";
import { AdminCoursesPage } from "./pages/admin/AdminCoursesPage";
import { AdminCategoriesPage } from "./pages/admin/AdminCategoriesPage";
import { AdminSectionsPage } from "./pages/admin/AdminSectionsPage";
import { AdminLessonsPage } from "./pages/admin/AdminLessonsPage";
import { AdminTestsPage } from "./pages/admin/AdminTestsPage";
import { AdminQuestionsPage } from "./pages/admin/AdminQuestionsPage";
import { AdminResumeTemplatesPage } from "./pages/admin/AdminResumeTemplatesPage";
import { AdminReportsPage, AdminTestResultsPage } from "./pages/admin/AdminResultsReportsPage";

import { StudentDashboardPage } from "./pages/student/StudentDashboardPage";
import { CourseDetailPage } from "./pages/student/CourseDetailPage";
import { MyCoursesPage } from "./pages/student/MyCoursesPage";
import { CoursePlayerPage } from "./pages/student/CoursePlayerPage";
import { ResumeBuilderPage } from "./pages/student/ResumeBuilderPage";
import { OnlineTestsPage } from "./pages/student/OnlineTestsPage";
import { TestRunnerPage } from "./pages/student/TestRunnerPage";
import { TestResultsPage } from "./pages/student/TestResultsPage";
import { TestResultDetailPage } from "./pages/student/TestResultDetailPage";
import { CertificatesPage } from "./pages/student/CertificatesPage";

import { ProfileSettingsPage } from "./pages/shared/ProfileSettingsPage";

export const App: React.FC = () => {
  return (
    <ThemeProvider>
      <BrowserRouter>
        <ToastProvider>
          <AuthProvider>
            <Routes>
              {/* Public & Individual Login Flows */}
              <Route path="/" element={<LandingPage />} />
              <Route path="/select-college" element={<CollegeSelectPage />} />
              <Route path="/login-type" element={<LoginTypePage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/superadmin" element={<LoginPage defaultLoginType="superadmin" />} />
              <Route path="/superadmin/login" element={<LoginPage defaultLoginType="superadmin" />} />
              <Route path="/admin" element={<LoginPage defaultLoginType="admin" />} />
              <Route path="/admin/login" element={<LoginPage defaultLoginType="admin" />} />
              <Route
                path="/change-password"
                element={
                  <ProtectedRoute allowedRole={["SUPER_ADMIN", "ADMIN", "STUDENT"]}>
                    <FirstLoginPasswordPage />
                  </ProtectedRoute>
                }
              />

              {/* Super Admin Routes */}
              <Route
                path="/superadmin/dashboard"
                element={<ProtectedRoute allowedRole="SUPER_ADMIN"><AdminDashboardPage /></ProtectedRoute>}
              />
              <Route
                path="/superadmin/colleges"
                element={<ProtectedRoute allowedRole="SUPER_ADMIN"><CollegesPage /></ProtectedRoute>}
              />
              <Route
                path="/superadmin/admins"
                element={<ProtectedRoute allowedRole="SUPER_ADMIN"><SuperAdminAdminsPage /></ProtectedRoute>}
              />
              <Route
                path="/superadmin/students"
                element={<ProtectedRoute allowedRole="SUPER_ADMIN"><StudentsPage /></ProtectedRoute>}
              />
              <Route
                path="/superadmin/courses"
                element={<ProtectedRoute allowedRole="SUPER_ADMIN"><AdminCoursesPage /></ProtectedRoute>}
              />
              <Route
                path="/superadmin/categories"
                element={<ProtectedRoute allowedRole="SUPER_ADMIN"><AdminCategoriesPage /></ProtectedRoute>}
              />
              <Route
                path="/superadmin/sections"
                element={<ProtectedRoute allowedRole="SUPER_ADMIN"><AdminSectionsPage /></ProtectedRoute>}
              />
              <Route
                path="/superadmin/lessons"
                element={<ProtectedRoute allowedRole="SUPER_ADMIN"><AdminLessonsPage /></ProtectedRoute>}
              />
              <Route
                path="/superadmin/tests"
                element={<ProtectedRoute allowedRole="SUPER_ADMIN"><AdminTestsPage /></ProtectedRoute>}
              />
              <Route
                path="/superadmin/questions"
                element={<ProtectedRoute allowedRole="SUPER_ADMIN"><AdminQuestionsPage /></ProtectedRoute>}
              />
              <Route
                path="/superadmin/resume-templates"
                element={<ProtectedRoute allowedRole="SUPER_ADMIN"><AdminResumeTemplatesPage /></ProtectedRoute>}
              />
              <Route
                path="/superadmin/test-results"
                element={<ProtectedRoute allowedRole="SUPER_ADMIN"><AdminTestResultsPage /></ProtectedRoute>}
              />
              <Route
                path="/superadmin/reports"
                element={<ProtectedRoute allowedRole="SUPER_ADMIN"><AdminReportsPage /></ProtectedRoute>}
              />
              <Route
                path="/superadmin/audit-logs"
                element={<ProtectedRoute allowedRole="SUPER_ADMIN"><AuditLogsPage /></ProtectedRoute>}
              />
              <Route
                path="/superadmin/settings"
                element={<ProtectedRoute allowedRole="SUPER_ADMIN"><ProfileSettingsPage title="Platform Settings" /></ProtectedRoute>}
              />

              {/* Admin Routes (Permission-Driven) */}
              <Route
                path="/admin/dashboard"
                element={
                  <ProtectedRoute allowedRole={["SUPER_ADMIN", "ADMIN"]} requiredPermission="dashboard.view">
                    <AdminDashboardPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/colleges"
                element={
                  <ProtectedRoute allowedRole="SUPER_ADMIN">
                    <CollegesPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/students"
                element={
                  <ProtectedRoute allowedRole={["SUPER_ADMIN", "ADMIN"]} requiredPermission="students.view">
                    <StudentsPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/courses"
                element={
                  <ProtectedRoute allowedRole={["SUPER_ADMIN", "ADMIN"]} requiredPermission="courses.create">
                    <AdminCoursesPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/categories"
                element={
                  <ProtectedRoute allowedRole={["SUPER_ADMIN", "ADMIN"]} requiredPermission="courses.create">
                    <AdminCategoriesPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/sections"
                element={
                  <ProtectedRoute allowedRole={["SUPER_ADMIN", "ADMIN"]} requiredPermission="lessons.create">
                    <AdminSectionsPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/lessons"
                element={
                  <ProtectedRoute allowedRole={["SUPER_ADMIN", "ADMIN"]} requiredPermission="lessons.create">
                    <AdminLessonsPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/tests"
                element={
                  <ProtectedRoute allowedRole={["SUPER_ADMIN", "ADMIN"]} requiredPermission="tests.create">
                    <AdminTestsPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/questions"
                element={
                  <ProtectedRoute allowedRole={["SUPER_ADMIN", "ADMIN"]} requiredPermission="tests.create">
                    <AdminQuestionsPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/resume-templates"
                element={
                  <ProtectedRoute allowedRole={["SUPER_ADMIN", "ADMIN"]}>
                    <AdminResumeTemplatesPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/test-results"
                element={
                  <ProtectedRoute allowedRole={["SUPER_ADMIN", "ADMIN"]} requiredPermission="reports.view">
                    <AdminTestResultsPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/reports"
                element={
                  <ProtectedRoute allowedRole={["SUPER_ADMIN", "ADMIN"]} requiredPermission="reports.view">
                    <AdminReportsPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/settings"
                element={
                  <ProtectedRoute allowedRole={["SUPER_ADMIN", "ADMIN"]}>
                    <ProfileSettingsPage title="Admin Settings" />
                  </ProtectedRoute>
                }
              />

              {/* Student Routes */}
              <Route
                path="/student/dashboard"
                element={<ProtectedRoute allowedRole="STUDENT"><StudentDashboardPage /></ProtectedRoute>}
              />
              <Route
                path="/student/courses/:courseId"
                element={<ProtectedRoute allowedRole="STUDENT"><CourseDetailPage /></ProtectedRoute>}
              />
              <Route
                path="/student/my-courses"
                element={<ProtectedRoute allowedRole="STUDENT"><MyCoursesPage /></ProtectedRoute>}
              />
              <Route
                path="/student/learn/:courseId"
                element={<ProtectedRoute allowedRole="STUDENT"><CoursePlayerPage /></ProtectedRoute>}
              />
              <Route
                path="/student/resume-builder"
                element={<ProtectedRoute allowedRole="STUDENT"><ResumeBuilderPage /></ProtectedRoute>}
              />
              <Route
                path="/student/resumes"
                element={<Navigate to="/student/resume-builder" replace />}
              />
              <Route
                path="/student/tests"
                element={<ProtectedRoute allowedRole="STUDENT"><OnlineTestsPage /></ProtectedRoute>}
              />
              <Route
                path="/student/tests/:testId/take"
                element={<ProtectedRoute allowedRole="STUDENT"><TestRunnerPage /></ProtectedRoute>}
              />
              <Route
                path="/student/results"
                element={<ProtectedRoute allowedRole="STUDENT"><TestResultsPage /></ProtectedRoute>}
              />
              <Route
                path="/student/results/:attemptId"
                element={<ProtectedRoute allowedRole="STUDENT"><TestResultDetailPage /></ProtectedRoute>}
              />
              <Route
                path="/student/certificates"
                element={<ProtectedRoute allowedRole="STUDENT"><CertificatesPage /></ProtectedRoute>}
              />
              <Route
                path="/student/profile"
                element={<ProtectedRoute allowedRole="STUDENT"><ProfileSettingsPage title="My Profile" /></ProtectedRoute>}
              />
              <Route
                path="/student/settings"
                element={<ProtectedRoute allowedRole="STUDENT"><ProfileSettingsPage title="Settings" /></ProtectedRoute>}
              />

              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </AuthProvider>
        </ToastProvider>
      </BrowserRouter>
    </ThemeProvider>
  );
};

export default App;
