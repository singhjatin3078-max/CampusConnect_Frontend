import Sidebar from "../components/Sidebar";
import { useState, useEffect } from "react";
import axios from "axios";
import { useParams, useNavigate } from "react-router-dom";
import socket from "../socket";

function TeacherViewSubmissionsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  
  const [submissions, setSubmissions] = useState([]);
  const [assignment, setAssignment] = useState(null);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("All"); // All, On Time, Late Submission, Missing

  useEffect(() => {
    fetchAssignmentDetails();
  }, [id]);

  useEffect(() => {
    fetchSubmissions();

    const handleSubmission = (data) => {
      if (data.assignmentId === id) {
        fetchSubmissions();
      }
    };

    socket.on("assignment-submitted", handleSubmission);

    return () => {
      socket.off("assignment-submitted", handleSubmission);
    };
  }, [id, filter]);

  const fetchAssignmentDetails = async () => {
    try {
      const token = localStorage.getItem("token");
      // Since there's no single assignment fetch endpoint, we get all and filter locally, or check the response
      const res = await axios.get("http://localhost:5000/api/assignments", {
        headers: { Authorization: `Bearer ${token}` }
      });
      const found = res.data.find(asn => asn._id === id);
      setAssignment(found);
    } catch (error) {
      console.error("Failed to fetch assignment details:", error);
    }
  };

  const fetchSubmissions = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem("token");
      const res = await axios.get(`http://localhost:5000/api/assignments/${id}/submissions?filter=${filter}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setSubmissions(res.data);
    } catch (error) {
      console.error("Failed to fetch submissions:", error);
    } finally {
      setLoading(false);
    }
  };

  const getStatusBadge = (status) => {
    if (status === "Submitted On Time") {
      return (
        <span className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider bg-green-500/10 border border-green-500/25 text-green-400 rounded-full">
          On Time
        </span>
      );
    }
    if (status === "Late Submission") {
      return (
        <span className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider bg-red-500/10 border border-red-500/25 text-red-400 rounded-full">
          Late Submission
        </span>
      );
    }
    if (status === "Missing Submission") {
      return (
        <span className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider bg-yellow-500/10 border border-yellow-500/25 text-yellow-400 rounded-full">
          Missing
        </span>
      );
    }
    return (
      <span className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider bg-slate-800 text-slate-400 rounded-full">
        {status}
      </span>
    );
  };

  return (
    <div className="min-h-screen bg-[#0B1120] flex flex-col lg:flex-row">
      <Sidebar role="teacher" active="Assignments" />

      <div className="flex-1 p-8 overflow-y-auto">
        <div className="max-w-7xl mx-auto space-y-6">
          
          {/* Back Button */}
          <div className="mb-6 max-w-7xl">
            <button
              onClick={() => navigate(-1)}
              className="flex items-center gap-2 px-5 py-2.5 bg-slate-900/60 hover:bg-slate-800 border border-slate-800 rounded-xl text-slate-300 hover:text-white text-sm font-bold transition-all duration-300 shadow-md shadow-black/10"
            >
              ← Back
            </button>
          </div>

          {assignment && (
            <div className="bg-slate-900/40 border border-slate-800 p-6 rounded-2xl">
              <h1 className="text-2xl font-extrabold text-white mb-2 tracking-tight border-l-4 border-blue-500 pl-3">{assignment.title}</h1>
              <p className="text-slate-400 text-sm mb-4 leading-relaxed">{assignment.description}</p>
              <div className="flex justify-between items-center text-xs text-slate-500">
                <span>Deadline: <strong className="text-slate-350">{new Date(assignment.deadline).toLocaleString()}</strong></span>
                <span>Department: <strong className="text-slate-350">{assignment.department}</strong></span>
              </div>
            </div>
          )}

          <div className="bg-slate-900/60 backdrop-blur-xl border border-slate-800 rounded-3xl p-6 shadow-xl">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
              <div>
                <h2 className="text-xl font-extrabold text-white tracking-tight border-l-4 border-indigo-500 pl-3">Student Submissions</h2>
                <p className="text-slate-400 text-xs mt-1">Review student PDF solutions.</p>
              </div>

              {/* Filter Tabs */}
              <div className="flex bg-slate-950/60 border border-slate-800 rounded-xl p-1 shrink-0">
                {["All", "On Time", "Late Submission", "Missing"].map(tab => (
                  <button
                    key={tab}
                    onClick={() => setFilter(tab)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                      filter === tab
                        ? "bg-blue-600 text-white shadow-md shadow-blue-600/10"
                        : "text-slate-400 hover:text-white"
                    }`}
                  >
                    {tab === "On Time" ? "On Time" : tab === "Late Submission" ? "Late" : tab}
                  </button>
                ))}
              </div>
            </div>

            {loading ? (
              <p className="text-slate-400 text-center py-12">Loading submissions...</p>
            ) : submissions.length === 0 ? (
              <div className="text-center py-12 text-slate-500">
                No submissions matching the filter.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm text-slate-300">
                  <thead className="bg-slate-950/40 text-slate-400 text-xs font-bold uppercase tracking-wider">
                    <tr>
                      <th className="px-6 py-4 rounded-l-xl">Student Name</th>
                      <th className="px-6 py-4">Student Email</th>
                      <th className="px-6 py-4">Year</th>
                      <th className="px-6 py-4">Branch</th>
                      <th className="px-6 py-4">Submission Time</th>
                      <th className="px-6 py-4">Status</th>
                      <th className="px-6 py-4 rounded-r-xl text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/50">
                    {submissions.map((sub, idx) => (
                      <tr key={idx} className="hover:bg-slate-800/10 transition-colors">
                        <td className="px-6 py-4 font-bold text-slate-100">{sub.studentName}</td>
                        <td className="px-6 py-4 text-slate-400">{sub.studentEmail}</td>
                        <td className="px-6 py-4 text-slate-400">{sub.studentYear || "—"}</td>
                        <td className="px-6 py-4 text-slate-400">{sub.studentBranch || "—"}</td>
                        <td className="px-6 py-4 text-slate-400">
                          {sub.submissionTime ? new Date(sub.submissionTime).toLocaleString() : "—"}
                        </td>
                        <td className="px-6 py-4">{getStatusBadge(sub.status)}</td>
                        <td className="px-6 py-4 text-right">
                          {sub.solutionPdfUrl ? (
                            <div className="flex items-center justify-end gap-2.5">
                              <a
                                href={`/pdf-viewer?url=${encodeURIComponent(sub.solutionPdfUrl)}&name=${encodeURIComponent(sub.studentName + "_Solution")}`}
                                className="text-blue-400 hover:text-blue-300 font-semibold"
                              >
                                View
                              </a>
                              <a
                                href={sub.solutionPdfUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="bg-slate-800 hover:bg-slate-750 text-slate-200 hover:text-white px-2.5 py-1.5 rounded-lg border border-slate-700/30 transition-colors text-xs font-semibold inline-flex items-center gap-1"
                              >
                                <svg className="w-3 h-3 text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"></path></svg>
                                Download
                              </a>
                            </div>
                          ) : (
                            <span className="text-slate-600 text-xs font-semibold">No Solution</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

          </div>

        </div>
      </div>
    </div>
  );
}

export default TeacherViewSubmissionsPage;
