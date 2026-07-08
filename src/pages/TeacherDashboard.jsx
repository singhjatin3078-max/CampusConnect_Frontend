import { useEffect, useState } from "react";
import axios from "axios";
import Sidebar from "../components/Sidebar";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { 
  FileText, 
  Calendar, 
  Settings, 
  ArrowRight,
  ChevronRight,
  ShieldCheck,
  Sparkles
} from "lucide-react";

function TeacherDashboard() {
  const userName = localStorage.getItem("userName") || "Teacher";
  const navigate = useNavigate();
  const [stats, setStats] = useState({
    recentAssignments: [],
    recentClasses: []
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        const token = localStorage.getItem("token");
        const headers = { Authorization: `Bearer ${token}` };

        // Fetch Stats (contains recentAssignments and recentClasses)
        const statsRes = await axios.get("http://localhost:5000/api/users/teacher-stats", { headers });
        setStats(statsRes.data);
      } catch (error) {
        console.error("Error fetching teacher stats:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardData();
  }, []);

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return "Good Morning";
    if (hour < 17) return "Good Afternoon";
    return "Good Evening";
  };

  const currentDateFormatted = new Date().toLocaleDateString("en-US", {
    weekday: "long",
    month: "short",
    day: "numeric",
    year: "numeric"
  });

  // Animation variants
  const containerVariants = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: {
        staggerChildren: 0.08
      }
    }
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 15 },
    show: { opacity: 1, y: 0, transition: { type: "spring", stiffness: 100 } }
  };

  return (
    <div className="min-h-screen bg-[#0B1120] text-slate-100 flex flex-col lg:flex-row font-sans antialiased">
      {/* Sidebar */}
      <Sidebar role="teacher" active="Dashboard" />

      {/* Main Container */}
      <div className="flex-1 flex flex-col min-w-0">
        
        {/* Sticky Top Navigation */}
        <header className="sticky top-0 z-30 w-full backdrop-blur-md bg-[#0B1120]/85 border-b border-slate-800/80 px-8 py-4 flex justify-between items-center">
          <div className="flex flex-col">
            <div className="flex items-center gap-2">
              <span className="text-slate-400 text-sm font-semibold uppercase tracking-wider">{getGreeting()},</span>
              <span className="text-white text-sm font-extrabold uppercase tracking-wide">{userName}</span>
            </div>
            <p className="text-xs text-slate-500 font-medium mt-0.5">{currentDateFormatted}</p>
          </div>

          <div className="flex items-center gap-4">
            {/* Settings Link */}
            <button
              onClick={() => navigate("/settings")}
              className="p-2 bg-slate-900/40 hover:bg-slate-800/80 border border-slate-800 rounded-xl text-slate-400 hover:text-white transition-all cursor-pointer"
              aria-label="Settings"
            >
              <Settings className="w-5 h-5" />
            </button>

            {/* Profile Avatar Card */}
            <div className="flex items-center gap-3 pl-2 border-l border-slate-800">
              <img 
                src={`https://ui-avatars.com/api/?name=${userName}&background=2563eb&color=fff&rounded=true`} 
                alt="Profile Avatar" 
                className="w-9 h-9 rounded-xl border border-slate-800"
              />
              <div className="hidden sm:flex flex-col text-left">
                <span className="text-xs font-bold text-white leading-tight">{userName}</span>
                <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-400 uppercase tracking-widest mt-0.5">
                  <ShieldCheck className="w-2.5 h-2.5" /> Faculty
                </span>
              </div>
            </div>
          </div>
        </header>

        {/* Dashboard Main Viewport */}
        <main className="flex-1 p-8 max-w-[1400px] w-full mx-auto space-y-8">

          {/* Welcome Hero Banner (Reduced Height by 35%) */}
          <section className="relative overflow-hidden bg-gradient-to-r from-slate-900 via-[#0e1628] to-slate-950 border border-slate-800 rounded-3xl p-6 md:p-8 shadow-xl">
            {/* Ambient Background Glows */}
            <div className="absolute top-0 right-0 w-80 h-80 bg-blue-600/5 rounded-full blur-[100px] pointer-events-none"></div>
            <div className="absolute bottom-0 left-1/3 w-60 h-60 bg-emerald-500/5 rounded-full blur-[80px] pointer-events-none"></div>

            <div className="relative z-10 flex flex-col md:flex-row justify-between items-center gap-6">
              <div className="text-center md:text-left">
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-extrabold bg-blue-500/10 text-blue-400 border border-blue-500/20 uppercase tracking-wider mb-3">
                  <Sparkles className="w-3.5 h-3.5" /> CampusConnect Management
                </div>
                <h1 className="text-2xl md:text-3xl font-extrabold text-white tracking-tight leading-tight">
                  Welcome Back, {userName}
                </h1>
                <p className="text-sm text-slate-400 mt-2 max-w-xl">
                  Manage your students, assignments, attendance and notices from one place.
                </p>
              </div>

              {/* Minimalist Graphic Element */}
              <div className="hidden md:block shrink-0">
                <svg className="w-36 h-36 opacity-20 text-blue-500" viewBox="0 0 200 200" fill="none" stroke="currentColor" strokeWidth="1.5">
                  <rect x="20" y="30" width="160" height="140" rx="16" />
                  <line x1="20" y1="70" x2="180" y2="70" />
                  <circle cx="50" cy="50" r="8" fill="currentColor" />
                  <circle cx="75" cy="50" r="4" fill="currentColor" />
                  <circle cx="95" cy="50" r="4" fill="currentColor" />
                  <path d="M50 110 L90 140 L150 90" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </div>
            </div>
          </section>

          {loading ? (
            /* Skeleton Loading States */
            <div className="space-y-8 animate-pulse">
              <div className="h-32 bg-slate-900/45 border border-slate-800 rounded-2xl"></div>
              <div className="grid lg:grid-cols-2 gap-8">
                <div className="h-96 bg-slate-900/45 border border-slate-800 rounded-3xl"></div>
                <div className="h-96 bg-slate-900/45 border border-slate-800 rounded-3xl"></div>
              </div>
            </div>
          ) : (
            <motion.div 
              variants={containerVariants}
              initial="hidden"
              animate="show"
              className="space-y-8"
            >
              


              {/* Spacious 2-Column Grid */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                
                {/* Column 1 - Recent Assignments */}
                <motion.section variants={itemVariants} className="bg-slate-900/40 backdrop-blur-xl border border-slate-800 rounded-3xl p-6 shadow-xl space-y-6">
                  <div className="flex justify-between items-center border-b border-slate-800 pb-4">
                    <h2 className="text-base font-extrabold text-white flex items-center gap-2">
                      <FileText className="w-5 h-5 text-blue-400" /> Recent Assignments Added
                    </h2>
                    <button 
                      onClick={() => navigate("/teacher-assignments")}
                      className="text-xs text-blue-400 hover:text-blue-300 font-extrabold transition-colors flex items-center gap-1 bg-blue-500/5 hover:bg-blue-500/10 border border-blue-500/20 px-3 py-1.5 rounded-xl cursor-pointer"
                    >
                      View All <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {(!stats.recentAssignments || stats.recentAssignments.length === 0) ? (
                    <div className="flex flex-col items-center justify-center py-16 text-center">
                      <svg className="w-16 h-16 text-slate-700 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                      </svg>
                      <p className="text-slate-400 font-bold text-sm">No assignments posted yet</p>
                      <p className="text-xs text-slate-500 mt-1">Get started by creating your first group assignment.</p>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {stats.recentAssignments.map((assignment) => (
                        <div 
                          key={assignment._id}
                          onClick={() => navigate("/teacher-assignments")}
                          className="p-4.5 bg-slate-900/30 hover:bg-slate-900/60 border border-slate-800/40 hover:border-slate-700/40 rounded-2xl transition-all duration-300 flex items-center justify-between gap-4 cursor-pointer group"
                        >
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2">
                              <h4 className="font-extrabold text-slate-200 text-sm group-hover:text-white transition-colors truncate">{assignment.title}</h4>
                              <ChevronRight className="w-3.5 h-3.5 text-slate-600 group-hover:text-slate-300 transition-colors shrink-0" />
                            </div>
                            <p className="text-xs text-slate-500 mt-1 line-clamp-1">{assignment.description}</p>
                            
                            <div className="flex flex-wrap gap-1.5 mt-3">
                              <span className="bg-blue-500/10 text-blue-400 border border-blue-500/20 px-2 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider">
                                {assignment.department || "ALL"}
                              </span>
                              <span className="bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 px-2 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider">
                                {assignment.targetYear || "ALL"}
                              </span>
                              {assignment.allowLateSubmissions !== false && (
                                <span className="bg-amber-500/10 text-amber-400 border border-amber-500/20 px-2.5 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider">
                                  Late Allowed
                                </span>
                              )}
                            </div>
                          </div>

                          <div className="text-right shrink-0 border-l border-slate-800/60 pl-4">
                            <p className="text-[9px] text-slate-500 font-extrabold uppercase tracking-wider">Deadline</p>
                            <p className="text-xs text-rose-400 font-bold mt-1">
                              {new Date(assignment.deadline).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </motion.section>

                {/* Column 2 - Recent Attendance Sessions */}
                <motion.section variants={itemVariants} className="bg-slate-900/40 backdrop-blur-xl border border-slate-800 rounded-3xl p-6 shadow-xl space-y-6">
                  <div className="flex justify-between items-center border-b border-slate-800 pb-4">
                    <h2 className="text-base font-extrabold text-white flex items-center gap-2">
                      <Calendar className="w-5 h-5 text-emerald-400" /> Attendance Log
                    </h2>
                    <button 
                      onClick={() => navigate("/teacher-attendance")}
                      className="text-xs text-blue-400 hover:text-blue-300 font-extrabold transition-colors flex items-center gap-1 bg-blue-500/5 hover:bg-blue-500/10 border border-blue-500/20 px-3 py-1.5 rounded-xl cursor-pointer"
                    >
                      View All <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {(!stats.recentClasses || stats.recentClasses.length === 0) ? (
                    <div className="flex flex-col items-center justify-center py-16 text-center">
                      <svg className="w-16 h-16 text-slate-700 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                      <p className="text-slate-400 font-bold text-sm">No classes logged yet</p>
                      <p className="text-xs text-slate-500 mt-1">Start recording attendance for sessions.</p>
                    </div>
                  ) : (
                    <div className="relative border-l-2 border-slate-800 pl-6 ml-3 space-y-5">
                      {stats.recentClasses.map((cls) => {
                        const isFinalized = cls.isFinalized;
                        return (
                          <div 
                            key={cls._id}
                            className={`relative p-4 border rounded-2xl transition-all duration-300 ${
                              isFinalized 
                                ? "border-emerald-500/20 bg-emerald-500/[0.02] hover:border-emerald-500/40" 
                                : "border-blue-500/20 bg-blue-500/[0.02] hover:border-blue-500/40"
                            }`}
                          >
                            {/* Timeline node */}
                            <span className={`absolute -left-[31px] top-[24px] w-2.5 h-2.5 rounded-full border-2 bg-slate-900 ${
                              isFinalized ? "border-emerald-500" : "border-blue-500 animate-pulse"
                            }`}></span>

                            <div className="flex justify-between items-start gap-2">
                              <h4 className="font-extrabold text-slate-200 text-xs truncate max-w-[200px]">{cls.subject}</h4>
                              <span className={`px-2 py-0.5 rounded text-[8px] font-extrabold uppercase tracking-wider ${
                                isFinalized 
                                  ? "bg-emerald-500/10 text-emerald-400" 
                                  : "bg-blue-500/10 text-blue-400"
                              }`}>
                                {isFinalized ? "Finalized" : "Ongoing"}
                              </span>
                            </div>

                            <div className="flex flex-wrap gap-1.5 mt-2.5">
                              <span className="bg-slate-800 text-slate-450 px-2 py-0.5 rounded text-[9px] font-bold">
                                {cls.branch}
                              </span>
                              <span className="bg-slate-800 text-slate-455 px-2 py-0.5 rounded text-[9px] font-bold">
                                {cls.year}
                              </span>
                              <span className="bg-slate-850 text-slate-500 px-2 py-0.5 rounded text-[9px] font-bold">
                                {cls.duration} min
                              </span>
                            </div>

                            <div className="flex items-center justify-between mt-3 pt-3 border-t border-slate-800/60 text-[10px] text-slate-550">
                              <span>{new Date(cls.createdAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}</span>
                              <button 
                                onClick={() => navigate("/teacher-attendance")}
                                className="text-blue-400 hover:text-blue-300 font-extrabold flex items-center gap-0.5 cursor-pointer"
                              >
                                Details <ChevronRight className="w-3 h-3" />
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </motion.section>

              </div>

            </motion.div>
          )}

        </main>
      </div>
    </div>
  );
}

export default TeacherDashboard;