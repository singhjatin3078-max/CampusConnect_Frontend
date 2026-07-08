import Sidebar from "../components/Sidebar";
import { useState, useEffect } from "react";
import axios from "axios";
import socket from "../socket";
import { useNavigate } from "react-router-dom";

function TeacherAttendancePage() {
  const navigate = useNavigate();
  const [subject, setSubject] = useState("");
  const [year, setYear] = useState("First Year");
  const [branch, setBranch] = useState("CSE");
  const [duration, setDuration] = useState("60");
  const [loading, setLoading] = useState(false);
  const [gpsError, setGpsError] = useState("");
  const [myLocation, setMyLocation] = useState(null);

  // Active Session
  const [activeSession, setActiveSession] = useState(null);
  const [records, setRecords] = useState([]);
  const [eligibleStudents, setEligibleStudents] = useState([]);
  const [timeLeft, setTimeLeft] = useState(0); // in seconds for 2 min link expiration
  const [classTimeLeft, setClassTimeLeft] = useState(0); // in seconds for class duration

  // Sessions History
  const [sessions, setSessions] = useState([]);
  const [analytics, setAnalytics] = useState([]);

  // Analytics Filters
  const [filterSubject, setFilterSubject] = useState("");
  const [filterYear, setFilterYear] = useState("");
  const [filterBranch, setFilterBranch] = useState("");

  // Final Decisions state dictionary (key: studentId, value: "Present" | "Absent")
  const [decisions, setDecisions] = useState({});
  const [manualOverrides, setManualOverrides] = useState({});

  useEffect(() => {
    fetchSessions();
    fetchAnalytics();
    requestLocation();
  }, []);

  useEffect(() => {
    // Poll analytics when filters change
    fetchAnalytics();
  }, [filterSubject, filterYear, filterBranch]);

  const formatTime = (seconds) => {
    if (seconds <= 0) return "COMPLETED";
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = seconds % 60;
    if (h > 0) {
      return `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
    }
    return `${m}:${String(s).padStart(2, "0")}`;
  };

  useEffect(() => {
    // Active session link timer and class duration timer
    if (activeSession && !activeSession.isFinalized) {
      const expires = new Date(activeSession.expiresAt).getTime();
      const classEnds = new Date(activeSession.classEndsAt).getTime();
      
      const updateTimers = () => {
        const diffLink = Math.max(0, Math.round((expires - Date.now()) / 1000));
        const diffClass = Math.max(0, Math.round((classEnds - Date.now()) / 1000));
        setTimeLeft(diffLink);
        setClassTimeLeft(diffClass);
      };
      
      updateTimers();
      const interval = setInterval(updateTimers, 1000);
      return () => clearInterval(interval);
    }
  }, [activeSession]);

  useEffect(() => {
    // Socket room listeners for active session
    if (activeSession) {
      socket.emit("join-attendance-session", activeSession._id);

      const handleStudentMarked = (newRecord) => {
        setRecords(prev => {
          // check duplicate
          if (prev.find(r => r.studentId?._id === newRecord.studentId?._id)) return prev;
          return [...prev, newRecord];
        });
      };

      const handleStudentUpdated = (updatedRecord) => {
        setRecords(prev => {
          const index = prev.findIndex(r => r.studentId?._id === updatedRecord.studentId?._id);
          if (index !== -1) {
            const copy = [...prev];
            copy[index] = updatedRecord;
            return copy;
          }
          return [...prev, updatedRecord];
        });
      };

      socket.on("student-marked", handleStudentMarked);
      socket.on("student-updated", handleStudentUpdated);

      return () => {
        socket.off("student-marked", handleStudentMarked);
        socket.off("student-updated", handleStudentUpdated);
      };
    }
  }, [activeSession]);

  const requestLocation = () => {
    setGpsError("");
    if (!navigator.geolocation) {
      setGpsError("Geolocation is not supported by your browser");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setMyLocation({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude
        });
      },
      (error) => {
        console.error("GPS error:", error);
        setGpsError(`Failed to retrieve classroom location: ${error.message}. Please enable GPS permissions.`);
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const fetchSessions = async () => {
    try {
      const token = localStorage.getItem("token");
      const res = await axios.get("http://localhost:5000/api/attendance/teacher/sessions", {
        headers: { Authorization: `Bearer ${token}` }
      });
      setSessions(res.data);

      // Check if there is an unfinalized active session
      const active = res.data.find(s => !s.isFinalized);
      if (active) {
        loadSessionDetails(active._id);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const fetchAnalytics = async () => {
    try {
      const token = localStorage.getItem("token");
      let url = "http://localhost:5000/api/attendance/analytics?";
      if (filterSubject) url += `subject=${encodeURIComponent(filterSubject)}&`;
      if (filterYear) url += `year=${encodeURIComponent(filterYear)}&`;
      if (filterBranch) url += `branch=${encodeURIComponent(filterBranch)}&`;

      const res = await axios.get(url, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setAnalytics(res.data);
    } catch (err) {
      console.error(err);
    }
  };

  const loadSessionDetails = async (sessionId) => {
    try {
      const token = localStorage.getItem("token");
      const res = await axios.get(`http://localhost:5000/api/attendance/session/${sessionId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setActiveSession(res.data.session);
      setRecords(res.data.records);
      setEligibleStudents(res.data.eligibleStudents || []);

      // initialize decisions
      const initialDecisions = {};
      const initialOverrides = {};
      res.data.records.forEach(r => {
        const sId = r.studentId?._id || r.studentId;
        if (r.teacherFinalDecision && r.teacherFinalDecision !== "Pending") {
          initialDecisions[sId] = r.teacherFinalDecision;
          initialOverrides[sId] = true;
        } else {
          initialDecisions[sId] = r.status;
          initialOverrides[sId] = false;
        }
      });
      setDecisions(initialDecisions);
      setManualOverrides(initialOverrides);
    } catch (err) {
      console.error(err);
    }
  };

  const handleStartAttendance = async (e) => {
    e.preventDefault();
    if (!myLocation) {
      alert("GPS coordinates not captured yet. Please verify permissions.");
      requestLocation();
      return;
    }
    if (!subject) {
      alert("Please enter subject name");
      return;
    }

    setLoading(true);
    try {
      const token = localStorage.getItem("token");
      const res = await axios.post("http://localhost:5000/api/attendance/session", {
        subject,
        year,
        branch,
        duration,
        latitude: myLocation.latitude,
        longitude: myLocation.longitude
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });

      setActiveSession(res.data);
      setRecords([]);
      setEligibleStudents([]);
      setDecisions({});
      alert("Attendance started! Students can now mark attendance.");
      fetchSessions();
    } catch (err) {
      console.error(err);
      alert(err.response?.data?.message || "Failed to start attendance session");
    } finally {
      setLoading(false);
    }
  };

  const handleDecisionChange = (studentId, status) => {
    setManualOverrides(prev => ({
      ...prev,
      [studentId]: true
    }));
    setDecisions(prev => ({
      ...prev,
      [studentId]: status
    }));
  };

  const submitFinalize = async () => {
    if (!activeSession) return;
    if (!window.confirm("Are you sure you want to finalize the attendance sheet for this class?")) return;

    try {
      const token = localStorage.getItem("token");
      
      // Ensure all eligible students have a decision set, prioritizing overrides and status
      const finalDecisionsMap = {};
      eligibleStudents.forEach(student => {
        const studentId = student._id;
        if (manualOverrides[studentId]) {
          finalDecisionsMap[studentId] = decisions[studentId];
        } else {
          const checkIn = records.find(r => (r.studentId?._id || r.studentId) === studentId);
          if (checkIn) {
            finalDecisionsMap[studentId] = checkIn.status === "Suspicious" ? "Absent" : checkIn.status;
          } else {
            finalDecisionsMap[studentId] = "Absent";
          }
        }
      });

      const decisionsArray = Object.keys(finalDecisionsMap).map(studentId => {
        let dec = finalDecisionsMap[studentId];
        if (dec === "Suspicious") {
          dec = "Absent";
        }
        return {
          studentId,
          decision: dec
        };
      });

      await axios.post(`http://localhost:5000/api/attendance/session/${activeSession._id}/finalize`, {
        decisions: decisionsArray
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });

      alert("Attendance finalized and saved to student records!");
      setActiveSession(null);
      setRecords([]);
      setEligibleStudents([]);
      setDecisions({});
      fetchSessions();
      fetchAnalytics();
    } catch (err) {
      console.error(err);
      alert(err.response?.data?.message || "Failed to finalize attendance");
    }
  };

  const handleDeleteSession = async (sessionId) => {
    if (!window.confirm("Are you sure you want to delete this attendance session? All student records associated with this session will be permanently removed.")) {
      return;
    }

    try {
      const token = localStorage.getItem("token");
      await axios.delete(`http://localhost:5000/api/attendance/session/${sessionId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });

      alert("Attendance session and all associated records deleted successfully!");
      if (activeSession && activeSession._id === sessionId) {
        setActiveSession(null);
        setRecords([]);
        setEligibleStudents([]);
        setDecisions({});
      }
      fetchSessions();
      fetchAnalytics();
    } catch (err) {
      console.error(err);
      alert(err.response?.data?.message || "Failed to delete attendance session");
    }
  };

  // Helper to categorize student list
  const getCategorizedLists = () => {
    if (!activeSession) return { present: [], absent: [], suspicious: [] };

    const presentList = [];
    const absentList = [];
    const suspiciousList = [];

    if (activeSession.isFinalized) {
      records.forEach(r => {
        const studentId = r.studentId?._id || r.studentId;
        const matchingStudent = eligibleStudents.find(std => std._id === studentId);
        const studentDetail = {
          _id: studentId,
          name: r.studentName,
          email: r.studentEmail,
          startDistance: r.startDistance,
          maximumDistance: r.maximumDistance,
          suspicionReason: r.suspicionReason,
          attendancePercentage: matchingStudent ? matchingStudent.attendancePercentage : 100
        };

        if (r.teacherFinalDecision === "Present") {
          presentList.push(studentDetail);
        } else if (r.teacherFinalDecision === "Absent") {
          absentList.push(studentDetail);
        } else {
          suspiciousList.push(studentDetail);
        }
      });
    } else {
      // Group checked-in records
      records.forEach(r => {
        const studentId = r.studentId?._id || r.studentId;
        const matchingStudent = eligibleStudents.find(std => std._id === studentId);
        const studentDetail = {
          _id: studentId,
          name: r.studentName,
          email: r.studentEmail,
          startDistance: r.startDistance,
          maximumDistance: r.maximumDistance,
          suspicionReason: r.suspicionReason,
          status: r.status,
          attendancePercentage: matchingStudent ? matchingStudent.attendancePercentage : 100
        };

        const currentDecision = manualOverrides[studentId] ? decisions[studentId] : r.status;

        if (currentDecision === "Suspicious") {
          suspiciousList.push(studentDetail);
        } else if (currentDecision === "Present") {
          presentList.push(studentDetail);
        } else {
          absentList.push(studentDetail);
        }
      });

      // Add eligible students who haven't checked in yet to the absent list
      eligibleStudents.forEach(student => {
        const studentId = student._id;
        const hasCheckedIn = records.some(r => (r.studentId?._id || r.studentId) === studentId);
        if (!hasCheckedIn) {
          const studentDetail = {
            _id: studentId,
            name: student.name,
            email: student.email,
            isNotCheckedIn: true,
            attendancePercentage: student.attendancePercentage || 100
          };
          const currentDecision = manualOverrides[studentId] ? decisions[studentId] : "Absent";

          if (currentDecision === "Suspicious") {
            suspiciousList.push(studentDetail);
          } else if (currentDecision === "Present") {
            presentList.push(studentDetail);
          } else {
            absentList.push(studentDetail);
          }
        }
      });
    }

    return { present: presentList, absent: absentList, suspicious: suspiciousList };
  };

  const { present: presentStudents, absent: absentStudents, suspicious: suspiciousStudents } = getCategorizedLists();

  return (
    <div className="min-h-screen bg-[#0B1120] flex flex-col lg:flex-row text-white font-sans">
      <Sidebar role="teacher" active="Attendance" />

      <div className="flex-1 p-8 overflow-y-auto">
        {/* Back Button */}
        <div className="mb-6 max-w-7xl mx-auto">
          <button
            onClick={() => navigate(-1)}
            className="flex items-center gap-2 px-5 py-2.5 bg-slate-900/60 hover:bg-slate-800 border border-slate-800 rounded-xl text-slate-300 hover:text-white text-sm font-bold transition-all duration-300 shadow-md shadow-black/10"
          >
            ← Back
          </button>
        </div>

        <div className="max-w-7xl mx-auto space-y-8">
          
          <div>
            <h1 className="text-4xl font-extrabold tracking-tight mb-2 border-l-4 border-blue-500 pl-3">Smart GPS Attendance</h1>
            <p className="text-slate-400">Classroom geolocation fencing, active tracking, and analytics.</p>
          </div>

          {activeSession ? (
            /* Live Dashboard / Detailed View */
            <div className="space-y-6">
              <div className="bg-slate-900/80 backdrop-blur-xl border border-blue-500/30 rounded-3xl p-6 shadow-xl shadow-blue-500/5">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-slate-800">
                  <div>
                    <span className={`inline-block border px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider mb-2 ${
                      activeSession.isFinalized 
                        ? "bg-green-600/10 text-green-400 border-green-500/20"
                        : "bg-blue-600/10 text-blue-400 border-blue-500/20 animate-pulse"
                    }`}>
                      {activeSession.isFinalized ? "Finalized Session Details" : "Live Attendance Session"}
                    </span>
                    <h2 className="text-3xl font-bold">{activeSession.subject}</h2>
                    <p className="text-slate-450 text-sm mt-1">
                      Target: {activeSession.year} ({activeSession.branch}) • Duration: {activeSession.duration} mins
                    </p>
                  </div>

                  {!activeSession.isFinalized && (
                    <div className="flex gap-4 shrink-0">
                      <div className="bg-slate-950/60 border border-slate-850 p-4 rounded-2xl text-center shrink-0">
                        <span className="block text-[10px] text-slate-500 font-bold uppercase tracking-widest font-sans">Link Expiration Timer</span>
                        <span className={`text-2xl font-mono font-bold mt-1 block ${timeLeft > 0 ? "text-emerald-400" : "text-rose-500 animate-pulse"}`}>
                          {timeLeft > 0 ? `${Math.floor(timeLeft / 60)}:${String(timeLeft % 60).padStart(2, "0")}` : "EXPIRED"}
                        </span>
                      </div>
                      <div className="bg-slate-950/60 border border-slate-850 p-4 rounded-2xl text-center shrink-0">
                        <span className="block text-[10px] text-slate-500 font-bold uppercase tracking-widest font-sans">Class Duration Timer</span>
                        <span className={`text-2xl font-mono font-bold mt-1 block ${classTimeLeft > 0 ? "text-blue-400" : "text-rose-500 animate-pulse"}`}>
                          {formatTime(classTimeLeft)}
                        </span>
                      </div>
                    </div>
                  )}
                </div>

                <div className="grid md:grid-cols-2 gap-6 pt-6">
                  <div>
                    <h4 className="text-slate-400 text-sm font-semibold uppercase tracking-wider mb-2">Secure Attendance URL</h4>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        readOnly
                        value={`http://localhost:5173/attendance/session/${activeSession._id}`}
                        className="flex-1 bg-slate-950/40 border border-slate-800 text-slate-300 p-3 rounded-xl text-sm font-mono focus:outline-none"
                      />
                      <button
                        onClick={() => {
                          navigator.clipboard.writeText(`http://localhost:5173/attendance/session/${activeSession._id}`);
                          alert("Link copied to clipboard!");
                        }}
                        className="bg-slate-800 hover:bg-slate-750 px-4 rounded-xl border border-slate-700/50 text-xs font-bold transition-all"
                      >
                        Copy
                      </button>
                    </div>
                  </div>

                  <div className="flex items-end justify-end gap-3">
                    <button
                      onClick={() => setActiveSession(null)}
                      className="bg-slate-800 hover:bg-slate-750 text-slate-300 border border-slate-700/60 font-bold px-6 py-3.5 rounded-xl transition-all"
                    >
                      ← Back to Dashboard
                    </button>
                    {!activeSession.isFinalized && (
                      <button
                        onClick={submitFinalize}
                        className="bg-blue-600 hover:bg-blue-500 text-white font-bold px-8 py-3.5 rounded-xl shadow-lg shadow-blue-600/30 hover:shadow-blue-500/50 transition-all hover:-translate-y-0.5"
                      >
                        Finalize & Submit Attendance
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {/* Present / Absent / Suspicious Columns Grid */}
              <div className="grid lg:grid-cols-3 gap-8">
                
                {/* 1. Present Students */}
                <div className="bg-slate-900/60 backdrop-blur-xl border border-emerald-500/10 rounded-3xl p-6">
                  <h3 className="text-lg font-bold text-emerald-400 mb-5 flex items-center justify-between">
                    <span>🟢 Present Students</span>
                    <span className="bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-xs px-2.5 py-0.5 rounded-full font-bold">
                      {presentStudents.length}
                    </span>
                  </h3>

                  {presentStudents.length === 0 ? (
                    <p className="text-slate-500 text-center py-8 text-sm font-medium">No students marked present.</p>
                  ) : (
                    <div className="space-y-3 max-h-[500px] overflow-y-auto pr-2">
                      {presentStudents.map(student => (
                        <div key={student._id} className="bg-slate-850/40 border border-slate-800 p-4 rounded-2xl flex items-center justify-between gap-3">
                          <div className="min-w-0">
                            <h4 className="font-bold text-slate-200 truncate">{student.name}</h4>
                            <p className="text-slate-400 text-xs truncate font-mono mt-0.5">{student.email}</p>
                            {!student.isNotCheckedIn && (
                              <span className="text-[10px] text-slate-500 block mt-1">
                                Check-in Dist: <strong>{Math.round(student.startDistance)}m</strong>
                              </span>
                            )}
                            <span className="text-[10px] text-blue-400 bg-blue-500/10 border border-blue-500/20 px-2 py-0.5 rounded inline-block mt-1.5 font-semibold">
                              Subject Attendance: {student.attendancePercentage}%
                            </span>
                          </div>

                          {!activeSession.isFinalized && (
                            <div className="flex flex-col gap-1 shrink-0">
                              <button
                                onClick={() => handleDecisionChange(student._id, "Absent")}
                                className="bg-slate-950/40 text-slate-400 hover:bg-rose-950/45 hover:text-rose-400 px-2.5 py-1 rounded-lg text-[10px] font-bold transition-all border border-slate-800"
                              >
                                Absent
                              </button>
                              <button
                                onClick={() => handleDecisionChange(student._id, "Suspicious")}
                                className="bg-slate-950/40 text-slate-400 hover:bg-amber-950/45 hover:text-amber-400 px-2.5 py-1 rounded-lg text-[10px] font-bold transition-all border border-slate-800"
                              >
                                Suspicious
                              </button>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* 2. Absent Students */}
                <div className="bg-slate-900/60 backdrop-blur-xl border border-rose-500/10 rounded-3xl p-6">
                  <h3 className="text-lg font-bold text-rose-400 mb-5 flex items-center justify-between">
                    <span>🔴 Absent Students</span>
                    <span className="bg-rose-500/10 text-rose-400 border border-rose-500/20 text-xs px-2.5 py-0.5 rounded-full font-bold">
                      {absentStudents.length}
                    </span>
                  </h3>

                  {absentStudents.length === 0 ? (
                    <p className="text-slate-500 text-center py-8 text-sm font-medium">No students marked absent.</p>
                  ) : (
                    <div className="space-y-3 max-h-[500px] overflow-y-auto pr-2">
                      {absentStudents.map(student => (
                        <div key={student._id} className="bg-slate-850/40 border border-slate-800 p-4 rounded-2xl flex items-center justify-between gap-3">
                          <div className="min-w-0">
                            <h4 className="font-bold text-slate-200 truncate">{student.name}</h4>
                            <p className="text-slate-400 text-xs truncate font-mono mt-0.5">{student.email}</p>
                            {student.isNotCheckedIn && (
                              <span className="text-[9px] text-rose-400/70 bg-rose-500/5 px-2 py-0.5 rounded border border-rose-500/15 inline-block mt-1 font-bold">
                                Checked-In Pending
                              </span>
                            )}
                            <div className="mt-1.5">
                              <span className="text-[10px] text-blue-400 bg-blue-500/10 border border-blue-500/20 px-2 py-0.5 rounded inline-block font-semibold">
                                Subject Attendance: {student.attendancePercentage}%
                              </span>
                            </div>
                          </div>

                          {!activeSession.isFinalized && (
                            <div className="flex flex-col gap-1 shrink-0">
                              <button
                                onClick={() => handleDecisionChange(student._id, "Present")}
                                className="bg-slate-950/40 text-slate-400 hover:bg-emerald-950/45 hover:text-emerald-400 px-2.5 py-1 rounded-lg text-[10px] font-bold transition-all border border-slate-800"
                              >
                                Present
                              </button>
                              <button
                                onClick={() => handleDecisionChange(student._id, "Suspicious")}
                                className="bg-slate-950/40 text-slate-400 hover:bg-amber-950/45 hover:text-amber-400 px-2.5 py-1 rounded-lg text-[10px] font-bold transition-all border border-slate-800"
                              >
                                Suspicious
                              </button>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* 3. Suspicious Activities */}
                <div className="bg-slate-900/60 backdrop-blur-xl border border-yellow-500/10 rounded-3xl p-6">
                  <h3 className="text-lg font-bold text-amber-450 mb-5 flex items-center justify-between">
                    <span>⚠️ Suspicious Logs</span>
                    <span className="bg-yellow-500/10 text-yellow-450 border border-yellow-500/20 text-xs px-2.5 py-0.5 rounded-full font-bold">
                      {suspiciousStudents.length}
                    </span>
                  </h3>

                  {suspiciousStudents.length === 0 ? (
                    <p className="text-slate-500 text-center py-8 text-sm font-medium">No suspicious activity reported.</p>
                  ) : (
                    <div className="space-y-3 max-h-[500px] overflow-y-auto pr-2">
                      {suspiciousStudents.map(student => (
                        <div key={student._id} className="bg-slate-900/40 border border-yellow-500/10 p-4 rounded-2xl flex flex-col gap-2">
                          <div className="flex justify-between items-start gap-2">
                            <div className="min-w-0">
                              <h4 className="font-bold text-slate-200 truncate">{student.name}</h4>
                              <p className="text-slate-450 text-xs truncate font-mono">{student.email}</p>
                              <div className="flex gap-2 text-[10px] text-slate-500 mt-1">
                                <span>Start: <strong>{Math.round(student.startDistance)}m</strong></span>
                                <span>Max: <strong>{Math.round(student.maximumDistance)}m</strong></span>
                              </div>
                              <span className="text-[10px] text-blue-400 bg-blue-500/10 border border-blue-500/20 px-2 py-0.5 rounded inline-block mt-1.5 font-semibold">
                                Subject Attendance: {student.attendancePercentage}%
                              </span>
                            </div>

                            {!activeSession.isFinalized && (
                              <div className="flex flex-col gap-1 shrink-0">
                                <button
                                  onClick={() => handleDecisionChange(student._id, "Present")}
                                  className="bg-slate-950/40 border border-slate-800 text-slate-400 hover:bg-emerald-950/45 hover:text-emerald-400 px-2.5 py-1 rounded-lg text-[10px] font-bold transition-all"
                                >
                                  Present
                                </button>
                                <button
                                  onClick={() => handleDecisionChange(student._id, "Absent")}
                                  className="bg-slate-950/40 border border-slate-800 text-slate-400 hover:bg-rose-950/45 hover:text-rose-400 px-2.5 py-1 rounded-lg text-[10px] font-bold transition-all"
                                >
                                  Absent
                                </button>
                              </div>
                            )}
                          </div>

                          <p className="text-[10px] text-yellow-450 bg-yellow-500/5 border border-yellow-500/10 p-2 rounded-lg leading-relaxed">
                            Reason: {student.suspicionReason}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

              </div>
            </div>
          ) : (
            /* Creation Form & Analytics view */
            <div className="grid lg:grid-cols-12 gap-8">
              {/* Form */}
              <div className="lg:col-span-5 bg-slate-900/60 backdrop-blur-xl border border-slate-800 rounded-3xl p-6 shadow-xl h-fit">
                <h2 className="text-2xl font-extrabold text-white mb-4 tracking-tight border-l-4 border-indigo-500 pl-3">Start New Session</h2>
                <form onSubmit={handleStartAttendance} className="space-y-4">
                  <div>
                    <label className="block mb-1.5 text-sm font-medium text-slate-300">Subject</label>
                    <input
                      type="text"
                      placeholder="e.g. DBMS"
                      value={subject}
                      onChange={(e) => setSubject(e.target.value)}
                      className="w-full bg-slate-800/40 border border-slate-700/50 text-white placeholder-slate-500 p-3.5 rounded-xl outline-none focus:ring-2 focus:ring-blue-500 transition-all text-sm"
                      required
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block mb-1.5 text-sm font-medium text-slate-300">Target Year</label>
                      <select
                        value={year}
                        onChange={(e) => setYear(e.target.value)}
                        className="w-full bg-slate-800/40 border border-slate-700/50 text-white p-3.5 rounded-xl outline-none focus:ring-2 focus:ring-blue-500 transition-all text-sm"
                      >
                        <option value="First Year" className="bg-slate-955">First Year</option>
                        <option value="Second Year" className="bg-slate-955">Second Year</option>
                        <option value="Third Year" className="bg-slate-955">Third Year</option>
                        <option value="Fourth Year" className="bg-slate-955">Fourth Year</option>
                      </select>
                    </div>

                    <div>
                      <label className="block mb-1.5 text-sm font-medium text-slate-300">Target Branch</label>
                      <select
                        value={branch}
                        onChange={(e) => setBranch(e.target.value)}
                        className="w-full bg-slate-800/40 border border-slate-700/50 text-white p-3.5 rounded-xl outline-none focus:ring-2 focus:ring-blue-500 transition-all text-sm"
                      >
                        <option value="CSE" className="bg-slate-955">CSE</option>
                        <option value="ECE" className="bg-slate-955">ECE</option>
                        <option value="IT" className="bg-slate-955">IT</option>
                        <option value="AIML" className="bg-slate-955">AIML</option>
                        <option value="Other" className="bg-slate-955">Other</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block mb-1.5 text-sm font-medium text-slate-300">Class Duration (Minutes)</label>
                    <select
                      value={duration}
                      onChange={(e) => setDuration(e.target.value)}
                      className="w-full bg-slate-800/40 border border-slate-700/50 text-white p-3.5 rounded-xl outline-none focus:ring-2 focus:ring-blue-500 transition-all text-sm"
                    >
                      <option value="15" className="bg-slate-955">15 Minutes</option>
                      <option value="30" className="bg-slate-955">30 Minutes</option>
                      <option value="45" className="bg-slate-955">45 Minutes</option>
                      <option value="60" className="bg-slate-955">60 Minutes</option>
                      <option value="90" className="bg-slate-955">90 Minutes</option>
                    </select>
                  </div>

                  {/* GPS status */}
                  <div className="bg-slate-950/60 p-3.5 rounded-xl border border-slate-850">
                    <div className="flex justify-between items-center">
                      <span className="text-xs text-slate-400">Classroom Location:</span>
                      <button
                        type="button"
                        onClick={requestLocation}
                        className="text-[10px] text-blue-400 hover:underline font-bold"
                      >
                        Refresh GPS
                      </button>
                    </div>
                    {myLocation ? (
                      <p className="text-emerald-400 text-xs mt-1.5 font-mono">
                        ✓ Coordinates captured: {myLocation.latitude.toFixed(6)}, {myLocation.longitude.toFixed(6)}
                      </p>
                    ) : gpsError ? (
                      <p className="text-rose-400 text-xs mt-1.5 font-medium">{gpsError}</p>
                    ) : (
                      <p className="text-yellow-500 text-xs mt-1.5 animate-pulse font-medium">Fetching GPS Coordinates...</p>
                    )}
                  </div>

                  <button
                    type="submit"
                    disabled={loading || !myLocation}
                    className="w-full bg-blue-600 hover:bg-blue-500 disabled:bg-blue-800/50 disabled:cursor-not-allowed shadow-md shadow-blue-600/20 text-white py-3.5 rounded-xl font-bold transition-all text-sm mt-2"
                  >
                    {loading ? "Starting..." : "Start Attendance"}
                  </button>
                </form>
              </div>

              {/* Analytics & History */}
              <div className="lg:col-span-7 space-y-6">
                <div className="bg-slate-900/60 backdrop-blur-xl border border-slate-800 rounded-3xl p-6">
                  <div className="flex justify-between items-center mb-6">
                    <h2 className="text-2xl font-extrabold text-white tracking-tight border-l-4 border-indigo-500 pl-3">Subject Analytics</h2>
                  </div>

                  {/* Filters bar */}
                  <div className="grid grid-cols-3 gap-2 mb-6">
                    <input
                      type="text"
                      placeholder="Filter Subject"
                      value={filterSubject}
                      onChange={(e) => setFilterSubject(e.target.value)}
                      className="bg-slate-800/40 border border-slate-700/50 text-white p-2.5 rounded-xl text-xs outline-none focus:ring-2 focus:ring-blue-500"
                    />
                    <select
                      value={filterYear}
                      onChange={(e) => setFilterYear(e.target.value)}
                      className="bg-slate-800/40 border border-slate-700/50 text-white p-2.5 rounded-xl text-xs outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="" className="bg-slate-955 font-semibold text-slate-300">All Years</option>
                      <option value="First Year" className="bg-slate-955 font-semibold text-slate-350">First Year</option>
                      <option value="Second Year" className="bg-slate-955 font-semibold text-slate-350">Second Year</option>
                      <option value="Third Year" className="bg-slate-955 font-semibold text-slate-350">Third Year</option>
                      <option value="Fourth Year" className="bg-slate-955 font-semibold text-slate-350">Fourth Year</option>
                    </select>
                    <select
                      value={filterBranch}
                      onChange={(e) => setFilterBranch(e.target.value)}
                      className="bg-slate-800/40 border border-slate-700/50 text-white p-2.5 rounded-xl text-xs outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="" className="bg-slate-955 font-semibold text-slate-300">All Branches</option>
                      <option value="CSE" className="bg-slate-955 font-semibold text-slate-350">CSE</option>
                      <option value="ECE" className="bg-slate-955 font-semibold text-slate-350">ECE</option>
                      <option value="IT" className="bg-slate-955 font-semibold text-slate-350">IT</option>
                      <option value="AIML" className="bg-slate-955 font-semibold text-slate-350">AIML</option>
                    </select>
                  </div>

                  {analytics.length === 0 ? (
                    <p className="text-slate-500 text-center py-8 text-sm">No analytics available.</p>
                  ) : (
                    <div className="space-y-4 max-h-[300px] overflow-y-auto pr-2">
                      {analytics.map((an, i) => (
                        <div key={i} className="bg-slate-800/20 border border-slate-850 p-4 rounded-2xl">
                          <h4 className="font-bold text-slate-200 text-base mb-3">{an.subject}</h4>
                          <div className="grid grid-cols-5 gap-2 text-center text-[10px] font-bold uppercase tracking-wider">
                            <div className="bg-slate-950/40 border border-slate-850 p-2 rounded-xl">
                              <span className="text-slate-400">Classes</span>
                              <div className="text-slate-200 text-sm mt-1">{an.totalClasses}</div>
                            </div>
                            <div className="bg-slate-950/40 border border-slate-850 p-2 rounded-xl">
                              <span className="text-slate-400">Students</span>
                              <div className="text-slate-200 text-sm mt-1">{an.totalStudents}</div>
                            </div>
                            <div className="bg-green-600/10 border border-green-500/20 p-2 rounded-xl">
                              <span className="text-green-400">Present</span>
                              <div className="text-green-300 text-sm mt-1">{an.present}</div>
                            </div>
                            <div className="bg-rose-600/10 border border-rose-500/20 p-2 rounded-xl">
                              <span className="text-rose-400">Absent</span>
                              <div className="text-rose-300 text-sm mt-1">{an.absent}</div>
                            </div>
                            <div className="bg-yellow-600/10 border border-yellow-500/20 p-2 rounded-xl">
                              <span className="text-yellow-400">Suspicious</span>
                              <div className="text-yellow-300 text-sm mt-1">{an.suspicious}</div>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="bg-slate-900/60 backdrop-blur-xl border border-slate-800 rounded-3xl p-6">
                  <h3 className="text-xl font-extrabold text-white mb-4 tracking-tight border-l-4 border-indigo-500 pl-3">Previous Attendance Sessions</h3>
                  {sessions.length === 0 ? (
                    <p className="text-slate-500 text-center py-8 text-sm">No previous sessions found.</p>
                  ) : (
                    <div className="space-y-3 max-h-[300px] overflow-y-auto pr-2">
                      {sessions.map(s => (
                        <div key={s._id} className="bg-slate-800/20 border border-slate-850 p-4 rounded-2xl flex justify-between items-center gap-4">
                          <div>
                            <h4 className="font-bold text-slate-200">{s.subject}</h4>
                            <p className="text-slate-450 text-[11px] mt-0.5">
                              {s.year} • {s.branch} • {new Date(s.createdAt).toLocaleDateString()}
                            </p>
                            <span className={`inline-block text-[9px] px-2 py-0.5 rounded-full font-bold uppercase mt-2 ${s.isFinalized ? "bg-green-500/10 text-green-400 border border-green-500/20" : "bg-yellow-500/10 text-yellow-400 border border-yellow-500/20"}`}>
                              {s.isFinalized ? "Finalized" : "Unfinalized"}
                            </span>
                          </div>

                          <div className="flex gap-2 items-center">
                            {s.isFinalized ? (
                              <button
                                onClick={() => loadSessionDetails(s._id)}
                                className="bg-slate-800 hover:bg-slate-750 border border-slate-700 text-slate-350 font-bold text-xs px-4 py-2 rounded-xl transition-all"
                              >
                                View Sheet
                              </button>
                            ) : (
                              <button
                                onClick={() => loadSessionDetails(s._id)}
                                className="bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs px-4 py-2 rounded-xl transition-all"
                              >
                                Finalize
                              </button>
                            )}
                            <button
                              onClick={() => handleDeleteSession(s._id)}
                              className="bg-rose-950/40 hover:bg-rose-900/60 border border-rose-500/20 hover:border-rose-500/40 text-rose-400 font-bold text-xs px-4 py-2 rounded-xl transition-all"
                              title="Delete Session"
                            >
                              Delete
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

        </div>
      </div>
    </div>
  );
}

export default TeacherAttendancePage;
