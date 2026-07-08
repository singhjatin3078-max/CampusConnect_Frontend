import Sidebar from "../components/Sidebar";
import { useState, useEffect } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import socket from "../socket";

function TeacherAssignmentsPage() {
  const navigate = useNavigate();
  const [assignments, setAssignments] = useState([]);
  const [loading, setLoading] = useState(true);

  // Form states
  const [title, setTitle] = useState("");
  const [isPublishing, setIsPublishing] = useState(false);
  const [description, setDescription] = useState("");
  const [targetYear, setTargetYear] = useState("All");
  const [targetBranch, setTargetBranch] = useState("All");
  const [deadline, setDeadline] = useState("");
  const [allowLateSubmissions, setAllowLateSubmissions] = useState(false);
  const [file, setFile] = useState(null);

  // Edit states
  const [editingId, setEditingId] = useState(null);
  const [editTitle, setEditTitle] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const [editTargetYear, setEditTargetYear] = useState("All");
  const [editTargetBranch, setEditTargetBranch] = useState("All");
  const [editDeadline, setEditDeadline] = useState("");
  const [editAllowLateSubmissions, setEditAllowLateSubmissions] = useState(false);
  const [editFile, setEditFile] = useState(null);

  // Assignment Stats dictionary (key: assignmentId, value: statsObj)
  const [assignmentStats, setAssignmentStats] = useState({});

  useEffect(() => {
    fetchAssignments();

    socket.on("assignment-submitted", fetchAssignments);
    socket.on("new-assignment", fetchAssignments);
    socket.on("assignment-updated", fetchAssignments);
    socket.on("assignment-deleted", fetchAssignments);

    return () => {
      socket.off("assignment-submitted", fetchAssignments);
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
      
      // Fetch stats for each assignment
      res.data.forEach(asn => {
        fetchStats(asn._id);
      });
    } catch (error) {
      console.error("Failed to fetch assignments:", error);
    } finally {
      setLoading(false);
    }
  };

  const fetchStats = async (id) => {
    try {
      const token = localStorage.getItem("token");
      const res = await axios.get(`http://localhost:5000/api/assignments/${id}/stats`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setAssignmentStats(prev => ({ ...prev, [id]: res.data }));
    } catch (error) {
      console.error(`Failed to fetch stats for assignment ${id}:`, error);
    }
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!title || !description || !deadline || !file) {
      alert("All fields including assignment PDF are required.");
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

    if (isPublishing) return;
    setIsPublishing(true);

    try {
      const token = localStorage.getItem("token");
      const formData = new FormData();
      formData.append("title", title);
      formData.append("description", description);
      formData.append("targetYear", targetYear);
      formData.append("targetBranch", targetBranch);
      formData.append("deadline", deadline);
      formData.append("allowLateSubmissions", allowLateSubmissions);
      formData.append("file", file);

      await axios.post("http://localhost:5000/api/assignments", formData, {
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "multipart/form-data"
        }
      });

      alert("Assignment published successfully!");
      // Reset form
      setTitle("");
      setDescription("");
      setDeadline("");
      setTargetYear("All");
      setTargetBranch("All");
      setAllowLateSubmissions(false);
      setFile(null);
      // Reset file input element visually
      document.getElementById("create-file-input").value = "";

      fetchAssignments();
    } catch (error) {
      console.error("Failed to create assignment:", error);
      alert(error.response?.data?.message || "Failed to publish assignment");
    } finally {
      setIsPublishing(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this assignment and all submissions?")) return;

    try {
      const token = localStorage.getItem("token");
      await axios.delete(`http://localhost:5000/api/assignments/${id}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      alert("Assignment deleted successfully.");
      fetchAssignments();
    } catch (error) {
      console.error("Failed to delete assignment:", error);
      alert(error.response?.data?.message || "Failed to delete assignment");
    }
  };

  const startEdit = (asn) => {
    const isExpired = new Date() > new Date(asn.deadline);
    if (isExpired) {
      alert("Cannot edit assignment after the deadline has passed.");
      return;
    }
    setEditingId(asn._id);
    setEditTitle(asn.title);
    setEditDescription(asn.description);
    setEditTargetYear(asn.targetYear || "All");
    setEditTargetBranch(asn.targetBranch || "All");
    // format date for datetime-local input
    const localDate = new Date(asn.deadline).toISOString().substring(0, 16);
    setEditDeadline(localDate);
    setEditAllowLateSubmissions(asn.allowLateSubmissions);
    setEditFile(null);
  };

  const handleUpdate = async (e) => {
    e.preventDefault();
    if (editFile) {
      // Validate only PDF files
      if (editFile.type !== "application/pdf" && !editFile.name.toLowerCase().endsWith(".pdf")) {
        alert("Only PDF files are accepted.");
        return;
      }

      // Validate size limit of 15 MB
      const maxLimit = 15 * 1024 * 1024; // 15 MB
      if (editFile.size > maxLimit) {
        alert("File size too large. Maximum is 15 MB.");
        return;
      }
    }

    try {
      const token = localStorage.getItem("token");
      const formData = new FormData();
      formData.append("title", editTitle);
      formData.append("description", editDescription);
      formData.append("targetYear", editTargetYear);
      formData.append("targetBranch", editTargetBranch);
      formData.append("deadline", editDeadline);
      formData.append("allowLateSubmissions", editAllowLateSubmissions);
      if (editFile) {
        formData.append("file", editFile);
      }

      await axios.put(`http://localhost:5000/api/assignments/${editingId}`, formData, {
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "multipart/form-data"
        }
      });

      alert("Assignment updated successfully!");
      setEditingId(null);
      fetchAssignments();
    } catch (error) {
      console.error("Failed to update assignment:", error);
      alert(error.response?.data?.message || "Failed to update assignment");
    }
  };

  return (
    <div className="min-h-screen bg-[#0B1120] flex flex-col lg:flex-row assignments-page">
      <Sidebar role="teacher" active="Assignments" />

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
          
          <div className="flex justify-between items-center">
            <div>
              <h1 className="text-4xl font-extrabold text-white mb-2 tracking-tight border-l-4 border-blue-500 pl-3">Assignments Management</h1>
              <p className="text-slate-400">Create, monitor, and grade student assignments.</p>
            </div>
          </div>

          <div className="grid lg:grid-cols-12 gap-8">
            
            {/* Left: Form column */}
            <div className="lg:col-span-5 space-y-8">
              
              {/* Create Form */}
              {!editingId ? (
                <div className="bg-slate-900/60 backdrop-blur-xl border border-slate-800 rounded-3xl p-6 shadow-xl">
                  <h2 className="text-2xl font-extrabold text-white mb-4 tracking-tight border-l-4 border-indigo-500 pl-3">Create Assignment</h2>
                  <form onSubmit={handleCreate} className="space-y-4">
                    <div>
                      <label className="block mb-1.5 text-sm font-medium text-slate-300">Title</label>
                      <input
                        type="text"
                        placeholder="e.g. DBMS Lab Assignment 1"
                        value={title}
                        onChange={(e) => setTitle(e.target.value)}
                        className="w-full bg-slate-800/40 border border-slate-700/50 text-white placeholder-slate-500 p-3 rounded-xl outline-none focus:ring-2 focus:ring-blue-500 transition-all text-sm"
                        required
                      />
                    </div>

                    <div>
                      <label className="block mb-1.5 text-sm font-medium text-slate-300">Description</label>
                      <textarea
                        rows="3"
                        placeholder="Provide details and instructions..."
                        value={description}
                        onChange={(e) => setDescription(e.target.value)}
                        className="w-full bg-slate-800/40 border border-slate-700/50 text-white placeholder-slate-500 p-3 rounded-xl outline-none focus:ring-2 focus:ring-blue-500 transition-all text-sm resize-none"
                        required
                      ></textarea>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block mb-1.5 text-sm font-medium text-slate-300">Target Year</label>
                        <select
                          value={targetYear}
                          onChange={(e) => setTargetYear(e.target.value)}
                          className="w-full bg-slate-800/40 border border-slate-700/50 text-white p-3 rounded-xl outline-none focus:ring-2 focus:ring-blue-500 transition-all text-sm"
                        >
                          <option value="All" className="bg-slate-950">All Years</option>
                          <option value="First Year" className="bg-slate-950">First Year</option>
                          <option value="Second Year" className="bg-slate-950">Second Year</option>
                          <option value="Third Year" className="bg-slate-950">Third Year</option>
                          <option value="Fourth Year" className="bg-slate-950">Fourth Year</option>
                        </select>
                      </div>

                      <div>
                        <label className="block mb-1.5 text-sm font-medium text-slate-300">Target Branch</label>
                        <select
                          value={targetBranch}
                          onChange={(e) => setTargetBranch(e.target.value)}
                          className="w-full bg-slate-800/40 border border-slate-700/50 text-white p-3 rounded-xl outline-none focus:ring-2 focus:ring-blue-500 transition-all text-sm"
                        >
                          <option value="All" className="bg-slate-950">All Branches</option>
                          <option value="CSE" className="bg-slate-950">CSE</option>
                          <option value="ECE" className="bg-slate-950">ECE</option>
                          <option value="IT" className="bg-slate-950">IT</option>
                          <option value="AIML" className="bg-slate-950">AIML</option>
                          <option value="Other" className="bg-slate-950">Other</option>
                        </select>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block mb-1.5 text-sm font-medium text-slate-300">Allow Late Submissions</label>
                        <select
                          value={allowLateSubmissions ? "true" : "false"}
                          onChange={(e) => setAllowLateSubmissions(e.target.value === "true")}
                          className="w-full bg-slate-800/40 border border-slate-700/50 text-white p-3 rounded-xl outline-none focus:ring-2 focus:ring-blue-500 transition-all text-sm"
                        >
                          <option value="false" className="bg-slate-950">No</option>
                          <option value="true" className="bg-slate-950">Yes</option>
                        </select>
                      </div>

                      <div>
                        <label className="block mb-1.5 text-sm font-medium text-slate-300">Deadline</label>
                        <input
                          type="datetime-local"
                          value={deadline}
                          onChange={(e) => setDeadline(e.target.value)}
                          className="w-full bg-slate-800/40 border border-slate-700/50 text-white p-3 rounded-xl outline-none focus:ring-2 focus:ring-blue-500 transition-all text-sm"
                          required
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block mb-1.5 text-sm font-medium text-slate-300">Upload PDF</label>
                      <input
                        id="create-file-input"
                        type="file"
                        accept=".pdf"
                        onChange={(e) => setFile(e.target.files[0])}
                        className="w-full text-slate-300 text-sm file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-blue-600 file:text-white hover:file:bg-blue-500 cursor-pointer"
                        required
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={isPublishing}
                      className="w-full bg-blue-600 hover:bg-blue-500 disabled:bg-slate-700 disabled:cursor-not-allowed shadow-md shadow-blue-600/20 text-white py-3 rounded-xl font-semibold transition-all text-sm mt-2"
                    >
                      {isPublishing ? "Publishing assignment..." : "Publish Assignment"}
                    </button>
                  </form>
                </div>
              ) : (
                /* Edit Form */
                <div className="bg-slate-900/60 backdrop-blur-xl border border-blue-500/30 rounded-3xl p-6 shadow-xl shadow-blue-500/5">
                  <div className="flex justify-between items-center mb-4">
                    <h2 className="text-2xl font-bold text-white">Edit Assignment</h2>
                    <button 
                      onClick={() => setEditingId(null)}
                      className="text-slate-400 hover:text-white text-xs font-semibold"
                    >
                      Cancel
                    </button>
                  </div>
                  <form onSubmit={handleUpdate} className="space-y-4">
                    <div>
                      <label className="block mb-1.5 text-sm font-medium text-slate-300">Title</label>
                      <input
                        type="text"
                        value={editTitle}
                        onChange={(e) => setEditTitle(e.target.value)}
                        className="w-full bg-slate-800/40 border border-slate-700/50 text-white p-3 rounded-xl outline-none focus:ring-2 focus:ring-blue-500 transition-all text-sm"
                        required
                      />
                    </div>

                    <div>
                      <label className="block mb-1.5 text-sm font-medium text-slate-300">Description</label>
                      <textarea
                        rows="3"
                        value={editDescription}
                        onChange={(e) => setEditDescription(e.target.value)}
                        className="w-full bg-slate-800/40 border border-slate-700/50 text-white p-3 rounded-xl outline-none focus:ring-2 focus:ring-blue-500 transition-all text-sm resize-none"
                        required
                      ></textarea>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block mb-1.5 text-sm font-medium text-slate-300">Target Year</label>
                        <select
                          value={editTargetYear}
                          onChange={(e) => setEditTargetYear(e.target.value)}
                          className="w-full bg-slate-800/40 border border-slate-700/50 text-white p-3 rounded-xl outline-none focus:ring-2 focus:ring-blue-500 transition-all text-sm"
                        >
                          <option value="All" className="bg-slate-950">All Years</option>
                          <option value="First Year" className="bg-slate-950">First Year</option>
                          <option value="Second Year" className="bg-slate-950">Second Year</option>
                          <option value="Third Year" className="bg-slate-950">Third Year</option>
                          <option value="Fourth Year" className="bg-slate-950">Fourth Year</option>
                        </select>
                      </div>

                      <div>
                        <label className="block mb-1.5 text-sm font-medium text-slate-300">Target Branch</label>
                        <select
                          value={editTargetBranch}
                          onChange={(e) => setEditTargetBranch(e.target.value)}
                          className="w-full bg-slate-800/40 border border-slate-700/50 text-white p-3 rounded-xl outline-none focus:ring-2 focus:ring-blue-500 transition-all text-sm"
                        >
                          <option value="All" className="bg-slate-950">All Branches</option>
                          <option value="CSE" className="bg-slate-950">CSE</option>
                          <option value="ECE" className="bg-slate-950">ECE</option>
                          <option value="IT" className="bg-slate-950">IT</option>
                          <option value="AIML" className="bg-slate-950">AIML</option>
                          <option value="Other" className="bg-slate-950">Other</option>
                        </select>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block mb-1.5 text-sm font-medium text-slate-300">Allow Late Submissions</label>
                        <select
                          value={editAllowLateSubmissions ? "true" : "false"}
                          onChange={(e) => setEditAllowLateSubmissions(e.target.value === "true")}
                          className="w-full bg-slate-800/40 border border-slate-700/50 text-white p-3 rounded-xl outline-none focus:ring-2 focus:ring-blue-500 transition-all text-sm"
                        >
                          <option value="false" className="bg-slate-950">No</option>
                          <option value="true" className="bg-slate-950">Yes</option>
                        </select>
                      </div>

                      <div>
                        <label className="block mb-1.5 text-sm font-medium text-slate-300">Deadline</label>
                        <input
                          type="datetime-local"
                          value={editDeadline}
                          onChange={(e) => setEditDeadline(e.target.value)}
                          className="w-full bg-slate-800/40 border border-slate-700/50 text-white p-3 rounded-xl outline-none focus:ring-2 focus:ring-blue-500 transition-all text-sm"
                          required
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block mb-1.5 text-sm font-medium text-slate-300">Replace PDF (Optional)</label>
                      <input
                        type="file"
                        accept=".pdf"
                        onChange={(e) => setEditFile(e.target.files[0])}
                        className="w-full text-slate-300 text-sm file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-blue-600 file:text-white hover:file:bg-blue-500 cursor-pointer"
                      />
                    </div>

                    <button
                      type="submit"
                      className="w-full bg-blue-600 hover:bg-blue-500 shadow-md shadow-blue-600/20 text-white py-3 rounded-xl font-semibold transition-all text-sm mt-2"
                    >
                      Save Changes
                    </button>
                  </form>
                </div>
              )}

            </div>

            {/* Right: Assignments List */}
            <div className="lg:col-span-7 space-y-6">
              <h2 className="text-2xl font-extrabold text-white tracking-tight border-l-4 border-indigo-500 pl-3">Active Assignments</h2>

              {loading ? (
                <p className="text-slate-400 text-center py-12">Loading assignments...</p>
              ) : assignments.length === 0 ? (
                <div className="bg-slate-900/40 border border-slate-800 rounded-3xl p-12 text-center">
                  <p className="text-slate-500 text-lg">No assignments published yet.</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {assignments.map(asn => {
                    const stats = assignmentStats[asn._id] || { totalStudents: 0, submitted: 0, pending: 0, lateSubmissions: 0 };
                    const isExpired = new Date() > new Date(asn.deadline);

                    return (
                      <div 
                        key={asn._id} 
                        className={`bg-slate-900/60 border rounded-2xl p-5 hover:border-slate-700/80 transition-all duration-300 ${
                          isExpired ? "border-slate-800/80" : "border-slate-800"
                        }`}
                      >
                        <div className="flex justify-between items-start gap-4 mb-2">
                          <div>
                            <h3 className="font-bold text-white text-lg flex items-center gap-2">
                              {asn.title}
                              {isExpired && (
                                <span className="text-[10px] bg-red-500/10 text-red-400 border border-red-500/20 px-2 py-0.5 rounded-full font-semibold">
                                  Expired
                                </span>
                              )}
                            </h3>
                            <p className="text-slate-400 text-xs mt-1">
                              Year: <strong className="text-slate-300">{asn.targetYear || "All"}</strong> • Branch: <strong className="text-slate-300">{asn.targetBranch || "All"}</strong> • Late: <strong className="text-slate-300">{asn.allowLateSubmissions ? "Allowed" : "No"}</strong>
                            </p>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <button
                              onClick={() => startEdit(asn)}
                              className={`p-1.5 rounded transition-all text-xs font-semibold ${
                                isExpired 
                                  ? "text-slate-600 cursor-not-allowed" 
                                  : "text-blue-400 hover:bg-slate-800/40 hover:text-blue-300"
                              }`}
                              disabled={isExpired}
                              title={isExpired ? "Cannot edit after deadline" : "Edit assignment"}
                            >
                              Edit
                            </button>
                            <button
                              onClick={() => handleDelete(asn._id)}
                              className="text-rose-400 hover:text-rose-300 p-1.5 rounded hover:bg-slate-800/40 transition-all text-xs font-semibold"
                            >
                              Delete
                            </button>
                          </div>
                        </div>

                        <p className="text-slate-300 text-sm mb-4 line-clamp-3">{asn.description}</p>

                        {/* Stats Dashboard */}
                        <div className="grid grid-cols-4 gap-2 bg-slate-950/40 border border-slate-800/60 rounded-xl p-3 text-center mb-4">
                          <div>
                            <div className="text-slate-400 text-[10px] uppercase font-bold tracking-wider">Total</div>
                            <div className="text-slate-200 text-base font-bold mt-0.5">{stats.totalStudents}</div>
                          </div>
                          <div>
                            <div className="text-green-400 text-[10px] uppercase font-bold tracking-wider">Submitted</div>
                            <div className="text-green-300 text-base font-bold mt-0.5">{stats.submitted}</div>
                          </div>
                          <div>
                            <div className="text-yellow-400 text-[10px] uppercase font-bold tracking-wider">Pending</div>
                            <div className="text-yellow-300 text-base font-bold mt-0.5">{stats.pending}</div>
                          </div>
                          <div>
                            <div className="text-red-400 text-[10px] uppercase font-bold tracking-wider">Late</div>
                            <div className="text-red-300 text-base font-bold mt-0.5">{stats.lateSubmissions}</div>
                          </div>
                        </div>

                        <div className="flex justify-between items-center text-xs text-slate-400 pt-1">
                          <span>Deadline: <strong className="text-slate-300">{new Date(asn.deadline).toLocaleString()}</strong></span>
                          <div className="flex items-center gap-3">
                            <a
                              href={`/pdf-viewer?url=${encodeURIComponent(asn.assignmentPdfUrl)}&name=${encodeURIComponent(asn.title)}`}
                              className="text-blue-400 hover:text-blue-300 font-semibold hover:underline"
                            >
                              View PDF
                            </a>
                            <button
                              onClick={() => navigate(`/teacher-assignments/${asn._id}/submissions`)}
                              className="bg-slate-800 hover:bg-slate-750 text-slate-200 hover:text-white px-3 py-1.5 rounded-lg border border-slate-700/30 transition-colors font-medium"
                            >
                              View Submissions
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

          </div>

        </div>
      </div>
    </div>
  );
}

export default TeacherAssignmentsPage;
