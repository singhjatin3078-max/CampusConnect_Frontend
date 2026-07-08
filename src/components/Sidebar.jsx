import { useNavigate } from "react-router-dom";
import { useState } from "react";
import axios from "axios";

function Sidebar({ role, active }) {
  const navigate = useNavigate();
  const [isMobileOpen, setIsMobileOpen] = useState(false);

  const logoutUser = async () => {
    const confirmLogout = window.confirm("Are you sure you want to log out?");
    if (!confirmLogout) return;

    try {
      const token = localStorage.getItem("token");
      const userRole = localStorage.getItem("role");

      // Clear AI chat history on the database side
      try {
        if (token) {
          await axios.post("http://localhost:5000/api/ai/clear", {}, {
            headers: { Authorization: `Bearer ${token}` }
          });
        }
      } catch (err) {
        console.error("Failed to clear AI chat on logout:", err);
      }

      if (token && userRole === "student") {
        await axios.post("http://localhost:5000/api/attendance/flag-logout", {}, {
          headers: { Authorization: `Bearer ${token}` }
        });
      }
    } catch (err) {
      console.error("Failed to flag logout:", err);
    } finally {
      sessionStorage.removeItem("campusconnect_ai_chat");
      localStorage.clear();
      navigate("/");
    }
  };

  const studentMenu = [
    { name: "Dashboard", path: "/student-dashboard" },
    { name: "My Groups", path: "/groups" },
    { name: "Chats", path: "/chats" },
    { name: "Notices", path: "/notices" },
    { name: "Assignments", path: "/assignments" },
    { name: "Materials", path: "/materials" },
    { name: "Attendance", path: "/student-attendance" },
    { name: "Profile", path: "/profile" },
    { name: "Settings", path: "/settings" },
  ];

  const teacherMenu = [
    { name: "Dashboard", path: "/teacher-dashboard" },
    { name: "Send Notice", path: "/send-notice" },
    { name: "Manage Groups", path: "/manage-groups" },
    { name: "Chats", path: "/teacher-chats" },
    { name: "Assignments", path: "/teacher-assignments" },
    { name: "Materials", path: "/materials" },
    { name: "Attendance", path: "/teacher-attendance" },
    { name: "Profile", path: "/teacher-profile" },
    { name: "Settings", path: "/settings" },
  ];

  const renderIcon = (name) => {
    switch (name) {
      case "Dashboard":
        return (
          <svg className="w-5 h-5 transition-transform duration-200 group-hover:scale-110" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M4 20h16M7 20v-5m5 5V9m5 11V5" />
          </svg>
        );
      case "My Groups":
      case "Manage Groups":
        return (
          <svg className="w-5 h-5 transition-transform duration-200 group-hover:scale-110" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2m8-10a4 4 0 100-8 4 4 0 000 8zm14 10v-2a4 4 0 00-3-3.87m-4-12a4 4 0 010 7.75" />
          </svg>
        );
      case "Chats":
        return (
          <svg className="w-5 h-5 transition-transform duration-200 group-hover:scale-110" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
          </svg>
        );
      case "Notices":
      case "Send Notice":
        return (
          <svg className="w-5 h-5 transition-transform duration-200 group-hover:scale-110" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M11 5.882V19.24a1.76 1.76 0 01-3.417.592l-2.147-6.15M18 13a3 3 0 100-6M5.436 13.683A4.001 4.001 0 017 6h1.832c4.1 0 7.625-1.234 9.168-3v14c-1.543-1.766-5.067-3-9.168-3H7a3.988 3.988 0 01-1.564-.317z" />
          </svg>
        );
      case "Assignments":
        return (
          <svg className="w-5 h-5 transition-transform duration-200 group-hover:scale-110" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 11l3 3L22 4" />
          </svg>
        );
      case "Materials":
        return (
          <svg className="w-5 h-5 transition-transform duration-200 group-hover:scale-110" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M4 19.5A2.5 2.5 0 016.5 17H20M4 19.5A2.5 2.5 0 006.5 22H20M4 19.5V3a1 1 0 011-1h14a1 1 0 011 1v14M6.5 17h13" />
          </svg>
        );
      case "Attendance":
        return (
          <svg className="w-5 h-5 transition-transform duration-200 group-hover:scale-110" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
            <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
            <path strokeLinecap="round" strokeLinejoin="round" d="M16 2v4M8 2v4M3 10h18" />
          </svg>
        );
      case "Profile":
        return (
          <svg className="w-5 h-5 transition-transform duration-200 group-hover:scale-110" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
          </svg>
        );
      case "Settings":
        return (
          <svg className="w-5 h-5 transition-transform duration-200 group-hover:scale-110" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
            <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
          </svg>
        );
      default:
        return null;
    }
  };

  const menu = role === "teacher" ? teacherMenu : studentMenu;

  return (
    <>
      {/* Mobile Top Header Banner */}
      <div className="lg:hidden flex items-center justify-between bg-[#060b18] border-b border-slate-850/80 px-6 py-4 w-full sticky top-0 z-30">
        <h2 className="text-xl font-extrabold text-white flex items-center gap-2">
          <svg className="w-5 h-5 text-blue-650 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M22 10v6M2 10l10-5 10 5-10 5z"/>
            <path d="M6 12v5c0 2 2 3 6 3s6-1 6-3v-5"/>
          </svg>
          CampusConnect
        </h2>
        <button 
          onClick={() => setIsMobileOpen(true)}
          className="p-2 hover:bg-slate-900 rounded-xl text-slate-400 hover:text-white transition-all cursor-pointer"
          aria-label="Open Menu"
        >
          <svg className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
          </svg>
        </button>
      </div>

      {/* Mobile Semi-Transparent Backdrop overlay */}
      {isMobileOpen && (
        <div 
          onClick={() => setIsMobileOpen(false)}
          className="lg:hidden fixed inset-0 bg-black/60 backdrop-blur-sm z-40 transition-opacity duration-300"
        />
      )}

      {/* Sidebar Navigation Drawer */}
      <div className={`
        fixed inset-y-0 left-0 w-72 h-full bg-[#060b18] border-r border-slate-850/80 shadow-2xl z-50 p-6 flex flex-col transition-transform duration-300
        lg:static lg:translate-x-0 lg:h-screen lg:sticky lg:top-0 lg:flex lg:shadow-[1px_0_10px_rgba(0,0,0,0.3)]
        ${isMobileOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"}
      `}>
        {/* Drawer Header on Mobile */}
        <div className="lg:hidden flex justify-between items-center mb-8">
          <h2 className="text-xl font-extrabold text-white flex items-center gap-2">
            <svg className="w-5 h-5 text-blue-650 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M22 10v6M2 10l10-5 10 5-10 5z"/>
              <path d="M6 12v5c0 2 2 3 6 3s6-1 6-3v-5"/>
            </svg>
            CampusConnect
          </h2>
          <button 
            onClick={() => setIsMobileOpen(false)}
            className="p-2 hover:bg-slate-900 rounded-xl text-rose-450 hover:text-rose-400 transition-all cursor-pointer"
            aria-label="Close Menu"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Desktop Header */}
        <h2 className="hidden lg:flex text-2xl font-extrabold mb-10 tracking-tight text-white items-center gap-2">
          <svg className="w-6 h-6 text-blue-650 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M22 10v6M2 10l10-5 10 5-10 5z"/>
            <path d="M6 12v5c0 2 2 3 6 3s6-1 6-3v-5"/>
          </svg>
          CampusConnect
        </h2>

        {/* Menu Navigation Links */}
        <ul className="space-y-1.5 overflow-y-auto pr-1 flex-1">
          {menu.map((item) => (
            <li
              key={item.name}
              onClick={() => {
                navigate(item.path);
                setIsMobileOpen(false);
              }}
              className={`px-4 py-3 rounded-xl cursor-pointer text-[15px] transition-all duration-200 flex items-center gap-3.5 group ${
                active === item.name
                  ? "bg-slate-900 border border-slate-800 text-white font-extrabold shadow-md shadow-blue-500/[0.04] ring-1 ring-blue-500/20"
                  : "text-slate-400 hover:bg-slate-900/60 hover:text-white border border-transparent font-bold"
              }`}
            >
              <span className="shrink-0 text-slate-400 group-hover:text-white group-[.text-white]:text-white">
                {renderIcon(item.name)}
              </span> 
              <span>{item.name}</span>
            </li>
          ))}
        </ul>

        {/* Logout Action Footer */}
        <div className="mt-auto pt-6 border-t border-slate-850/60">
          <button
            onClick={logoutUser}
            className="w-full bg-rose-950/20 border border-rose-900/35 hover:bg-rose-900/20 text-rose-400 hover:text-rose-300 transition-all duration-200 py-2.5 rounded-xl text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 9V5.25A2.25 2.25 0 0013.5 3h-6a2.25 2.25 0 00-2.25 2.25v13.5A2.25 2.25 0 007.5 21h6a2.25 2.25 0 002.25-2.25V15M12 9l-3 3m0 0l3 3m-3-3h12.75" />
            </svg>
            Logout
          </button>
        </div>
      </div>
    </>
  );
}

export default Sidebar;