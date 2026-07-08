import { useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import Sidebar from "../components/Sidebar";

function SettingsPage() {
  const navigate = useNavigate();
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  // Read current configuration
  const [theme, setTheme] = useState(localStorage.getItem("theme") || "dark");
  const [chatTextSize, setChatTextSize] = useState(localStorage.getItem("chatTextSize") || "medium");
  const userRole = localStorage.getItem("role") || "student";

  const handleThemeChange = (newTheme) => {
    setTheme(newTheme);
    localStorage.setItem("theme", newTheme);
    if (newTheme === "light") {
      document.body.classList.add("light-mode");
    } else {
      document.body.classList.remove("light-mode");
    }
  };

  const handleTextSizeChange = (newSize) => {
    setChatTextSize(newSize);
    localStorage.setItem("chatTextSize", newSize);
  };

  const handleDeleteAccount = async () => {
    setLoading(true);
    setError("");
    try {
      const token = localStorage.getItem("token");
      await axios.delete("http://localhost:5000/api/users/delete-account", {
        headers: { Authorization: `Bearer ${token}` }
      });

      // Clear all user info from storage
      localStorage.clear();

      alert("Your account has been deleted permanently.");
      navigate("/");
    } catch (err) {
      console.error(err);
      setError(err.response?.data?.message || "Failed to delete account. Please try again.");
    } finally {
      setLoading(false);
      setShowConfirmModal(false);
    }
  };

  // Helper for size mapping in preview
  const getPreviewFontSize = () => {
    if (chatTextSize === "small") return "text-[12px]";
    if (chatTextSize === "large") return "text-[16px]";
    if (chatTextSize === "extra-large") return "text-[18px]";
    return "text-[14px]";
  };

  return (
    <div className="min-h-screen bg-[#0B1120] flex flex-col lg:flex-row text-white font-sans transition-colors duration-300 settings-page">
      <Sidebar role={userRole} active="Settings" />

      <div className="flex-1 p-8 overflow-y-auto">
        {/* Back Button */}
        <div className="mb-6 max-w-4xl mx-auto">
          <button
            onClick={() => navigate(-1)}
            className="flex items-center gap-2 px-5 py-2.5 bg-slate-900/60 hover:bg-slate-800 border border-slate-800 rounded-xl text-slate-305 hover:text-white text-sm font-bold transition-all duration-300 shadow-md shadow-black/10"
          >
            ← Back
          </button>
        </div>

        <div className="max-w-4xl mx-auto bg-slate-900/60 backdrop-blur-xl border border-slate-800 rounded-3xl shadow-xl p-8">
          <h1 className="text-4xl font-extrabold tracking-tight mb-2 border-l-4 border-blue-500 pl-3">Settings</h1>
          <p className="text-slate-400 mb-8">Manage your application preferences and account options</p>

          <div className="space-y-8">
            {/* Theme settings section */}
            <div className="border-t border-slate-800 pt-6">
              <h3 className="text-xl font-extrabold text-slate-200 mb-2 tracking-tight border-l-4 border-indigo-500 pl-3">Theme Preferences</h3>
              <p className="text-slate-400 text-sm mb-4">
                Toggle between light and dark modes for CampusConnect.
              </p>

              <div className="flex gap-4 max-w-md">
                <button
                  onClick={() => handleThemeChange("dark")}
                  className={`flex-1 flex items-center justify-center gap-2.5 p-4 rounded-xl border font-bold transition-all ${
                    theme === "dark"
                      ? "bg-blue-600 border-blue-500 text-white shadow-lg shadow-blue-600/25"
                      : "bg-slate-800/40 border-slate-700/50 text-slate-400 hover:text-slate-250 hover:bg-slate-800"
                  }`}
                >
                  <span>🌙</span> Dark Mode
                </button>
                <button
                  onClick={() => handleThemeChange("light")}
                  className={`flex-1 flex items-center justify-center gap-2.5 p-4 rounded-xl border font-bold transition-all ${
                    theme === "light"
                      ? "bg-blue-600 border-blue-500 text-white shadow-lg shadow-blue-600/25"
                      : "bg-slate-800/40 border-slate-700/50 text-slate-400 hover:text-slate-250 hover:bg-slate-800"
                  }`}
                >
                  <span>☀️</span> Light Mode
                </button>
              </div>
            </div>

            {/* Font settings section */}
            <div className="border-t border-slate-800 pt-6">
              <h3 className="text-xl font-extrabold text-slate-200 mb-2 tracking-tight border-l-4 border-indigo-500 pl-3">Chat Text Size</h3>
              <p className="text-slate-400 text-sm mb-4">
                Adjust the reading size of text messages in your conversations and academic groups.
              </p>

              <div className="grid md:grid-cols-2 gap-6 items-start">
                <div className="flex flex-col gap-2.5 max-w-sm">
                  {["small", "medium", "large", "extra-large"].map((size) => (
                    <button
                      key={size}
                      onClick={() => handleTextSizeChange(size)}
                      className={`px-5 py-3 rounded-xl border text-left font-bold capitalize transition-all ${
                        chatTextSize === size
                          ? "bg-indigo-600 border-indigo-500 text-white shadow-lg shadow-indigo-600/25"
                          : "bg-slate-800/40 border-slate-700/50 text-slate-400 hover:text-slate-250 hover:bg-slate-800"
                      }`}
                    >
                      {size.replace("-", " ")}
                    </button>
                  ))}
                </div>

                {/* Live Preview Container */}
                <div className="bg-slate-950/40 border border-slate-800/80 rounded-2xl p-5">
                  <span className="text-[10px] uppercase tracking-wider text-slate-500 font-bold block mb-3">Live Chat Preview</span>
                  
                  <div className="space-y-3">
                    <div className="flex gap-2 max-w-[85%]">
                      <div className="w-8 h-8 rounded-full bg-slate-800 flex items-center justify-center font-bold text-xs shrink-0 text-slate-300">
                        JD
                      </div>
                      <div className="bg-slate-800 p-3 rounded-2xl rounded-tl-none border border-slate-700/40">
                        <p className={`leading-relaxed text-slate-250 text-slate-200 ${getPreviewFontSize()}`}>
                          Hey! Let's work on the project assignment today.
                        </p>
                      </div>
                    </div>

                    <div className="flex gap-2 max-w-[85%] ml-auto flex-row-reverse">
                      <div className="bg-blue-600 p-3 rounded-2xl rounded-tr-none text-white">
                        <p className={`leading-relaxed ${getPreviewFontSize()}`}>
                          Sure! I'll share the document links here in the chat.
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Account deletion section */}
            <div className="border-t border-slate-800 pt-6">
              <h3 className="text-xl font-extrabold text-rose-500 mb-2 tracking-tight border-l-4 border-rose-500 pl-3">Danger Zone</h3>
              <p className="text-slate-400 text-sm mb-6">
                Permanently delete your account and all associated data, including notice history, assignments, messages, and uploaded files. This action is irreversible.
              </p>

              {error && <p className="text-rose-400 mb-4 font-medium">{error}</p>}

              <button
                onClick={() => setShowConfirmModal(true)}
                className="bg-rose-600 hover:bg-rose-500 shadow-lg shadow-rose-600/30 hover:shadow-rose-500/50 transition-all duration-300 hover:-translate-y-0.5 text-white px-6 py-3.5 rounded-xl font-bold"
              >
                Delete Account
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Confirmation Modal */}
      {showConfirmModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm px-4">
          <div className="bg-slate-900 border border-slate-800 w-full max-w-md rounded-3xl shadow-2xl p-8">
            <div className="text-center mb-6">
              <span className="text-5xl mb-4 block">⚠️</span>
              <h2 className="text-2xl font-bold text-white mt-2">Are you absolutely sure?</h2>
              <p className="text-slate-400 text-sm mt-3">
                This will permanently delete your account and clear all your data. You can re-register using the same email address, but all past data will be gone forever.
              </p>
            </div>

            <div className="flex gap-4">
              <button
                onClick={() => setShowConfirmModal(false)}
                disabled={loading}
                className="flex-1 bg-slate-850 hover:bg-slate-800 border border-slate-700 text-white py-3 rounded-xl transition-all font-semibold"
              >
                Cancel
              </button>
              <button
                onClick={handleDeleteAccount}
                disabled={loading}
                className="flex-1 bg-rose-600 hover:bg-rose-500 text-white py-3 rounded-xl transition-all font-bold shadow-lg shadow-rose-600/30"
              >
                {loading ? "Deleting..." : "Yes, Delete Account"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default SettingsPage;
