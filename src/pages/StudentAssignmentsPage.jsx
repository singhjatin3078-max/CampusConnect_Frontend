import Sidebar from "../components/Sidebar";
import { useState, useEffect } from "react";
import axios from "axios";
import socket from "../socket";
import { useNavigate } from "react-router-dom";

function StudentAssignmentsPage() {
  const navigate = useNavigate();
  const [assignments, setAssignments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submittingId, setSubmittingId] = useState(null);
  const [selectedFiles, setSelectedFiles] = useState({});
  const [now, setNow] = useState(new Date());

  useEffect(() => {
    fetchAssignments();

    socket.on("new-assignment", fetchAssignments);
    socket.on("assignment-updated", fetchAssignments);
    socket.on("assignment-deleted", fetchAssignments);
    
    // Timer to update countdown every second
    const timer = setInterval(() => {
      setNow(new Date());
    }, 1000);

    return () => {
      clearInterval(timer);
      socket.off("new-assignment", fetchAssignments);
      socket.off("assignment-updated", fetchAssignments);
      socket.off("assignment-deleted", fetchAssignments);
    };
  }, []);

  const fetchAssignments = async () => {
    try {
      const token = localStorage.getItem("token");
      const res = await axios.get("http://localhost:5000/api/assignments", {
        headers: { Authorization: `Bearer ${token}` }
      });
      setAssignments(res.data);
    } catch (error) {
      console.error("Failed to fetch assignments:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleUpload = async (e, assignmentId) => {
    e.preventDefault();
    const file = selectedFiles[assignmentId];
    if (!file) {
      alert("Please select a solution PDF file to upload.");
      return;
    }

    // Validate only PDF files
    if (file.type !== "application/pdf" && !file.name.toLowerCase().endsWith(".pdf")) {
      alert("Only PDF files are accepted.");
      return;
    }

    // Validate size limit of 15 MB
    const maxLimit = 15 * 1024 * 1024; // 15 MB
    if (file.size > maxLimit) {
      alert("File size too large. Maximum is 15 MB.");
      return;
    }

    setSubmittingId(assignmentId);
    try {
      const token = localStorage.getItem("token");
      const formData = new FormData();
      formData.append("file", file);

      await axios.post(`http://localhost:5000/api/assignments/${assignmentId}/submit`, formData, {
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "multipart/form-data"
        }
      });

      alert("Solution submitted successfully!");
      // Reset selected file for this assignment
      setSelectedFiles(prev => {
        const updated = { ...prev };
        delete updated[assignmentId];
        return updated;
      });
      fetchAssignments();
    } catch (error) {
      console.error("Failed to submit solution:", error);
      alert(error.response?.data?.message || "Failed to submit solution");
    } finally {
      setSubmittingId(null);
    }
  };

  // Helper to format remaining time
  const getCountdown = (deadlineStr) => {
    const diff = new Date(deadlineStr) - now;
    if (diff <= 0) return "Expired";

    const secs = Math.floor(diff / 1000);
    const mins = Math.floor(secs / 60);
    const hours = Math.floor(mins / 60);
    const days = Math.floor(hours / 24);

    if (days > 0) {
      return `${days}d ${hours % 24}h ${mins % 60}m`;
    }
    if (hours > 0) {
      return `${hours}h ${mins % 60}m ${secs % 60}s`;
    }
    return `${mins}m ${secs % 60}s`;
  };

  const getStatusBadge = (status) => {
    if (status === "Submitted On Time") {
      return (
        <span className="px-3.5 py-1.5 text-xs font-bold uppercase tracking-wider bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 rounded-full shadow-lg shadow-emerald-500/5">
          🟢 Submitted On Time
        </span>
      );
    }
    if (status === "Late Submission") {
      return (
        <span className="px-3.5 py-1.5 text-xs font-bold uppercase tracking-wider bg-amber-500/10 border border-amber-500/30 text-amber-400 rounded-full animate-pulse shadow-lg shadow-amber-500/5">
          ⚠️ Late Submission
        </span>
      );
    }
    if (status === "Deadline Passed") {
      return (
        <span className="px-3.5 py-1.5 text-xs font-bold uppercase tracking-wider bg-rose-500/10 border border-rose-500/30 text-rose-450 rounded-full shadow-lg shadow-rose-500/5">
          🛑 Overdue
        </span>
      );
    }
    return (
      <span className="px-3.5 py-1.5 text-xs font-bold uppercase tracking-wider bg-blue-500/10 border border-blue-500/30 text-blue-400 rounded-full shadow-lg shadow-blue-500/5">
        ⏳ Pending
      </span>
    );
  };

  // Group assignments
  const activeAssignments = assignments.filter(asn => new Date(asn.deadline) > now);
  const expiredAssignments = assignments.filter(asn => new Date(asn.deadline) <= now);

  return (
    <div className="min-h-screen bg-[#0B1120] flex flex-col lg:flex-row text-slate-100 assignments-page">
      <Sidebar role="student" active="Assignments" />

      <div className="flex-1 p-8 lg:p-12 overflow-y-auto">
        {/* Back Button */}
        <div className="mb-6 max-w-7xl mx-auto">
          <button
            onClick={() => navigate(-1)}
            className="flex items-center gap-2 px-5 py-2.5 bg-slate-900/60 hover:bg-slate-800 border border-slate-800 rounded-xl text-slate-300 hover:text-white text-sm font-bold transition-all duration-300 shadow-md shadow-black/10"
          >
            ← Back
          </button>
        </div>

        <div className="max-w-7xl mx-auto space-y-10">
          
          {/* Header */}
          <div className="border-b border-slate-800 pb-6">
            <h1 className="text-4xl font-extrabold text-white tracking-tight mb-2 border-l-4 border-blue-500 pl-3">My Assignments</h1>
            <p className="text-slate-400 text-base">View your assigned coursework, download resources, and securely submit solution PDFs.</p>
          </div>

          {loading ? (
            <div className="flex flex-col items-center justify-center py-20 space-y-4">
              <div className="w-12 h-12 border-4 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
              <p className="text-slate-400 text-sm font-semibold">Fetching Assignments...</p>
            </div>
          ) : (
            <div className="space-y-12">
              
              {/* Active Assignments */}
              <div>
                <h2 className="text-2xl font-extrabold text-white mb-6 flex items-center gap-3 tracking-tight border-l-4 border-indigo-500 pl-3">
                  <span>Active Assignments</span>
                  <span className="text-sm bg-blue-600/10 border border-blue-500/20 text-blue-400 px-3 py-1 rounded-full font-bold">
                    {activeAssignments.length}
                  </span>
                </h2>

                {activeAssignments.length === 0 ? (
                  <div className="bg-slate-900/40 border border-slate-800/80 rounded-3xl p-12 text-center text-slate-500 font-medium">
                    No active assignments right now.
                  </div>
                ) : (
                  <div className="grid lg:grid-cols-2 gap-8">
                    {activeAssignments.map(asn => (
                      <div key={asn._id} className="bg-slate-900/50 backdrop-blur-xl border border-slate-800/60 hover:border-slate-700/60 rounded-3xl p-6 flex flex-col justify-between hover:shadow-2xl hover:shadow-blue-500/[0.02] transition-all duration-300">
                        <div>
                          <div className="flex justify-between items-start gap-4 mb-3">
                            <h3 className="font-extrabold text-white text-xl tracking-tight leading-snug">{asn.title}</h3>
                            {getStatusBadge(asn.submissionStatus)}
                          </div>
                          
                          <p className="text-slate-400 text-xs mb-4">
                            Teacher: <strong className="text-slate-300">{asn.teacherId?.name}</strong> • Department: <strong className="text-slate-300">{asn.department}</strong>
                          </p>

                          <p className="text-slate-300 text-sm mb-6 leading-relaxed">{asn.description}</p>
                          
                          {/* Assignment File Card */}
                          <div className="bg-slate-950/50 border border-slate-800/40 rounded-2xl p-4 flex items-center justify-between gap-3 mb-6">
                            <div className="flex items-center gap-3 min-w-0">
                              <div className="p-2 bg-red-500/15 rounded-xl text-red-400 shrink-0 border border-red-500/10">
                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z"></path>
                                </svg>
                              </div>
                              <div className="min-w-0">
                                <span className="text-xs font-bold text-slate-200 block truncate">Assignment PDF</span>
                                <span className="text-[10px] text-slate-500 block">PDF Document</span>
                              </div>
                            </div>
                            <div className="flex gap-3">
                              <a
                                href={`/pdf-viewer?url=${encodeURIComponent(asn.assignmentPdfUrl)}&name=${encodeURIComponent(asn.title)}`}
                                className="bg-slate-900 hover:bg-slate-800 border border-slate-800 text-blue-400 hover:text-blue-300 px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all"
                              >
                                View
                              </a>
                              <a
                                href={asn.assignmentPdfUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-300 hover:text-white px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all"
                              >
                                Download
                              </a>
                            </div>
                          </div>
                        </div>

                        {/* Submission Form */}
                        <div className="border-t border-slate-800/80 pt-5 mt-auto">
                          <div className="flex justify-between items-center text-xs text-slate-500 mb-4">
                            <span>Deadline: <strong className="text-slate-400 font-semibold">{new Date(asn.deadline).toLocaleString()}</strong></span>
                            <span className="text-blue-400 font-bold bg-blue-500/5 px-2.5 py-0.5 rounded-lg border border-blue-500/10">
                              ⏳ {getCountdown(asn.deadline)}
                            </span>
                          </div>

                          <form onSubmit={(e) => handleUpload(e, asn._id)} className="space-y-4">
                            {asn.submissionDetails && (
                              <div className="bg-slate-950/40 border border-slate-800/40 rounded-2xl p-3.5 flex items-center justify-between text-xs text-slate-400">
                                <span className="truncate max-w-[180px]">Submitted: <strong className="text-green-400">Solution.pdf</strong></span>
                                <div className="flex gap-3">
                                  <a
                                    href={`/pdf-viewer?url=${encodeURIComponent(asn.submissionDetails.solutionPdfUrl)}&name=My_Solution`}
                                    className="text-blue-400 hover:text-blue-350 font-bold"
                                  >
                                    View
                                  </a>
                                  <a
                                    href={asn.submissionDetails.solutionPdfUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="text-slate-350 hover:text-white font-bold"
                                  >
                                    Download
                                  </a>
                                </div>
                              </div>
                            )}

                            <div className="flex items-center gap-3">
                              {/* Custom Styled Upload Trigger */}
                              <label className="flex-1 flex items-center justify-center gap-2 border border-dashed border-slate-700 hover:border-blue-500/50 bg-slate-950/40 hover:bg-slate-950/60 text-slate-400 hover:text-white px-4 py-2.5 rounded-xl text-xs font-semibold cursor-pointer transition-all duration-300">
                                <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
                                </svg>
                                <span className="truncate max-w-[150px]">{selectedFiles[asn._id]?.name || (asn.submissionDetails ? "Replace PDF" : "Choose PDF")}</span>
                                <input
                                  type="file"
                                  accept=".pdf"
                                  className="hidden"
                                  onChange={(e) => {
                                    const file = e.target.files[0];
                                    if (file) {
                                      setSelectedFiles(prev => ({ ...prev, [asn._id]: file }));
                                    }
                                  }}
                                />
                              </label>
                              
                              <button
                                type="submit"
                                className="bg-blue-600 hover:bg-blue-500 text-white px-5 py-2.5 rounded-xl text-xs font-bold shadow-lg shadow-blue-600/10 hover:shadow-blue-500/30 transition-all shrink-0 cursor-pointer"
                                disabled={submittingId === asn._id || !selectedFiles[asn._id]}
                              >
                                {submittingId === asn._id ? "Uploading..." : asn.submissionDetails ? "Resubmit" : "Submit"}
                              </button>
                            </div>
                          </form>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Expired Assignments */}
              <div>
                <h2 className="text-2xl font-extrabold text-white mb-6 flex items-center gap-3 tracking-tight border-l-4 border-rose-500 pl-3">
                  <span>Expired Assignments</span>
                  <span className="text-sm bg-red-600/10 border border-red-500/20 text-red-400 px-3 py-1 rounded-full font-bold">
                    {expiredAssignments.length}
                  </span>
                </h2>

                {expiredAssignments.length === 0 ? (
                  <div className="bg-slate-900/40 border border-slate-800/80 rounded-3xl p-12 text-center text-slate-500 font-medium">
                    No expired assignments.
                  </div>
                ) : (
                  <div className="grid lg:grid-cols-2 gap-8">
                    {expiredAssignments.map(asn => (
                      <div key={asn._id} className="bg-slate-900/40 border border-slate-800/60 hover:border-slate-700/60 rounded-3xl p-6 flex flex-col justify-between hover:shadow-xl transition-all duration-300 opacity-90">
                        <div>
                          <div className="flex justify-between items-start gap-4 mb-3">
                            <h3 className="font-extrabold text-slate-300 text-xl tracking-tight leading-snug">{asn.title}</h3>
                            {getStatusBadge(asn.submissionStatus)}
                          </div>
                          
                          <p className="text-slate-400 text-xs mb-4">
                            Teacher: <strong className="text-slate-350">{asn.teacherId?.name}</strong> • Department: <strong className="text-slate-350">{asn.department}</strong>
                          </p>

                          <p className="text-slate-400 text-sm mb-6 leading-relaxed line-clamp-2">{asn.description}</p>
                          
                          {/* Assignment File Card */}
                          <div className="bg-slate-950/50 border border-slate-800/40 rounded-2xl p-4 flex items-center justify-between gap-3 mb-6">
                            <div className="flex items-center gap-3 min-w-0">
                              <div className="p-2 bg-red-500/10 rounded-xl text-red-400 shrink-0 border border-red-500/5">
                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z"></path>
                                </svg>
                              </div>
                              <div className="min-w-0">
                                <span className="text-xs font-bold text-slate-300 block truncate">Assignment PDF</span>
                                <span className="text-[10px] text-slate-500 block">PDF Document</span>
                              </div>
                            </div>
                            <div className="flex gap-3">
                              <a
                                href={`/pdf-viewer?url=${encodeURIComponent(asn.assignmentPdfUrl)}&name=${encodeURIComponent(asn.title)}`}
                                className="bg-slate-900 hover:bg-slate-800 border border-slate-800 text-blue-400 hover:text-blue-300 px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all"
                              >
                                View
                              </a>
                            </div>
                          </div>
                        </div>

                        {/* Submission controls */}
                        <div className="border-t border-slate-800/80 pt-5 mt-auto">
                          <p className="text-xs text-slate-500 mb-4">Deadline passed: <strong className="text-slate-400 font-semibold">{new Date(asn.deadline).toLocaleString()}</strong></p>

                          {asn.submissionDetails ? (
                            <div className="space-y-3">
                              <div className="bg-slate-950/20 border border-slate-800/40 rounded-xl p-3.5 flex items-center justify-between text-xs text-slate-400">
                                <span className="truncate max-w-[180px]">Submitted: <strong className="text-green-400">Solution.pdf</strong></span>
                                <div className="flex gap-3">
                                  <a
                                    href={`/pdf-viewer?url=${encodeURIComponent(asn.submissionDetails.solutionPdfUrl)}&name=My_Solution`}
                                    className="text-blue-400 hover:text-blue-350 font-bold"
                                  >
                                    View
                                  </a>
                                </div>
                              </div>
                              <div className="text-emerald-500/90 text-xs font-bold py-2 text-center bg-emerald-500/5 border border-emerald-500/10 rounded-2xl">
                                Submission Locked ({asn.submissionStatus === "Submitted On Time" ? "On-Time Submission" : "Late Submission"} recorded)
                              </div>
                            </div>
                          ) : asn.allowLateSubmissions ? (
                            <div className="space-y-3">
                              <p className="text-[10px] text-yellow-500/80 mb-2 font-medium">⚠️ Late submissions are allowed for this assignment.</p>
                              
                              <form onSubmit={(e) => handleUpload(e, asn._id)} className="flex items-center gap-3">
                                {/* Custom Styled Upload Trigger */}
                                <label className="flex-1 flex items-center justify-center gap-2 border border-dashed border-slate-700 hover:border-yellow-500/30 bg-slate-950/40 hover:bg-slate-950/60 text-slate-400 hover:text-white px-4 py-2.5 rounded-xl text-xs font-semibold cursor-pointer transition-all duration-300">
                                  <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
                                  </svg>
                                  <span className="truncate max-w-[150px]">{selectedFiles[asn._id]?.name || "Choose Solution PDF"}</span>
                                  <input
                                    type="file"
                                    accept=".pdf"
                                    className="hidden"
                                    onChange={(e) => {
                                      const file = e.target.files[0];
                                      if (file) {
                                        setSelectedFiles(prev => ({ ...prev, [asn._id]: file }));
                                      }
                                    }}
                                  />
                                </label>
                                
                                <button
                                  type="submit"
                                  className="bg-yellow-600 hover:bg-yellow-500 text-white px-5 py-2.5 rounded-xl text-xs font-bold shadow transition-all shrink-0 cursor-pointer"
                                  disabled={submittingId === asn._id || !selectedFiles[asn._id]}
                                >
                                  {submittingId === asn._id ? "Uploading..." : "Submit Late"}
                                </button>
                              </form>
                            </div>
                          ) : (
                            <div className="text-red-500/90 text-xs font-bold py-2 text-center bg-red-500/5 border border-red-500/10 rounded-2xl">
                              Deadline Passed. Submission Closed.
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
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

export default StudentAssignmentsPage;
