import Sidebar from "../components/Sidebar";
import { useState, useEffect } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, Trash2, Megaphone, Calendar, Clock } from "lucide-react";

function SendNoticePage() {
  const navigate = useNavigate();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [targetYear, setTargetYear] = useState("All");
  const [targetBranch, setTargetBranch] = useState("All");
  const [priority, setPriority] = useState("Medium");
  const [deadline, setDeadline] = useState("");
  const [myNotices, setMyNotices] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchMyNotices();
  }, []);

  const fetchMyNotices = async () => {
    try {
      const token = localStorage.getItem("token");
      const res = await axios.get("http://localhost:5000/api/notices/my-notices", {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      setMyNotices(res.data);
    } catch (error) {
      console.error("Failed to fetch notices:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleNotice = async () => {
    try {
      if (!title || !description || !deadline) {
        alert("Please enter title, message and deadline date");
        return;
      }

      const token = localStorage.getItem("token");
      await axios.post(
        "http://localhost:5000/api/notices",
        {
          title,
          description,
          targetYear,
          targetBranch,
          priority,
          deadline,
        },
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      alert("Notice Posted Successfully");

      setTitle("");
      setDescription("");
      setTargetYear("All");
      setTargetBranch("All");
      setPriority("Medium");
      setDeadline("");

      fetchMyNotices();

    } catch (error) {
      console.error(error);
      alert(
        error.response?.data?.message ||
        "Failed to post notice"
      );
    }
  };

  const handleDeleteNotice = async (id) => {
    if (!window.confirm("Are you sure you want to delete this notice?")) return;
    try {
      const token = localStorage.getItem("token");
      await axios.delete(`http://localhost:5000/api/notices/${id}`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      alert("Notice deleted successfully");
      fetchMyNotices();
    } catch (error) {
      console.error(error);
      alert(error.response?.data?.message || "Failed to delete notice");
    }
  };

  const getPriorityBadgeStyle = (priority) => {
    if (priority === "High") return "bg-rose-500/5 border border-rose-500/10 text-rose-400";
    if (priority === "Medium") return "bg-amber-500/5 border border-amber-500/10 text-amber-400";
    return "bg-emerald-500/5 border border-emerald-500/10 text-emerald-400";
  };

  return (
    <div className="min-h-screen bg-[#0B1120] text-slate-100 flex flex-col lg:flex-row font-sans antialiased">
      {/* Sidebar */}
      <Sidebar role="teacher" active="Send Notice" />

      {/* Main Container */}
      <div className="flex-1 flex flex-col min-w-0">
        
        {/* Main Content Viewport */}
        <main className="flex-1 p-8 max-w-[1400px] w-full mx-auto space-y-6">
          
          {/* Back Button Row */}
          <div className="flex items-center justify-between">
            <button
              onClick={() => navigate(-1)}
              className="flex items-center gap-2 px-3 py-1.5 bg-slate-900/40 hover:bg-slate-800/80 border border-slate-800/80 rounded-xl text-slate-400 hover:text-white text-xs font-bold transition-all duration-200 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Back
            </button>
          </div>

          {/* Form & History 2-Column Split (50% / 50%) */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-start">
            
            {/* Left Column: Post Notice Form Card */}
            <section className="bg-slate-900/40 backdrop-blur-xl border border-slate-800/60 rounded-2xl p-6 shadow-sm space-y-6">
              <div>
                <h1 className="text-xl font-extrabold text-white tracking-tight flex items-center gap-2">
                  <Megaphone className="w-5 h-5 text-blue-400" /> Send Notice
                </h1>
                <p className="text-slate-450 mt-1.5 text-xs font-medium leading-relaxed">
                  Create official announcements for students and groups.
                </p>
              </div>

              <div className="space-y-4">
                {/* Title Input */}
                <div>
                  <label className="block mb-1.5 text-xs font-bold text-slate-400 uppercase tracking-wider">
                    Notice Title
                  </label>
                  <input
                    type="text"
                    placeholder="Enter notice title"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    className="w-full bg-slate-900/40 border border-slate-800 text-slate-200 placeholder-slate-500 px-4 py-2.5 rounded-xl outline-none focus:border-blue-500/45 transition-all text-sm"
                  />
                </div>

                {/* Target Scope inputs (Year / Branch) */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block mb-1.5 text-xs font-bold text-slate-400 uppercase tracking-wider">
                      Target Year
                    </label>
                    <select
                      value={targetYear}
                      onChange={(e) => setTargetYear(e.target.value)}
                      className="w-full bg-slate-900/45 border border-slate-800 text-slate-200 px-3 py-2.5 rounded-xl outline-none focus:border-blue-500/45 transition-all text-sm cursor-pointer"
                    >
                      <option value="All" className="bg-[#0B1120]">All Years</option>
                      <option value="First Year" className="bg-[#0B1120]">First Year</option>
                      <option value="Second Year" className="bg-[#0B1120]">Second Year</option>
                      <option value="Third Year" className="bg-[#0B1120]">Third Year</option>
                      <option value="Fourth Year" className="bg-[#0B1120]">Fourth Year</option>
                    </select>
                  </div>

                  <div>
                    <label className="block mb-1.5 text-xs font-bold text-slate-400 uppercase tracking-wider">
                      Target Branch
                    </label>
                    <select
                      value={targetBranch}
                      onChange={(e) => setTargetBranch(e.target.value)}
                      className="w-full bg-slate-900/45 border border-slate-800 text-slate-200 px-3 py-2.5 rounded-xl outline-none focus:border-blue-500/45 transition-all text-sm cursor-pointer"
                    >
                      <option value="All" className="bg-[#0B1120]">All Branches</option>
                      <option value="CSE" className="bg-[#0B1120]">CSE</option>
                      <option value="ECE" className="bg-[#0B1120]">ECE</option>
                      <option value="IT" className="bg-[#0B1120]">IT</option>
                      <option value="AIML" className="bg-[#0B1120]">AIML</option>
                      <option value="Other" className="bg-[#0B1120]">Other</option>
                    </select>
                  </div>
                </div>

                {/* Priority Selection */}
                <div>
                  <label className="block mb-1.5 text-xs font-bold text-slate-400 uppercase tracking-wider">
                    Priority
                  </label>
                  <select
                    value={priority}
                    onChange={(e) => setPriority(e.target.value)}
                    className="w-full bg-slate-900/45 border border-slate-800 text-slate-200 px-3 py-2.5 rounded-xl outline-none focus:border-blue-500/45 transition-all text-sm cursor-pointer"
                  >
                    <option value="Low" className="bg-[#0B1120]">Low</option>
                    <option value="Medium" className="bg-[#0B1120]">Medium</option>
                    <option value="High" className="bg-[#0B1120]">High</option>
                  </select>
                </div>

                {/* Expiry Date */}
                <div>
                  <label className="block mb-1.5 text-xs font-bold text-slate-400 uppercase tracking-wider">
                    Expiry / Deadline Date
                  </label>
                  <input
                    type="datetime-local"
                    value={deadline}
                    onChange={(e) => setDeadline(e.target.value)}
                    className="w-full bg-slate-900/40 border border-slate-800 text-slate-200 px-4 py-2.5 rounded-xl outline-none focus:border-blue-500/45 transition-all text-sm [color-scheme:dark]"
                    required
                  />
                </div>

                {/* Message Body */}
                <div>
                  <label className="block mb-1.5 text-xs font-bold text-slate-400 uppercase tracking-wider">
                    Message
                  </label>
                  <textarea
                    rows="6"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Write announcement body..."
                    className="w-full bg-slate-900/40 border border-slate-800 text-slate-200 placeholder-slate-500 px-4 py-3 rounded-xl outline-none focus:border-blue-500/45 transition-all text-sm resize-none"
                  ></textarea>
                </div>

                {/* Post Button */}
                <button
                  onClick={handleNotice}
                  className="w-full bg-blue-600 hover:bg-blue-550 border border-transparent text-white py-3 rounded-xl text-sm font-extrabold shadow-sm hover:shadow transition-all cursor-pointer"
                >
                  Post Notice
                </button>
              </div>
            </section>

            {/* Right Column: Notice History Card */}
            <section className="bg-slate-900/40 backdrop-blur-xl border border-slate-800/60 rounded-2xl p-6 shadow-sm space-y-6">
              <div>
                <h2 className="text-xl font-extrabold text-white tracking-tight flex items-center gap-2">
                  <Calendar className="w-5 h-5 text-emerald-400" /> Notice History
                </h2>
                <p className="text-slate-450 mt-1.5 text-xs font-medium leading-relaxed">
                  View and manage your previously sent notices.
                </p>
              </div>

              {loading ? (
                <p className="text-slate-450 text-center py-12 text-sm">Loading history...</p>
              ) : (
                <div className="space-y-4 max-h-[660px] overflow-y-auto pr-2 scrollbar-thin scrollbar-thumb-slate-800 scrollbar-track-transparent">
                  {myNotices.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-16 text-center">
                      <svg className="w-12 h-12 text-slate-700 mb-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
                      </svg>
                      <p className="text-slate-450 font-bold text-sm">No notices posted yet</p>
                    </div>
                  ) : (
                    myNotices.map((notice) => (
                      <div
                        key={notice._id}
                        className="bg-slate-900/20 border border-slate-800/40 hover:border-slate-700/40 rounded-2xl p-4.5 transition-all duration-200 relative group flex flex-col justify-between gap-3"
                      >
                        <div className="flex justify-between items-start gap-4">
                          <div className="min-w-0">
                            <h3 className="font-extrabold text-slate-200 text-sm truncate">
                              {notice.title}
                            </h3>
                            <p className="text-slate-400 text-xs mt-2 whitespace-pre-wrap leading-relaxed">
                              {notice.description}
                            </p>
                          </div>
                          
                          <div className="flex items-center gap-2 shrink-0">
                            <span className={`text-[9px] px-2 py-0.5 rounded-full font-extrabold uppercase tracking-wider shrink-0 ${getPriorityBadgeStyle(notice.priority)}`}>
                              {notice.priority}
                            </span>
                            
                            {/* Delete Notice Button */}
                            <button
                              onClick={() => handleDeleteNotice(notice._id)}
                              className="p-1.5 hover:bg-rose-500/10 border border-transparent hover:border-rose-500/20 text-rose-450 hover:text-rose-400 rounded-lg transition-all cursor-pointer"
                              title="Delete Notice"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>

                        <div className="flex justify-between items-center text-[10px] text-slate-500 border-t border-slate-800/40 pt-3">
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 font-bold">
                            <span>Year: <strong className="text-slate-400 uppercase">{notice.targetYear || "All"}</strong></span>
                            <span>•</span>
                            <span>Branch: <strong className="text-slate-400 uppercase">{notice.targetBranch || "All"}</strong></span>
                          </div>
                          <span className="flex items-center gap-1 font-medium">
                            <Clock className="w-3 h-3" />
                            {new Date(notice.createdAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}
                          </span>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}
            </section>

          </div>
        </main>
      </div>
    </div>
  );
}

export default SendNoticePage;