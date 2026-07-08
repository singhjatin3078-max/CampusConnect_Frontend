import Sidebar from "../components/Sidebar";
import { useState, useEffect } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";

function StudentAttendancePage() {
  const navigate = useNavigate();
  const [stats, setStats] = useState({});
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchStudentAttendance();
  }, []);

  const fetchStudentAttendance = async () => {
    try {
      const token = localStorage.getItem("token");
      const res = await axios.get("http://localhost:5000/api/attendance/student/analytics", {
        headers: { Authorization: `Bearer ${token}` }
      });
      setStats(res.data.subjectStats);
      setHistory(res.data.history);
    } catch (err) {
      console.error("Failed to fetch student attendance stats:", err);
    } finally {
      setLoading(false);
    }
  };

  const getPercentageColor = (pct) => {
    if (pct >= 85) return "text-emerald-400 border-emerald-500/20 bg-emerald-500/5";
    if (pct >= 75) return "text-yellow-400 border-yellow-500/20 bg-yellow-500/5";
    return "text-rose-450 border-rose-500/20 bg-rose-500/5";
  };

  return (
    <div className="min-h-screen bg-[#0B1120] flex flex-col lg:flex-row text-white">
      <Sidebar role="student" active="Attendance" />

      <div className="flex-1 p-8 overflow-y-auto">
        {/* Back Button */}
        <div className="mb-6 max-w-7xl mx-auto">
          <button
            onClick={() => navigate(-1)}
            className="flex items-center gap-2 px-5 py-2.5 bg-slate-900/60 hover:bg-slate-800 border border-slate-800 rounded-xl text-slate-305 hover:text-white text-sm font-bold transition-all duration-300 shadow-md shadow-black/10"
          >
            ← Back
          </button>
        </div>

        <div className="max-w-7xl mx-auto space-y-8">
          
          <div>
            <h1 className="text-4xl font-extrabold tracking-tight mb-2 border-l-4 border-blue-500 pl-3">My Attendance Portal</h1>
            <p className="text-slate-400">View subject percentages, class metrics, and location verify records.</p>
          </div>

          {loading ? (
            <p className="text-slate-400 text-center py-12">Loading attendance data...</p>
          ) : (
            <div className="space-y-8">
              
              {/* Subject Grid */}
              <div>
                <h2 className="text-2xl font-extrabold text-white mb-4 tracking-tight border-l-4 border-indigo-500 pl-3">Subject-Wise Analytics</h2>
                {Object.keys(stats).length === 0 ? (
                  <div className="bg-slate-900/40 border border-slate-800 rounded-3xl p-12 text-center text-slate-500">
                    No classes finalized for your Year and Branch yet.
                  </div>
                ) : (
                  <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
                    {Object.keys(stats).map((sub) => {
                      const data = stats[sub];
                      return (
                        <div 
                          key={sub} 
                          className="bg-slate-900/60 border border-slate-800 rounded-3xl p-6 hover:border-slate-700/80 transition-all duration-300 flex flex-col justify-between"
                        >
                          <div>
                            <span className="text-xs text-slate-500 font-bold uppercase tracking-wider">Course Subject</span>
                            <h3 className="text-2xl font-bold text-slate-100 mt-1">{sub}</h3>
                          </div>

                          <div className="my-6 flex items-center justify-between gap-4">
                            <div className="flex items-center gap-2">
                              <span className="text-[10px] uppercase font-bold text-emerald-400 bg-emerald-500/5 border border-emerald-500/20 px-2 py-1 rounded-lg">
                                Present: {data.present}
                              </span>
                              <span className="text-[10px] uppercase font-bold text-rose-450 bg-rose-500/5 border border-rose-500/20 px-2 py-1 rounded-lg">
                                Absent: {data.absent}
                              </span>
                            </div>

                            <div className={`border px-3 py-1.5 rounded-2xl text-lg font-mono font-bold shrink-0 ${getPercentageColor(data.attendancePercentage)}`}>
                              {data.attendancePercentage}%
                            </div>
                          </div>

                          <div className="w-full bg-slate-950/50 rounded-full h-2 border border-slate-800/40 overflow-hidden">
                            <div 
                              className={`h-full rounded-full transition-all duration-500 ${
                                data.attendancePercentage >= 85 ? "bg-emerald-500" : data.attendancePercentage >= 75 ? "bg-yellow-500" : "bg-rose-500"
                              }`}
                              style={{ width: `${data.attendancePercentage}%` }}
                            ></div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Attendance Log History */}
              <div className="bg-slate-900/60 backdrop-blur-xl border border-slate-800 rounded-3xl p-6">
                <h2 className="text-2xl font-extrabold text-white mb-4 tracking-tight border-l-4 border-indigo-500 pl-3">Class History & Check-In Log</h2>

                {history.length === 0 ? (
                  <p className="text-slate-500 text-center py-8 text-sm">No historical attendance logs recorded.</p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm text-slate-350">
                      <thead className="bg-slate-950/40 text-slate-400 text-xs font-bold uppercase tracking-wider">
                        <tr>
                          <th className="px-6 py-4 rounded-l-xl">Subject</th>
                          <th className="px-6 py-4">Date</th>
                          <th className="px-6 py-4">Start Distance</th>
                          <th className="px-6 py-4">Max Distance</th>
                          <th className="px-6 py-4">Final Distance</th>
                          <th className="px-6 py-4">Fenced Status</th>
                          <th className="px-6 py-4 rounded-r-xl">Notes</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800/40">
                        {history.map((h, i) => (
                          <tr key={i} className="hover:bg-slate-800/10 transition-colors">
                            <td className="px-6 py-4 font-bold text-slate-200">{h.subject}</td>
                            <td className="px-6 py-4 text-slate-400">
                              {h.date ? new Date(h.date).toLocaleString() : "—"}
                            </td>
                            <td className="px-6 py-4 text-slate-400">{Math.round(h.startDistance)}m</td>
                            <td className="px-6 py-4 text-slate-400">{h.maximumDistance ? `${Math.round(h.maximumDistance)}m` : "—"}</td>
                            <td className="px-6 py-4 text-slate-400">{h.finalDistance ? `${Math.round(h.finalDistance)}m` : "—"}</td>
                            <td className="px-6 py-4">
                              <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                                h.status === "Present" 
                                  ? "bg-emerald-600/10 text-emerald-400 border border-emerald-500/20" 
                                  : "bg-rose-600/10 text-rose-450 border border-rose-500/20"
                              }`}>
                                {h.status}
                              </span>
                            </td>
                            <td className="px-6 py-4 text-xs font-medium max-w-[200px] truncate text-slate-400">
                              {h.suspicionReason ? `⚠️ ${h.suspicionReason}` : "—"}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

            </div>
          )}

        </div>
      </div>
    </div>
  );
}

export default StudentAttendancePage;
