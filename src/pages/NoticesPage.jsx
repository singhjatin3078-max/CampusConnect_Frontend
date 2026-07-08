import Sidebar from "../components/Sidebar";
import { useEffect, useState } from "react";
import axios from "axios";
import socket from "../socket";

import { useNavigate } from "react-router-dom";

function NoticesPage() {
  const navigate = useNavigate();
  const [notices, setNotices] = useState([]);

  useEffect(() => {
    fetchNotices();

    socket.on("new-notice", fetchNotices);
    socket.on("notice-deleted", fetchNotices);

    return () => {
      socket.off("new-notice", fetchNotices);
      socket.off("notice-deleted", fetchNotices);
    };
  }, []);

  const fetchNotices = async () => {
    try {
      const token = localStorage.getItem("token");

      const res = await axios.get(
        "http://localhost:5000/api/notices",
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      setNotices(res.data);

    } catch (error) {
      console.log(error);
    }
  };

  const getBorderColor = (priority) => {
    if (priority === "High")
      return "border-red-500";

    if (priority === "Medium")
      return "border-yellow-500";

    return "border-green-500";
  };

  return (
    <div className="min-h-screen bg-[#0B1120] flex flex-col lg:flex-row">

      <Sidebar role="student" active="Notices" />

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

        <div className="bg-slate-900/60 backdrop-blur-xl border-slate-800 rounded-3xl shadow-xl p-8">

          <h1 className="text-4xl font-extrabold text-white mb-3 tracking-tight border-l-4 border-blue-500 pl-3">
            Campus Notices
          </h1>

          <p className="text-slate-400 mb-8">
            Latest announcements from faculty and administration.
          </p>

          <div className="space-y-5">

            {notices.length === 0 ? (
              <p className="text-slate-400">
                No notices available.
              </p>
            ) : (
              notices.map((notice) => (
                <div
                  key={notice._id}
                  className={`border-l-4 ${getBorderColor(
                    notice.priority
                  )} bg-slate-800/40 backdrop-blur-md border-slate-700/50 p-5 rounded-xl`}
                >
                  <div className="flex justify-between items-center mb-2">

                    <h3 className="font-bold text-lg">
                      {notice.title}
                    </h3>

                    <span className="text-sm font-medium text-slate-400">
                      {notice.priority}
                    </span>

                  </div>

                  <p className="text-slate-300">
                    {notice.description}
                  </p>

                  <div className="mt-3 text-sm text-slate-400">

                    Posted By:
                    {" "}
                    {notice.createdBy?.name}

                    {" • "}

                    Department:
                    {" "}
                    {notice.department}

                  </div>

                </div>
              ))
            )}

          </div>

        </div>

      </div>

    </div>
  );
}

export default NoticesPage;