import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import Navbar from "./components/Navbar";
import RoleGuard from "./components/RoleGuard";

import Landing from "./pages/Landing";
import Login from "./pages/Login";
import Signup from "./pages/Signup";
import StudentDashboard from "./pages/StudentDashboard";
import ProfessorDashboard from "./pages/ProfessorDashboard";
import NewAssignment from "./pages/NewAssignment";
import AssignmentDetail from "./pages/AssignmentDetail";
import QuestionDetail from "./pages/QuestionDetail";
import Flags from "./pages/Flags";
import FlagDiff from "./pages/FlagDiff";
import StudentStats from "./pages/StudentStats";
import Rankings from "./pages/Rankings";
import StudentAttendance from "./pages/StudentAttendance";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 60000,
    },
  },
});

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <Navbar>
          <Routes>
            <Route path="/" element={<Landing />} />
            <Route path="/login" element={<Login />} />
            <Route path="/signup" element={<Signup />} />

            <Route
              path="/student/dashboard"
              element={<RoleGuard allow={["student"]}><StudentDashboard /></RoleGuard>}
            />
            <Route
              path="/student/stats"
              element={<RoleGuard allow={["student"]}><StudentStats /></RoleGuard>}
            />
            <Route
              path="/student/attendance"
              element={<RoleGuard allow={["student"]}><StudentAttendance /></RoleGuard>}
            />

            <Route
              path="/professor/dashboard"
              element={<RoleGuard allow={["professor", "ta"]}><ProfessorDashboard /></RoleGuard>}
            />
            <Route
              path="/professor/assignments/new"
              element={<RoleGuard allow={["professor", "ta"]}><NewAssignment /></RoleGuard>}
            />
            <Route
              path="/professor/flags"
              element={<RoleGuard allow={["professor", "ta"]}><Flags /></RoleGuard>}
            />
            <Route
              path="/professor/flags/diff"
              element={<RoleGuard allow={["professor", "ta"]}><FlagDiff /></RoleGuard>}
            />

            <Route
              path="/rankings"
              element={<RoleGuard><Rankings /></RoleGuard>}
            />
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
        </Navbar>
      </BrowserRouter>
    </QueryClientProvider>
  );
}
