import Sidebar from "../components/Sidebar";
import { useState, useEffect, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";
import axios from "axios";
import socket from "../socket";

// Haversine formula to calculate distance in meters on client side
const calculateDistance = (lat1, lon1, lat2, lon2) => {
  const R = 6371e3; // Earth radius in meters
  const phi1 = (lat1 * Math.PI) / 180;
  const phi2 = (lat2 * Math.PI) / 180;
  const deltaPhi = ((lat2 - lat1) * Math.PI) / 180;
  const deltaLambda = ((lon2 - lon1) * Math.PI) / 180;

  const a =
    Math.sin(deltaPhi / 2) * Math.sin(deltaPhi / 2) +
    Math.cos(phi1) *
      Math.cos(phi2) *
      Math.sin(deltaLambda / 2) *
      Math.sin(deltaLambda / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return R * c; // distance in meters
};

function MarkAttendancePage() {
  const { sessionId } = useParams();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [session, setSession] = useState(null);
  const [studentDetails, setStudentDetails] = useState(null);
  const [errorMsg, setErrorMsg] = useState("");
  const [success, setSuccess] = useState(false);

  // Geolocation states
  const [locationStatus, setLocationStatus] = useState("Waiting for Permission");
  const [myDistance, setMyDistance] = useState(null);
  const [myCoords, setMyCoords] = useState(null);
  const [status, setStatus] = useState("Present");
  const [classTimeLeft, setClassTimeLeft] = useState(0); // in seconds for class duration
  const [submitting, setSubmitting] = useState(false);

  const trackingInterval = useRef(null);
  const classTimerInterval = useRef(null);

  useEffect(() => {
    // 1. Fetch Session Info & verify login
    const token = localStorage.getItem("token");
    if (!token) {
      setErrorMsg("Access Denied: You must be logged in to mark attendance.");
      setLoading(false);
      return;
    }

    fetchSessionDetails();

    return () => {
      // Cleanup tracking interval on unmount
      if (trackingInterval.current) {
        clearInterval(trackingInterval.current);
      }
      if (classTimerInterval.current) {
        clearInterval(classTimerInterval.current);
      }
    };
  }, [sessionId]);

  // Request browser geolocation permission immediately after component renders and finishes loading data
  useEffect(() => {
    if (!loading && session && !success) {
      requestLocation();
    }
  }, [loading, session]);

  const fetchSessionDetails = async () => {
    try {
      const token = localStorage.getItem("token");
      if (!sessionId) {
        console.error("[Attendance Client Debug] sessionId is missing from URL params");
        setErrorMsg("Attendance Session Not Found");
        setLoading(false);
        return;
      }

      console.log("[Attendance Client Debug] Fetching session details:", sessionId);
      const res = await axios.get(`http://localhost:5000/api/attendance/session/${sessionId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      const sessionData = res.data?.session;
      const currentUser = res.data?.currentUser;
      const studentId = currentUser?.id;
      const studentRole = currentUser?.role;
      const studentYear = currentUser?.year;
      const studentBranch = currentUser?.branch;

      console.log("[Attendance Client Debug] Debug Parameters:", {
        sessionId,
        userId: studentId,
        role: studentRole,
        redirectUrl: window.location.href,
        attendanceLookupResult: res.data
      });

      if (!sessionData) {
        setErrorMsg("Attendance Session Not Found");
        setLoading(false);
        return;
      }
      setSession(sessionData);
      setStudentDetails(currentUser);

      // Verify role is student
      if (studentRole !== "student") {
        setErrorMsg("Access Denied: Only students can check in.");
        setLoading(false);
        return;
      }

      // Check academic year and branch eligibility
      if (studentYear !== sessionData.year || studentBranch !== sessionData.branch) {
        setErrorMsg("Access Denied: You do not belong to the targeted Year and Branch");
        setLoading(false);
        return;
      }

      // Check if student already checked in
      const existingRecord = res.data?.records?.find(r => (r?.studentId?._id || r?.studentId) === studentId);

      if (existingRecord) {
        setSuccess(true);
        setStatus(existingRecord?.status || "Present");
        setMyDistance(existingRecord?.startDistance || 0);
        setLocationStatus("Location Captured");
        startPeriodicTracking(sessionData);
      }
      
      setLoading(false);
    } catch (err) {
      console.error(err);
      if (err.response?.status === 404) {
        setErrorMsg("Attendance Session Not Found");
      } else if (err.response?.status === 403) {
        setErrorMsg("Access Denied");
      } else {
        setErrorMsg(err.response?.data?.message || "Failed to retrieve attendance session details.");
      }
      setLoading(false);
    }
  };

  const requestLocation = () => {
    setLocationStatus("Waiting for Permission");
    console.log("[Geolocation Debug] Requesting browser location permission...");

    if (!navigator.geolocation) {
      setLocationStatus("Permission Denied");
      console.warn("[Geolocation Debug] Geolocation is not supported by this browser.");
      setErrorMsg("Location access is required to mark attendance. Geolocation is not supported by your browser.");
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const { latitude, longitude } = position.coords;
        setMyCoords({ latitude, longitude });
        setLocationStatus("Permission Granted");
        console.log(`[Geolocation Debug] Permission granted. Student coordinates: Lat=${latitude}, Lon=${longitude}`);

        if (session) {
          const dist = calculateDistance(
            latitude,
            longitude,
            session.teacherLatitude,
            session.teacherLongitude
          );
          setMyDistance(dist);
          console.log(`[Geolocation Debug] Teacher coordinates: Lat=${session.teacherLatitude}, Lon=${session.teacherLongitude}`);
          console.log(`[Geolocation Debug] Calculated distance from classroom: ${dist.toFixed(2)} meters`);
        }
        
        setLocationStatus("Location Captured");
      },
      (error) => {
        console.error("[Geolocation Debug] Permission denied or[: ", error);
        setLocationStatus("Permission Denied");
        setErrorMsg("Location access is required to mark attendance. Please allow browser location access.");
      },
      { enableHighAccuracy: true, timeout: 12000 }
    );
  };

  const submitInitialMarking = async () => {
    if (!myCoords) {
      alert("Please wait until your location is captured.");
      return;
    }
    setSubmitting(true);
    try {
      const token = localStorage.getItem("token");
      const res = await axios.post("http://localhost:5000/api/attendance/mark", {
        sessionId,
        latitude: myCoords.latitude,
        longitude: myCoords.longitude
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });

      setSuccess(true);
      setMyDistance(res.data?.startDistance || 0);
      setStatus(res.data?.status || "Present");
      if (session) {
        startPeriodicTracking(session);
      }
    } catch (err) {
      console.error(err);
      setErrorMsg(err.response?.data?.message || "Proximity fence validation failed.");
    } finally {
      setSubmitting(false);
    }
  };

  const startPeriodicTracking = (sessionData) => {
    if (!sessionId) return;
    // Join socket room to send live updates
    socket.emit("join-attendance-session", sessionId);

    // Calculate class duration time remaining
    const endTime = sessionData?.classEndsAt ? new Date(sessionData.classEndsAt).getTime() : Date.now();
    const updateTimeLeft = () => {
      const diff = Math.max(0, Math.round((endTime - Date.now()) / 1000));
      setClassTimeLeft(diff);
      if (diff === 0) {
        handleClassCompleted();
        if (classTimerInterval.current) {
          clearInterval(classTimerInterval.current);
        }
      }
    };
    updateTimeLeft();
    classTimerInterval.current = setInterval(updateTimeLeft, 1000);

    // Start location snapshot loop (every 30 seconds)
    trackingInterval.current = setInterval(() => {
      navigator.geolocation.getCurrentPosition(
        async (position) => {
          const { latitude, longitude } = position.coords;
          setMyCoords({ latitude, longitude });

          try {
            const token = localStorage.getItem("token");
            const res = await axios.put("http://localhost:5000/api/attendance/snapshot", {
              sessionId,
              latitude,
              longitude
            }, {
              headers: { Authorization: `Bearer ${token}` }
            });

            setStatus(res.data?.status || "Present");
            if (res.data?.intermediateLocations?.length > 0) {
              const lastLoc = res.data.intermediateLocations[res.data.intermediateLocations.length - 1];
              setMyDistance(lastLoc?.distance || 0);
            }
          } catch (err) {
            console.error("Failed to post location snapshot:", err);
          }
        },
        (err) => console.error("Error fetching periodic GPS:", err),
        { enableHighAccuracy: true, timeout: 8000 }
      );
    }, 30000);

    // Socket listener for teacher finalizing session
    socket.on("attendance-finalized", () => {
      alert("This class session has been finalized by the teacher!");
      navigate("/student-attendance");
    });
  };

  const handleClassCompleted = () => {
    if (trackingInterval.current) {
      clearInterval(trackingInterval.current);
    }
    // Submit final location
    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const { latitude, longitude } = position.coords;
        try {
          const token = localStorage.getItem("token");
          await axios.put("http://localhost:5000/api/attendance/final-snapshot", {
            sessionId,
            latitude,
            longitude
          }, {
            headers: { Authorization: `Bearer ${token}` }
          });
        } catch (err) {
          console.error("Failed to post final snapshot:", err);
        }
      },
      (err) => console.error(err),
      { enableHighAccuracy: true }
    );
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0B1120] flex flex-col lg:flex-row text-white font-sans">
        <Sidebar role="student" active="Attendance" />
        <div className="flex-1 p-8 flex items-center justify-center">
          <div className="space-y-4 text-center animate-pulse">
            <div className="w-12 h-12 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto"></div>
            <h2 className="text-xl font-bold">Loading Attendance...</h2>
            <p className="text-slate-400 text-sm">Validating session tokens and proximity fencing.</p>
          </div>
        </div>
      </div>
    );
  }

  if (errorMsg) {
    return (
      <div className="min-h-screen bg-[#0B1120] flex flex-col lg:flex-row text-white font-sans">
        <Sidebar role="student" active="Attendance" />
        <div className="flex-1 p-8 flex items-center justify-center">
          <div className="max-w-md w-full bg-slate-900/80 border border-rose-500/20 p-8 rounded-3xl space-y-6 text-center shadow-xl shadow-rose-500/5">
            <div className="text-5xl text-rose-500">🛑</div>
            <h2 className="text-2xl font-bold text-rose-400">
              {errorMsg.includes("Not Found") 
                ? "Attendance Session Not Found" 
                : errorMsg.includes("Expired") 
                ? "Session Expired" 
                : errorMsg.includes("Access Denied") 
                ? "Access Denied" 
                : errorMsg.includes("allow browser location")
                ? "Location access is required to mark attendance."
                : "Attendance Rejected"}
            </h2>
            <p className="text-slate-350 text-sm leading-relaxed">{errorMsg}</p>
            <div className="flex flex-col gap-2 pt-2">
              {errorMsg.includes("allow browser location") && (
                <button
                  onClick={requestLocation}
                  className="w-full bg-blue-600 hover:bg-blue-500 text-white font-bold py-3 rounded-xl transition-all"
                >
                  Retry Location Request
                </button>
              )}
              <button
                onClick={() => navigate("/student-dashboard")}
                className="w-full bg-slate-800 hover:bg-slate-750 text-white font-bold py-3 rounded-xl transition-all"
              >
                Go to Dashboard
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0B1120] flex flex-col lg:flex-row text-white font-sans">
      <Sidebar role="student" active="Attendance" />

      <div className="flex-1 p-8 overflow-y-auto">
        {/* Back Button */}
        <div className="mb-6 max-w-6xl mx-auto">
          <button
            onClick={() => navigate(-1)}
            className="flex items-center gap-2 px-5 py-2.5 bg-slate-900/60 hover:bg-slate-800 border border-slate-800 rounded-xl text-slate-300 hover:text-white text-sm font-bold transition-all duration-300 shadow-md shadow-black/10"
          >
            ← Back
          </button>
        </div>

        <div className="max-w-6xl mx-auto space-y-8">
          
          <div>
            <h1 className="text-4xl font-extrabold tracking-tight mb-2 border-l-4 border-blue-500 pl-3">GPS Proximity Attendance</h1>
            <p className="text-slate-400">Classroom geolocation fence validation and active tracking status.</p>
          </div>

          <div className="grid lg:grid-cols-12 gap-8">
            
            {/* Left Column: Student Details Card */}
            <div className="lg:col-span-4 bg-slate-900/60 backdrop-blur-xl border border-slate-800 rounded-3xl p-8 shadow-xl flex flex-col items-center text-center justify-between min-h-[420px]">
              <div className="w-full flex flex-col items-center">
                <div className="relative mb-5">
                  <img
                    src={studentDetails?.profilePic || `https://ui-avatars.com/api/?name=${encodeURIComponent(studentDetails?.name || "Student")}&background=2563eb&color=fff&size=128&rounded=true`}
                    alt="Student Profile"
                    className="w-28 h-28 rounded-full border-4 border-blue-500/20 object-cover shadow-lg"
                  />
                  <span className={`absolute bottom-1 right-1 w-5 h-5 rounded-full border-4 border-slate-900 ${
                    locationStatus === "Location Captured" ? "bg-emerald-500" : "bg-amber-500"
                  }`}></span>
                </div>

                <h2 className="text-2xl font-bold text-slate-100">{studentDetails?.name || "Loading Name..."}</h2>
                <p className="text-slate-400 text-xs font-mono mt-1">{studentDetails?.email || "loading..."}</p>

                <div className="w-full mt-6 space-y-3 text-left">
                  <div className="bg-slate-950/40 p-3.5 rounded-xl border border-slate-850 flex justify-between items-center">
                    <span className="text-xs text-slate-500 font-semibold uppercase">Academic Year</span>
                    <span className="text-sm font-bold text-slate-300">{studentDetails?.year || "N/A"}</span>
                  </div>

                  <div className="bg-slate-950/40 p-3.5 rounded-xl border border-slate-850 flex justify-between items-center">
                    <span className="text-xs text-slate-500 font-semibold uppercase">Branch / Dept</span>
                    <span className="text-sm font-bold text-slate-300">{studentDetails?.branch || "N/A"}</span>
                  </div>

                  <div className="bg-slate-950/40 p-3.5 rounded-xl border border-slate-850 flex justify-between items-center">
                    <span className="text-xs text-slate-500 font-semibold uppercase">Access Permission</span>
                    <span className="text-[10px] bg-blue-600/10 text-blue-400 border border-blue-500/20 px-2 py-0.5 rounded font-bold uppercase">
                      Student Validated
                    </span>
                  </div>
                </div>
              </div>

              <div className="w-full mt-8 pt-4 border-t border-slate-800/40">
                <span className="text-[10px] text-slate-500 block">System Identifier: {studentDetails?.id || "N/A"}</span>
              </div>
            </div>

            {/* Right Column: Attendance Verification Status */}
            <div className="lg:col-span-8 bg-slate-900/60 backdrop-blur-xl border border-slate-800 rounded-3xl p-8 shadow-xl flex flex-col justify-between space-y-6">
              
              <div className="space-y-6">
                {success ? (
                  <div className="bg-emerald-500/5 border border-emerald-500/25 p-6 rounded-3xl flex items-center gap-4">
                    <div className="w-12 h-12 bg-emerald-500/10 rounded-full flex items-center justify-center text-emerald-400 text-2xl font-bold shrink-0">
                      ✓
                    </div>
                    <div>
                      <h2 className="text-2xl font-bold text-emerald-450">Checked In</h2>
                      <p className="text-slate-350 text-sm mt-0.5">
                        Your attendance has been validated for class subject <strong className="text-white">{session?.subject}</strong>.
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="bg-blue-500/5 border border-blue-500/20 p-6 rounded-3xl flex items-center gap-4">
                    <div className="w-12 h-12 bg-blue-500/10 rounded-full flex items-center justify-center text-blue-400 text-2xl font-bold shrink-0">
                      📅
                    </div>
                    <div>
                      <h2 className="text-2xl font-bold text-slate-100">Verify Proximity Check-In</h2>
                      <p className="text-slate-350 text-sm mt-0.5">
                        Verify your GPS location is within 80 meters to check in to <strong className="text-white">{session?.subject}</strong>.
                      </p>
                    </div>
                  </div>
                )}

                {/* Info Cards */}
                <div className="grid md:grid-cols-2 gap-4">
                  <div className="bg-slate-950/65 border border-slate-850 p-5 rounded-2xl">
                    <span className="block text-[10px] text-slate-500 font-bold uppercase tracking-wider">Location Status</span>
                    <span className={`text-sm font-extrabold mt-1 block ${
                      locationStatus === "Location Captured" ? "text-emerald-400" :
                      locationStatus === "Permission Denied" ? "text-rose-455" : "text-yellow-500 animate-pulse"
                    }`}>
                      {locationStatus}
                    </span>
                  </div>

                  <div className="bg-slate-950/65 border border-slate-850 p-5 rounded-2xl">
                    <span className="block text-[10px] text-slate-500 font-bold uppercase tracking-wider">Classroom Distance</span>
                    <span className="text-sm font-mono font-bold mt-1 block text-slate-200">
                      {myDistance !== null ? `${Math.round(myDistance)} meters` : "Calculating..."}
                    </span>
                  </div>
                </div>

                {status === "Suspicious" && (
                  <div className="bg-rose-950/40 border border-rose-550/30 p-5 rounded-2xl">
                    <h4 className="text-rose-400 font-bold text-xs flex items-center gap-1.5">
                      <span>⚠️</span> BOUNDARY ALERT
                    </h4>
                    <p className="text-xs text-rose-350 mt-1.5 leading-relaxed">
                      You are detected outside the permitted 95m radius. Return to the classroom immediately to prevent suspension.
                    </p>
                  </div>
                )}

                {/* Logs / Stats Details */}
                <div className="bg-slate-950/40 border border-slate-850 p-6 rounded-2xl space-y-4">
                  <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest border-b border-slate-800 pb-2">Active Session Tracking</h3>
                  <div className="flex justify-between items-center text-xs">
                    <span className="text-slate-400">Class Duration Remaining:</span>
                    <span className={`font-mono font-bold ${classTimeLeft > 0 ? "text-blue-400" : "text-rose-500"}`}>
                      {(() => {
                        if (classTimeLeft <= 0) return "COMPLETED";
                        const h = Math.floor(classTimeLeft / 3600);
                        const m = Math.floor((classTimeLeft % 3600) / 60);
                        const s = classTimeLeft % 60;
                        if (h > 0) {
                          return `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
                        }
                        return `${m}:${String(s).padStart(2, "0")}`;
                      })()}
                    </span>
                  </div>
                  <div className="flex justify-between items-center text-xs">
                    <span className="text-slate-400">Class Tracking Status:</span>
                    <span className={`font-bold px-2 py-0.5 rounded text-[10px] uppercase font-mono ${status === "Suspicious" ? "bg-rose-500/10 text-rose-400 animate-pulse" : "bg-emerald-500/10 text-emerald-400"}`}>
                      {status}
                    </span>
                  </div>
                  {myCoords && (
                    <div className="text-[10px] text-slate-500 font-mono mt-1 text-center border-t border-slate-800/40 pt-3">
                      GPS Coordinates: {myCoords.latitude.toFixed(6)}, {myCoords.longitude.toFixed(6)}
                    </div>
                  )}
                </div>
              </div>

              <div className="space-y-4 pt-4">
                {!success && (
                  <button
                    onClick={submitInitialMarking}
                    disabled={locationStatus !== "Location Captured" || !myCoords || submitting}
                    className="w-full bg-blue-600 hover:bg-blue-500 disabled:bg-slate-800 disabled:text-slate-500 disabled:cursor-not-allowed text-white font-bold py-4 rounded-xl transition-all shadow-md"
                  >
                    {submitting ? "Submitting Check-In..." : locationStatus === "Location Captured" ? "Submit Check-In Proximity" : "Waiting for Location Capture..."}
                  </button>
                )}

                <p className="text-xs text-slate-500 leading-relaxed text-center">
                  🔒 Keeping this tab open ensures your location is validated throughout the class duration. Do not close this page.
                </p>
              </div>

            </div>

          </div>

        </div>
      </div>
    </div>
  );
}

export default MarkAttendancePage;
