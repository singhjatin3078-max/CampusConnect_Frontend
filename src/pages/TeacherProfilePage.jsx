import { useState, useEffect } from "react";
import axios from "axios";
import Sidebar from "../components/Sidebar";
import { useNavigate } from "react-router-dom";

function TeacherProfilePage() {
  const navigate = useNavigate();
  const [profile, setProfile] = useState(null);
  const [stats, setStats] = useState({ noticesSent: 0, groupsManaged: 0, messagesSent: 0 });
  const [loading, setLoading] = useState(true);
  
  const [isEditing, setIsEditing] = useState(false);
  const [editName, setEditName] = useState("");
  const [selectedFile, setSelectedFile] = useState(null);
  const [uploadProgress, setUploadProgress] = useState(false);

  useEffect(() => {
    fetchProfileAndStats();
  }, []);

  const fetchProfileAndStats = async () => {
    try {
      const token = localStorage.getItem("token");
      const headers = { Authorization: `Bearer ${token}` };

      // Fetch Profile
      const profileRes = await axios.get("http://localhost:5000/api/users/profile", { headers });
      setProfile(profileRes.data);
      setEditName(profileRes.data.name);

      // Fetch Stats
      const statsRes = await axios.get("http://localhost:5000/api/users/teacher-stats", { headers });
      setStats(statsRes.data);

    } catch (error) {
      console.error("Failed to load profile", error);
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateProfile = async (e) => {
    if (e) e.preventDefault();
    setUploadProgress(true);
    try {
      const token = localStorage.getItem("token");
      const formData = new FormData();
      formData.append("name", editName);
      if (selectedFile) {
        formData.append("file", selectedFile);
      }

      const res = await axios.put(
        "http://localhost:5000/api/users/profile",
        formData,
        {
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "multipart/form-data"
          }
        }
      );
      
      // Update local storage so other components refresh
      localStorage.setItem("userName", res.data.name);
      if (res.data.profilePic) {
        localStorage.setItem("userAvatar", res.data.profilePic);
      }

      // Refresh data
      fetchProfileAndStats();
      setIsEditing(false);
      setSelectedFile(null);
    } catch (error) {
      console.error("Update failed", error);
      alert("Failed to update profile. Please check file type and size.");
    } finally {
      setUploadProgress(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0B1120] flex flex-col items-center justify-center text-white">
        <div className="w-12 h-12 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mb-4"></div>
        <p className="text-slate-400 font-medium animate-pulse">Loading CampusConnect...</p>
      </div>
    );
  }

  const avatarUrl = profile?.profilePic || `https://ui-avatars.com/api/?name=${profile?.name || "T"}&background=2563eb&color=fff&rounded=true&size=128`;

  return (
    <div className="min-h-screen bg-[#0B1120] flex flex-col lg:flex-row relative">
      <Sidebar role="teacher" active="Profile" />

      <div className="flex-1 p-8 text-white overflow-y-auto">
        {/* Back Button */}
        <div className="mb-6 max-w-4xl mx-auto">
          <button
            onClick={() => navigate(-1)}
            className="flex items-center gap-2 px-5 py-2.5 bg-slate-900/60 hover:bg-slate-800 border border-slate-800 rounded-xl text-slate-300 hover:text-white text-sm font-bold transition-all duration-300 shadow-md shadow-black/10"
          >
            ← Back
          </button>
        </div>

        <div className="max-w-4xl mx-auto space-y-6">
          {/* Header Card */}
          <div className="bg-slate-900/60 backdrop-blur-xl border border-slate-800 rounded-3xl p-8 shadow-xl flex flex-col md:flex-row items-center justify-between gap-6">
            <div className="flex flex-col sm:flex-row items-center gap-6">
              <img
                src={avatarUrl}
                alt="Profile"
                className="w-28 h-28 rounded-2xl border-2 border-emerald-500/50 p-0.5 object-cover shadow-lg"
              />

              <div className="text-center sm:text-left">
                <h1 className="text-3xl font-extrabold text-white tracking-wide uppercase">{profile?.name || "Faculty Member"}</h1>
                <div className="flex flex-wrap gap-2.5 items-center mt-2.5 justify-center sm:justify-start">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 uppercase">
                    <svg className="w-3 h-3" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M4.26 10.147a60.436 60.436 0 00-.491 6.347A48.62 48.62 0 0112 20.9c4.956-1.936 8.164-4.886 8.73-8.406a60.433 60.433 0 00-.49-6.348l-8.24-3.18a4.5 4.5 0 00-3.3 0l-4.44 1.714" />
                    </svg>
                    Faculty
                  </span>
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-mono font-bold bg-slate-800/80 text-slate-300 border border-slate-700/80">
                    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M15 9h3.75M15 12h3.75M15 15h3.75M4.5 19.5h15a2.25 2.25 0 002.25-2.25V6.75A2.25 2.25 0 0019.5 4.5h-15a2.25 2.25 0 00-2.25 2.25v10.5A2.25 2.25 0 004.5 19.5zm6-10.125a1.875 1.875 0 11-3.75 0 1.875 1.875 0 013.75 0zm1.294 6.336a6.721 6.721 0 01-3.17.789 6.721 6.721 0 01-3.168-.789 3.376 3.376 0 016.338 0z" />
                    </svg>
                    {profile?._id ? profile._id.slice(-8).toUpperCase() : 'N/A'}
                  </span>
                </div>
                <div className="flex items-center gap-2 text-slate-400 text-sm mt-3 justify-center sm:justify-start font-semibold">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M21.75 6.75v10.5a2.25 2.25 0 01-2.25 2.25h-15a2.25 2.25 0 01-2.25-2.25V6.75m19.5 0A2.25 2.25 0 0019.5 4.5h-15a2.25 2.25 0 00-2.25 2.25m19.5 0v.243a2.25 2.25 0 01-1.07 1.916l-7.5 4.615a2.25 2.25 0 01-2.36 0L3.32 8.91a2.25 2.25 0 01-1.07-1.916V6.75" />
                  </svg>
                  {profile?.email}
                </div>
              </div>
            </div>
            <div className="flex items-center gap-8 border-t border-slate-800 md:border-t-0 pt-4 md:pt-0 w-full md:w-auto justify-around md:justify-end">
              <div className="flex flex-col items-center">
                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Experience</span>
                <span className="mt-2 w-9 h-9 rounded-full border-2 border-emerald-500/80 text-emerald-400 flex items-center justify-center font-bold text-sm bg-emerald-500/5">
                  5Y
                </span>
              </div>
              <div className="flex flex-col items-center">
                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Department</span>
                <span className="mt-2.5 text-base font-extrabold text-white">{profile?.branch || "CSE"}</span>
              </div>
            </div>
          </div>

          {/* Edit Profile Button Container */}
          <div className="flex justify-end">
            <button
              onClick={() => setIsEditing(true)}
              className="bg-emerald-600 hover:bg-emerald-500 shadow-lg shadow-emerald-600/20 hover:shadow-emerald-500/40 transition-all duration-300 hover:-translate-y-0.5 text-slate-950 font-bold px-6 py-2.5 rounded-xl text-sm"
            >
              Edit Profile
            </button>
          </div>

          {/* Activity Summary */}
          <div className="bg-slate-900/60 backdrop-blur-xl border border-slate-800 rounded-3xl p-8 shadow-xl">
            <h2 className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-6 flex items-center gap-2 border-b border-slate-800 pb-3">
              <svg className="w-4 h-4 text-emerald-500" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 002 2h2a2 2 0 002-2" />
              </svg>
              Intranet Activity Statistics
            </h2>

            <div className="grid md:grid-cols-3 gap-6">
              <div className="bg-slate-850/50 border border-slate-800 p-6 rounded-2xl flex flex-col items-center justify-center text-center shadow-inner">
                <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Notices Published</p>
                <h3 className="text-4xl font-extrabold text-emerald-400 mt-2">{stats.noticesSent}</h3>
              </div>

              <div className="bg-slate-850/50 border border-slate-800 p-6 rounded-2xl flex flex-col items-center justify-center text-center shadow-inner">
                <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Groups Managed</p>
                <h3 className="text-4xl font-extrabold text-emerald-400 mt-2">{stats.groupsManaged}</h3>
              </div>

              <div className="bg-slate-850/50 border border-slate-800 p-6 rounded-2xl flex flex-col items-center justify-center text-center shadow-inner">
                <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Messages Dispatched</p>
                <h3 className="text-4xl font-extrabold text-emerald-400 mt-2">{stats.messagesSent}</h3>
              </div>
            </div>
          </div>
        </div>

      {/* Edit Profile Modal */}
      {isEditing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm px-4">
          <div className="bg-slate-900 border border-slate-700 w-full max-w-md rounded-3xl shadow-2xl p-8">
            <h2 className="text-2xl font-bold text-white mb-6">Edit Profile</h2>
            
            <form onSubmit={handleUpdateProfile} className="space-y-6">
              <div>
                <label className="block text-slate-400 text-sm mb-2">Display Name</label>
                <input 
                  type="text" 
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="w-full border border-slate-700 bg-slate-800/50 text-white placeholder-slate-400 p-4 rounded-xl outline-none focus:ring-2 focus:ring-blue-500 transition-all duration-300"
                  required
                />
              </div>

              <div>
                <label className="block text-slate-400 text-sm mb-2">Change Avatar (Image File)</label>
                <input 
                  type="file" 
                  accept="image/*"
                  onChange={(e) => setSelectedFile(e.target.files[0])}
                  className="w-full text-slate-400 text-sm file:mr-4 file:py-2.5 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-blue-600/10 file:text-blue-400 hover:file:bg-blue-600/20 cursor-pointer"
                />
              </div>

              <div className="flex gap-4 pt-2">
                <button 
                  type="button"
                  onClick={() => {
                    setIsEditing(false);
                    setSelectedFile(null);
                  }}
                  className="flex-1 bg-slate-800 hover:bg-slate-700 text-white py-3 rounded-xl transition-all"
                  disabled={uploadProgress}
                >
                  Cancel
                </button>
                <button 
                  type="submit"
                  className="flex-1 bg-blue-600 hover:bg-blue-500 shadow-lg shadow-blue-600/30 text-white py-3 rounded-xl transition-all font-bold"
                  disabled={uploadProgress}
                >
                  {uploadProgress ? "Saving..." : "Save Changes"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      </div>
    </div>
  );
}

export default TeacherProfilePage;