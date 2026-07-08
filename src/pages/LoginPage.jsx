import { Link, useNavigate, useLocation } from "react-router-dom";
import { useState } from "react";
import axios from "axios";

function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  const handleLogin = async (e) => {
    e.preventDefault();

    try {
      if (!email || !password) {
        setError("All fields are required");
        return;
      }

      const res = await axios.post(
        "http://localhost:5000/api/auth/login",
        {
          email,
          password
        }
      );

      localStorage.setItem(
        "token",
        res.data.token
      );

      localStorage.setItem(
        "role",
        res.data.role
      );

      localStorage.setItem(
        "userEmail",
        res.data.email
      );

      localStorage.setItem(
        "userId",
        res.data.userId
      );

      localStorage.setItem(
  "userName",
  res.data.name
);

      localStorage.setItem(
        "branch",
        res.data.branch || ""
      );

      localStorage.setItem(
        "year",
        res.data.year || ""
      );

      setError("");

      const fromPath = location.state?.from
        ? `${location.state.from.pathname}${location.state.from.search || ""}`
        : (res.data.role === "teacher" ? "/teacher-dashboard" : "/student-dashboard");

      navigate(fromPath, { replace: true });

    } catch (error) {
      setError(
        error.response?.data?.message || "Login failed"
      );
    }
  };

  return (
    <div className="min-h-screen bg-[#0B1120] flex items-center justify-center px-4">

      <div className="bg-slate-900/60 backdrop-blur-xl border border-slate-800 shadow-2xl rounded-3xl overflow-hidden max-w-5xl w-full grid md:grid-cols-2">

        {/* LEFT SIDE */}
        <div className="p-10 flex flex-col justify-center">

          <h1 className="text-4xl font-extrabold text-white mb-3 tracking-tight border-l-4 border-blue-500 pl-3">
            Welcome Back
          </h1>

          <p className="text-slate-400 mb-8">
            Login to CampusConnect
          </p>

          {error && (
            <p className="text-rose-400 mb-4 font-medium">
              {error}
            </p>
          )}

          <input
            type="email"
            placeholder="Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full border border-slate-700 bg-slate-800/50 text-white placeholder-slate-400 p-4 rounded-xl mb-4 outline-none focus:ring-2 focus:ring-blue-500 transition-all duration-300 shadow-inner shadow-black/20"
          />

          <input
            type="password"
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full border border-slate-700 bg-slate-800/50 text-white placeholder-slate-400 p-4 rounded-xl mb-6 outline-none focus:ring-2 focus:ring-blue-500 transition-all duration-300 shadow-inner shadow-black/20"
          />

          <button
            onClick={handleLogin}
            className="bg-blue-600 hover:bg-blue-500 shadow-lg shadow-blue-600/30 hover:shadow-blue-500/50 transition-all duration-300 hover:-translate-y-0.5 text-white py-4 rounded-xl font-semibold"
          >
            Log In
          </button>

          <p className="mt-6 text-slate-400 text-sm">
            Don’t have an account?
            <Link to="/register" className="text-blue-400 hover:text-blue-300 transition-colors ml-2 font-semibold">
              Register
            </Link>
          </p>

        </div>

        {/* RIGHT SIDE */}
        <div className="hidden md:flex bg-gradient-to-br from-blue-900/20 to-slate-900/50 border-l border-slate-800/50 items-center justify-center p-10 relative overflow-hidden">
          
          {/* Decorative blur elements */}
          <div className="absolute top-0 right-0 w-64 h-64 bg-blue-600/10 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2"></div>
          <div className="absolute bottom-0 left-0 w-64 h-64 bg-indigo-600/10 rounded-full blur-3xl translate-y-1/2 -translate-x-1/2"></div>

          <div className="text-center relative z-10">
            <h2 className="text-6xl mb-4">🎓</h2>

            <h2 className="text-3xl font-extrabold text-blue-400 mb-3 tracking-tight">
              CampusConnect
            </h2>

            <p className="text-slate-300">
              Private Campus Communication Platform
            </p>

            <p className="mt-6 text-sm text-slate-500 font-medium">
              Connect Students • Teachers • Notices
            </p>
          </div>

        </div>

      </div>

    </div>
  );
}

export default LoginPage;