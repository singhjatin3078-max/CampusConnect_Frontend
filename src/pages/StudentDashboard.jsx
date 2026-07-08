import Sidebar from "../components/Sidebar";
import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import socket from "../socket";
import { motion } from "framer-motion";
import { 
  Megaphone, 
  FileText, 
  Clock, 
  ChevronRight, 
  Sparkles,
  ShieldCheck,
  AlertCircle,
  Settings
} from "lucide-react";

function StudentDashboard() {
  const userName = localStorage.getItem("userName") || "Student";
  const currentUserId = localStorage.getItem("userId");
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    totalStudents: 0,
    totalTeachers: 0,
    activeNoticesCount: 0
  });
  const [recentNotices, setRecentNotices] = useState([]);
  const [pendingAssignments, setPendingAssignments] = useState([]);
  const [activeAttendanceSession, setActiveAttendanceSession] = useState(null);
  const [unreadNoticesCount, setUnreadNoticesCount] = useState(0);
  const [unreadAssignmentsCount, setUnreadAssignmentsCount] = useState(0);

  const fetchDashboardData = async () => {
    try {
      const token = localStorage.getItem("token");
      const res = await axios.get("http://localhost:5000/api/users/student-dashboard", {
        headers: { Authorization: `Bearer ${token}` }
      });
      setStats(res.data.stats);
      setRecentNotices(res.data.recentNotices);
      setPendingAssignments(res.data.pendingAssignments);

      // Fetch currently active attendance session for this student
      try {
        const activeRes = await axios.get("http://localhost:5000/api/attendance/active", {
          headers: { Authorization: `Bearer ${token}` }
        });
        if (activeRes.data) {
          setActiveAttendanceSession({
            sessionId: activeRes.data._id,
            subject: activeRes.data.subject,
            teacherName: activeRes.data.teacherId?.name || "Teacher",
            expiresAt: activeRes.data.expiresAt
          });
        } else {
          setActiveAttendanceSession(null);
        }
      } catch (err) {
        console.error("Error fetching active attendance session:", err);
      }

    } catch (error) {
      console.error("Error fetching student dashboard data:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();

    // Register User with socket
    socket.emit("register-user", {
      userId: currentUserId,
      name: userName,
      email: localStorage.getItem("userEmail")
    });

    // Register academic profile room for live attendance alerts
    socket.emit("register-academic-profile", {
      year: localStorage.getItem("year"),
      branch: localStorage.getItem("branch")
    });

    // Real-time refresh listeners
    socket.on("new-notice", () => {
      fetchDashboardData();
      setUnreadNoticesCount(prev => prev + 1);
    });

    socket.on("new-assignment", () => {
      fetchDashboardData();
      setUnreadAssignmentsCount(prev => prev + 1);
    });

    socket.on("assignment-submitted", (data) => {
      if (data.studentId === currentUserId) {
        fetchDashboardData();
      }
    });

    socket.on("new-attendance-session", (data) => {
      setActiveAttendanceSession(data);
      // Auto expire alert after 2 mins
      setTimeout(() => {
        setActiveAttendanceSession(null);
      }, 120000);
    });

    return () => {
      socket.off("new-notice");
      socket.off("new-assignment");
      socket.off("assignment-submitted");
      socket.off("new-attendance-session");
    };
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

  const getCountdownBadge = (deadlineStr) => {
    const diff = new Date(deadlineStr) - new Date();
    if (diff <= 0) return "Due Today";

    const hours = Math.floor(diff / (1000 * 60 * 60));
    const days = Math.floor(hours / 24);

    if (days > 1) {
      return `${days} Days Left`;
    }
    if (days === 1) {
      return "1 Day Left";
    }
    if (hours > 0) {
      return `${hours} Hours Left`;
    }
    return "Due Today";
  };

  const getCountdownBadgeStyle = (deadlineStr) => {
    const diff = new Date(deadlineStr) - new Date();
    if (diff <= 0) return "bg-red-500/5 border border-red-500/10 text-red-400";

    const hours = Math.floor(diff / (1000 * 60 * 60));
    const days = Math.floor(hours / 24);

    if (days > 1) {
      return "bg-blue-500/5 border border-blue-500/10 text-blue-400";
    }
    if (days === 1 || hours > 0) {
      return "bg-amber-500/5 border border-amber-500/10 text-amber-400";
    }
    return "bg-red-500/5 border border-red-500/10 text-red-400";
  };

  const getPriorityBadgeStyle = (priority) => {
    if (priority === "High") return "bg-red-500/5 border border-red-500/10 text-red-400";
    if (priority === "Medium") return "bg-amber-500/5 border border-amber-500/10 text-amber-400";
    return "bg-blue-500/5 border border-blue-500/10 text-blue-400";
  };

  return (
    <div className="min-h-screen bg-[#0B1120] text-slate-100 flex flex-col lg:flex-row font-sans antialiased">
      {/* Sidebar */}
      <Sidebar role="student" active="Dashboard" />

      {/* Main Container */}
      <div className="flex-1 flex flex-col min-w-0">
        
        {/* Sticky Top Navigation */}
        <header className="sticky top-0 z-30 w-full backdrop-blur-md bg-[#0B1120]/85 border-b border-slate-800/80 px-8 py-4 flex justify-between items-center">
          <div className="flex flex-col">
            <div className="flex items-center gap-2">
              <span className="text-slate-400 text-sm font-semibold uppercase tracking-wider">Student Dashboard</span>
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
            <div className="flex items-center gap-3">
              <img 
                src={`https://ui-avatars.com/api/?name=${userName}&background=2563eb&color=fff&rounded=true`} 
                alt="Profile Avatar" 
                className="w-9 h-9 rounded-xl border border-slate-800"
              />
              <div className="hidden sm:flex flex-col text-left">
                <span className="text-xs font-bold text-white leading-tight">{userName}</span>
                <span className="inline-flex items-center gap-1 text-[10px] font-bold text-blue-400 uppercase tracking-widest mt-0.5">
                  <ShieldCheck className="w-2.5 h-2.5" /> Student
                </span>
              </div>
            </div>
          </div>
        </header>

        {/* Dashboard Main Viewport */}
        <main className="flex-1 p-8 max-w-[1400px] w-full mx-auto space-y-8">

          {/* Active Attendance Session Warning Banner */}
          {activeAttendanceSession && (
            <div className="bg-amber-950/20 border border-amber-900/40 text-amber-200 rounded-2xl p-5 shadow-lg flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 animate-pulse">
              <div className="flex items-start gap-3">
                <AlertCircle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
                <div>
                  <span className="bg-amber-500/10 text-amber-400 px-2 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider border border-amber-500/20">Live Session</span>
                  <h2 className="text-sm font-extrabold text-white mt-1.5">Live Attendance Check-In Active</h2>
                  <p className="text-xs text-slate-400 mt-1">
                    Subject: <strong className="text-slate-350">{activeAttendanceSession.subject}</strong> • Instructor: {activeAttendanceSession.teacherName}
                  </p>
                </div>
              </div>
              <button
                onClick={() => navigate(`/attendance/session/${activeAttendanceSession.sessionId}`)}
                className="bg-amber-600 hover:bg-amber-500 text-white font-extrabold px-5 py-2 rounded-xl text-xs transition-all shadow-md shrink-0 cursor-pointer"
              >
                Verify & Check-In
              </button>
            </div>
          )}

          {/* Welcome Hero Banner (Reduced Height by 25%, Subtle Blue Gradient) */}
          <section className="relative overflow-hidden bg-gradient-to-r from-slate-900 via-[#0e1628] to-slate-950 border border-slate-800 rounded-3xl p-6 md:p-8 shadow-xl">
            {/* Ambient Background Glows */}
            <div className="absolute top-0 right-0 w-80 h-80 bg-blue-600/5 rounded-full blur-[100px] pointer-events-none"></div>

            <div className="relative z-10 flex flex-col md:flex-row justify-between items-center gap-6">
              <div className="text-center md:text-left">
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-extrabold bg-blue-500/10 text-blue-400 border border-blue-500/20 uppercase tracking-wider mb-2">
                  <Sparkles className="w-3.5 h-3.5" /> Student Workspace
                </div>
                <h1 className="text-2xl md:text-3xl font-extrabold text-white tracking-tight leading-tight">
                  Welcome back, {userName}
                </h1>
                <p className="text-sm text-slate-450 mt-1.5 max-w-xl">
                  Stay connected with students, teachers and campus updates.
                </p>
              </div>

              {/* Minimalist Graphic Element */}
              <div className="hidden md:block shrink-0">
                <svg className="w-28 h-28 opacity-25 text-blue-500" viewBox="0 0 200 200" fill="none" stroke="currentColor" strokeWidth="1.5">
                  <path d="M40 50 L100 20 L160 50 L100 80 Z" strokeLinecap="round" strokeLinejoin="round" />
                  <path d="M40 50 L40 120 L100 150 L160 120 L160 50" strokeLinecap="round" strokeLinejoin="round" />
                  <path d="M100 80 L100 150" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </div>
            </div>
          </section>

          {loading ? (
            /* Skeleton Loading States */
            <div className="grid lg:grid-cols-2 gap-8 animate-pulse">
              <div className="h-96 bg-slate-900/40 border border-slate-800 rounded-3xl"></div>
              <div className="h-96 bg-slate-900/40 border border-slate-800 rounded-3xl"></div>
            </div>
          ) : (
            <div className="grid lg:grid-cols-2 gap-8">
              
              {/* Equal-Width Column 1 - Recent Notices */}
              <section 
                onMouseEnter={() => setUnreadNoticesCount(0)}
                className="bg-slate-900/40 backdrop-blur-xl border border-slate-800/60 rounded-2xl p-6 shadow-sm flex flex-col justify-between"
              >
                <div>
                  <div className="flex justify-between items-center border-b border-slate-800 pb-4 mb-4">
                    <h2 className="text-base font-extrabold text-white flex items-center gap-2">
                      <Megaphone className="w-5 h-5 text-blue-400" /> Recent Notices
                      {unreadNoticesCount > 0 && (
                        <span className="bg-blue-650 text-white text-[9px] font-extrabold px-1.5 py-0.5 rounded-full animate-bounce shrink-0 shadow-sm border border-blue-500/20">
                          +{unreadNoticesCount}
                        </span>
                      )}
                    </h2>
                  </div>

                  {recentNotices.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-16 text-center">
                      <svg className="w-12 h-12 text-slate-700 mb-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
                      </svg>
                      <p className="text-slate-400 font-bold text-sm">No notices available</p>
                      <p className="text-xs text-slate-500 mt-1">Check back later for school announcements.</p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {recentNotices.map((notice) => (
                        <div
                          key={notice._id}
                          onClick={() => navigate("/notices")}
                          className="p-4 bg-slate-900/20 hover:bg-slate-800/35 border border-slate-800/40 hover:border-slate-700/50 rounded-xl cursor-pointer transition-all duration-200 flex justify-between items-start gap-4 group"
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <h4 className="font-extrabold text-slate-200 text-sm group-hover:text-white transition-colors truncate">{notice.title}</h4>
                              <ChevronRight className="w-3.5 h-3.5 text-slate-650 group-hover:text-slate-350 transition-colors shrink-0" />
                            </div>
                            <p className="text-xs text-slate-500 mt-1.5">
                              {new Date(notice.createdAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })} at{" "}
                              {new Date(notice.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                            </p>
                          </div>
                          <span className={`px-2.5 py-0.5 rounded-full text-[9px] font-extrabold uppercase tracking-wider shrink-0 shadow-sm ${getPriorityBadgeStyle(notice.priority)}`}>
                            {notice.priority}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </section>

              {/* Equal-Width Column 2 - Pending Assignments */}
              <section 
                onMouseEnter={() => setUnreadAssignmentsCount(0)}
                className="bg-slate-900/40 backdrop-blur-xl border border-slate-800/60 rounded-2xl p-6 shadow-sm flex flex-col justify-between"
              >
                <div>
                  <div className="flex justify-between items-center border-b border-slate-800 pb-4 mb-4">
                    <h2 className="text-base font-extrabold text-white flex items-center gap-2">
                      <FileText className="w-5 h-5 text-indigo-400" /> Pending Assignments
                      {unreadAssignmentsCount > 0 && (
                        <span className="bg-[#4f46e5] text-white text-[9px] font-extrabold px-1.5 py-0.5 rounded-full animate-bounce shrink-0 shadow-sm border border-indigo-500/20">
                          +{unreadAssignmentsCount}
                        </span>
                      )}
                    </h2>
                  </div>

                  {pendingAssignments.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-16 text-center">
                      <svg className="w-12 h-12 text-emerald-500/30 mb-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                      <p className="text-emerald-400 font-bold text-sm">All assignments completed 🎉</p>
                      <p className="text-xs text-slate-500 mt-1">You are completely up to date.</p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {pendingAssignments.map((asn) => (
                        <div
                          key={asn._id}
                          onClick={() => navigate("/assignments")}
                          className="p-4 bg-slate-900/20 hover:bg-slate-800/35 border border-slate-800/40 hover:border-slate-700/50 rounded-xl cursor-pointer transition-all duration-200 flex justify-between items-center gap-4 group"
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <h4 className="font-extrabold text-slate-200 text-sm group-hover:text-white transition-colors truncate">{asn.title}</h4>
                              <ChevronRight className="w-3.5 h-3.5 text-slate-650 group-hover:text-slate-350 transition-colors shrink-0" />
                            </div>
                            <p className="text-xs text-slate-450 mt-1 truncate">
                              Instructor: <span className="text-slate-300 font-medium">{asn.teacherId?.name}</span>
                            </p>
                            <p className="text-[10px] text-slate-500 mt-1 flex items-center gap-1">
                              <Clock className="w-3 h-3 text-slate-550" />
                              Due: {new Date(asn.deadline).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })}
                            </p>
                          </div>
                          <span className={`px-2.5 py-0.5 rounded-full text-[9px] font-extrabold uppercase tracking-wider shrink-0 shadow-sm ${getCountdownBadgeStyle(asn.deadline)}`}>
                            {getCountdownBadge(asn.deadline)}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </section>

            </div>
          )}

        </main>
      </div>
    </div>
  );
}

export default StudentDashboard;
