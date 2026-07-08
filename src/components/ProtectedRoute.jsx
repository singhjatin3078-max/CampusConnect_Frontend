import { Navigate, useLocation } from "react-router-dom";

function ProtectedRoute({ children, allowedRole }) {
  const token = localStorage.getItem("token");
  const role = localStorage.getItem("role");
  const location = useLocation();

  if (!token) {
    return <Navigate to="/" state={{ from: location }} replace />;
  }

  if (allowedRole && role !== allowedRole) {
    if (role === "teacher") {
      return <Navigate to="/teacher-dashboard" />;
    } else {
      return <Navigate to="/student-dashboard" />;
    }
  }

  return children;
}

export default ProtectedRoute;