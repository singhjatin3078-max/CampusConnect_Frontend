import { useEffect } from "react";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import GroupChatPage from "./pages/GroupChatPage";
import LoginPage from "./pages/LoginPage";
import RegisterPage from "./pages/RegisterPage";

import ChatPage from "./pages/ChatPage";
import TeacherChatPage from "./pages/TeacherChatPage";

import StudentDashboard from "./pages/StudentDashboard";
import TeacherDashboard from "./pages/TeacherDashboard";

import ProfilePage from "./pages/ProfilePage";
import TeacherProfilePage from "./pages/TeacherProfilePage";

import NoticesPage from "./pages/NoticesPage";
import SendNoticePage from "./pages/SendNoticePage";

import MyGroupsPage from "./pages/MyGroupsPage";
import ManageGroupsPage from "./pages/ManageGroupsPage";
import StudentAssignmentsPage from "./pages/StudentAssignmentsPage";
import TeacherAssignmentsPage from "./pages/TeacherAssignmentsPage";
import TeacherViewSubmissionsPage from "./pages/TeacherViewSubmissionsPage";

import ProtectedRoute from "./components/ProtectedRoute";
import PdfViewerPage from "./pages/PdfViewerPage";
import MaterialsPage from "./pages/MaterialsPage";
import SettingsPage from "./pages/SettingsPage";
import TeacherAttendancePage from "./pages/TeacherAttendancePage";
import StudentAttendancePage from "./pages/StudentAttendancePage";
import MarkAttendancePage from "./pages/MarkAttendancePage";
import AIChat from "./components/AIChat";

function App() {
  useEffect(() => {
    const savedTheme = localStorage.getItem("theme") || "dark";
    if (savedTheme === "light") {
      document.body.classList.add("light-mode");
    } else {
      document.body.classList.remove("light-mode");
    }
  }, []);

  return (
    <BrowserRouter>
      <Routes>
        <Route
          path="/group-chat/:groupId"
          element={
            <ProtectedRoute>
              <GroupChatPage />
            </ProtectedRoute>
          }
        />

        {/* Public Routes */}
        <Route path="/" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />

        {/* Student Routes */}
        <Route
          path="/student-dashboard"
          element={
            <ProtectedRoute allowedRole="student">
              <StudentDashboard />
            </ProtectedRoute>
          }
        />

        <Route
          path="/chats"
          element={
            <ProtectedRoute allowedRole="student">
              <ChatPage />
            </ProtectedRoute>
          }
        />

        <Route
          path="/groups"
          element={
            <ProtectedRoute allowedRole="student">
              <MyGroupsPage />
            </ProtectedRoute>
          }
        />

        <Route
          path="/assignments"
          element={
            <ProtectedRoute allowedRole="student">
              <StudentAssignmentsPage />
            </ProtectedRoute>
          }
        />

        {/* Teacher Routes */}
        <Route
          path="/teacher-dashboard"
          element={
            <ProtectedRoute allowedRole="teacher">
              <TeacherDashboard />
            </ProtectedRoute>
          }
        />

        <Route
          path="/teacher-chats"
          element={
            <ProtectedRoute allowedRole="teacher">
              <TeacherChatPage />
            </ProtectedRoute>
          }
        />

        <Route
          path="/teacher-profile"
          element={
            <ProtectedRoute allowedRole="teacher">
              <TeacherProfilePage />
            </ProtectedRoute>
          }
        />

        <Route
          path="/send-notice"
          element={
            <ProtectedRoute allowedRole="teacher">
              <SendNoticePage />
            </ProtectedRoute>
          }
        />

        <Route
          path="/manage-groups"
          element={
            <ProtectedRoute allowedRole="teacher">
              <ManageGroupsPage />
            </ProtectedRoute>
          }
        />

        <Route
          path="/teacher-assignments"
          element={
            <ProtectedRoute allowedRole="teacher">
              <TeacherAssignmentsPage />
            </ProtectedRoute>
          }
        />

        <Route
          path="/teacher-assignments/:id/submissions"
          element={
            <ProtectedRoute allowedRole="teacher">
              <TeacherViewSubmissionsPage />
            </ProtectedRoute>
          }
        />

        {/* Common Routes */}
        <Route
          path="/profile"
          element={
            <ProtectedRoute>
              <ProfilePage />
            </ProtectedRoute>
          }
        />

        <Route
          path="/notices"
          element={
            <ProtectedRoute>
              <NoticesPage />
            </ProtectedRoute>
          }
        />

        <Route
          path="/pdf-viewer"
          element={
            <ProtectedRoute>
              <PdfViewerPage />
            </ProtectedRoute>
          }
        />

        <Route
          path="/materials"
          element={
            <ProtectedRoute>
              <MaterialsPage />
            </ProtectedRoute>
          }
        />

        <Route
          path="/settings"
          element={
            <ProtectedRoute>
              <SettingsPage />
            </ProtectedRoute>
          }
        />

        <Route
          path="/teacher-attendance"
          element={
            <ProtectedRoute allowedRole="teacher">
              <TeacherAttendancePage />
            </ProtectedRoute>
          }
        />

        <Route
          path="/student-attendance"
          element={
            <ProtectedRoute allowedRole="student">
              <StudentAttendancePage />
            </ProtectedRoute>
          }
        />

        <Route
          path="/attendance/mark/:sessionId"
          element={
            <ProtectedRoute allowedRole="student">
              <MarkAttendancePage />
            </ProtectedRoute>
          }
        />

        <Route
          path="/attendance/session/:sessionId"
          element={
            <ProtectedRoute allowedRole="student">
              <MarkAttendancePage />
            </ProtectedRoute>
          }
        />

      </Routes>
      <AIChat />
    </BrowserRouter>
  );
}

export default App;