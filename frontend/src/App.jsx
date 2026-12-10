import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import Navbar from "./components/Navbar";
import RoleGuard from "./components/RoleGuard";
import { getStoredUser } from "./api/client";

import Login from "./pages/Login";
import Signup from "./pages/Signup";
import StudentDashboard from "./pages/StudentDashboard";
import ProfessorDashboard from "./pages/ProfessorDashboard";
import AssignmentCreate from "./pages/AssignmentCreate";
import AssignmentDetail from "./pages/AssignmentDetail";
import QuestionDetail from "./pages/QuestionDetail";
import FlaggedStudents from "./pages/FlaggedStudents";
import DiffViewer from "./pages/DiffViewer";

function Home() {
  const user = getStoredUser();
  if (!user) return <Navigate to="/login" replace />;
  const isStaff = user.role === "professor" || user.role === "ta";
  return <Navigate to={isStaff ? "/professor/dashboard" : "/student/dashboard"} replace />;
}

export default function App() {
  return (
    <BrowserRouter>
      <Navbar />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<Login />} />
        <Route path="/signup" element={<Signup />} />

        <Route
          path="/student/dashboard"
          element={<RoleGuard allow={["student"]}><StudentDashboard /></RoleGuard>}
        />

        <Route
          path="/professor/dashboard"
          element={<RoleGuard allow={["professor", "ta"]}><ProfessorDashboard /></RoleGuard>}
        />
        <Route
          path="/professor/assignments/new"
          element={<RoleGuard allow={["professor", "ta"]}><AssignmentCreate /></RoleGuard>}
        />
        <Route
          path="/professor/flags"
          element={<RoleGuard allow={["professor", "ta"]}><FlaggedStudents /></RoleGuard>}
        />
        <Route
          path="/professor/flags/diff"
          element={<RoleGuard allow={["professor", "ta"]}><DiffViewer /></RoleGuard>}
        />

        {/* Shared between roles — the pages themselves branch on role. */}
        <Route
          path="/assignments/:assignmentId"
          element={<RoleGuard><AssignmentDetail /></RoleGuard>}
        />
        <Route
          path="/assignments/:assignmentId/questions/:questionId"
          element={<RoleGuard><QuestionDetail /></RoleGuard>}
        />

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
