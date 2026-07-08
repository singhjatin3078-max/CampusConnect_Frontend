import { Link, useNavigate } from "react-router-dom";
import { useState } from "react";
import axios from "axios";

function RegisterPage() {
  const navigate = useNavigate();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState("student");
  const [year, setYear] = useState("First Year");
  const [branch, setBranch] = useState("CSE");
  const [error, setError] = useState("");

  const handleRegister = async (e) => {
    e.preventDefault();

    try {
      if (!name || !email || !password) {
        setError("All fields are required");
        return;
      }

      await axios.post(
        "http://localhost:5000/api/auth/register",
        {
          name,
          email,
          password,
          role,
          branch: role === "student" ? branch : undefined,
          year: role === "student" ? year : undefined
        }
      );

      setError("");
      alert("Registered Successfully");
      navigate("/");
    } catch (error) {
      setError(
        error.response?.data?.message ||
        "Registration failed"
      );
    }
  };

  return (
    <div className="min-h-screen bg-[#0B1120] flex items-center justify-center px-4">
      <div className="bg-slate-900/60 backdrop-blur-xl border border-slate-800 shadow-2xl rounded-3xl max-w-5xl w-full grid md:grid-cols-2 overflow-hidden">
        {/* Left Form */}
        <div className="p-10 flex flex-col justify-center">
          <h1 className="text-4xl font-extrabold text-white mb-3 tracking-tight border-l-4 border-blue-500 pl-3">
            Create Account
          </h1>
          <p className="text-slate-400 mb-6">
            Join CampusConnect today
          </p>

          {error && (
            <p className="text-rose-400 mb-4">{error}</p>
          )}

          <input
            type="text"
            placeholder="Full Name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full border border-slate-700 bg-slate-800/50 text-white placeholder-slate-400 p-4 rounded-xl mb-4 outline-none focus:ring-2 focus:ring-blue-500 transition-all duration-300 shadow-inner shadow-black/20"
          />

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
            className="w-full border border-slate-700 bg-slate-800/50 text-white placeholder-slate-400 p-4 rounded-xl mb-4 outline-none focus:ring-2 focus:ring-blue-500 transition-all duration-300 shadow-inner shadow-black/20"
          />

          <div className="mb-4">
            <label className="block text-slate-400 text-xs font-semibold uppercase mb-1.5 ml-1">Account Role</label>
            <select
              value={role}
              onChange={(e) => setRole(e.target.value)}
              className="w-full border border-slate-700 bg-slate-800/50 text-white p-4 rounded-xl outline-none focus:ring-2 focus:ring-blue-500 transition-all duration-300 shadow-inner shadow-black/20"
            >
              <option value="student" className="bg-slate-800">Student</option>
              <option value="teacher" className="bg-slate-800">Teacher</option>
            </select>
          </div>

          {role === "student" && (
            <div className="grid grid-cols-2 gap-4 mb-6">
              <div>
                <label className="block text-slate-400 text-xs font-semibold uppercase mb-1.5 ml-1">Academic Year</label>
                <select
                  value={year}
                  onChange={(e) => setYear(e.target.value)}
                  className="w-full border border-slate-700 bg-slate-800/50 text-white p-4 rounded-xl outline-none focus:ring-2 focus:ring-blue-500 transition-all duration-300 shadow-inner shadow-black/20"
                >
                  <option value="First Year" className="bg-slate-800">First Year</option>
                  <option value="Second Year" className="bg-slate-800">Second Year</option>
                  <option value="Third Year" className="bg-slate-800">Third Year</option>
                  <option value="Fourth Year" className="bg-slate-800">Fourth Year</option>
                </select>
              </div>

              <div>
                <label className="block text-slate-400 text-xs font-semibold uppercase mb-1.5 ml-1">Branch</label>
                <select
                  value={branch}
                  onChange={(e) => setBranch(e.target.value)}
                  className="w-full border border-slate-700 bg-slate-800/50 text-white p-4 rounded-xl outline-none focus:ring-2 focus:ring-blue-500 transition-all duration-300 shadow-inner shadow-black/20"
                >
                  <option value="CSE" className="bg-slate-800">CSE</option>
                  <option value="ECE" className="bg-slate-800">ECE</option>
                  <option value="IT" className="bg-slate-800">IT</option>
                  <option value="AIML" className="bg-slate-800">AIML</option>
                  <option value="Other" className="bg-slate-800">Other</option>
                </select>
              </div>
            </div>
          )}

          <button
            onClick={handleRegister}
            className="bg-blue-600 hover:bg-blue-500 shadow-lg shadow-blue-600/30 hover:shadow-blue-500/50 transition-all duration-300 hover:-translate-y-0.5 text-white py-4 rounded-xl font-semibold"
          >
            Register
          </button>

          <p className="mt-5 text-sm text-slate-400">
            Already have an account?
            <Link to="/" className="text-blue-400 hover:text-blue-300 transition-colors ml-2 font-semibold">
              Login
            </Link>
          </p>
        </div>

        {/* Right Info pane */}
        <div className="hidden md:flex bg-gradient-to-br from-blue-900/20 to-slate-900/50 border-l border-slate-800/50 items-center justify-center p-10 relative overflow-hidden">
          <div className="absolute top-0 right-0 w-64 h-64 bg-blue-600/10 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2"></div>
          <div className="absolute bottom-0 left-0 w-64 h-64 bg-emerald-600/10 rounded-full blur-3xl translate-y-1/2 -translate-x-1/2"></div>

          <div className="text-center relative z-10">
            <h2 className="text-6xl mb-4">🎓</h2>
            <h2 className="text-3xl font-extrabold text-blue-400 mb-3 tracking-tight">
              CampusConnect
            </h2>
            <p className="text-slate-300 mt-3">
              Smart campus community platform
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default RegisterPage;