import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import Sidebar from "../components/Sidebar";

function MyGroupsPage() {

  const navigate = useNavigate();

  const [groups, setGroups] = useState([]);
  const [myGroups, setMyGroups] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchGroups();
    fetchMyGroups();
  }, []);

  const fetchGroups = async () => {
    try {

      const token =
        localStorage.getItem("token");

      const res =
        await axios.get(
          "http://localhost:5000/api/groups",
          {
            headers: {
              Authorization:
                `Bearer ${token}`
            }
          }
        );

      setGroups(res.data);

    } catch (error) {

      console.log(error);

    }
  };

  const fetchMyGroups = async () => {
    try {

      const token =
        localStorage.getItem("token");

      const res =
        await axios.get(
          "http://localhost:5000/api/groups/my-groups",
          {
            headers: {
              Authorization:
                `Bearer ${token}`
            }
          }
        );

      setMyGroups(res.data);

    } catch (error) {

      console.log(error);

    } finally {

      setLoading(false);

    }
  };

  const joinGroup = async (
    groupId
  ) => {

    try {

      const token =
        localStorage.getItem("token");

      const res =
        await axios.put(
          `http://localhost:5000/api/groups/join/${groupId}`,
          {},
          {
            headers: {
              Authorization:
                `Bearer ${token}`
            }
          }
        );

      alert(
        res.data.message
      );

      fetchGroups();
      fetchMyGroups();

    } catch (error) {

      alert(
        error.response?.data?.message ||
        "Failed to join group"
      );

    }

  };

  const leaveGroup = async (
    groupId
  ) => {
    if (!window.confirm("Are you sure you want to leave this group?")) return;

    try {

      const token =
        localStorage.getItem("token");

      const res =
        await axios.put(
          `http://localhost:5000/api/groups/leave/${groupId}`,
          {},
          {
            headers: {
              Authorization:
                `Bearer ${token}`
            }
          }
        );

      alert(
        res.data.message
      );

      fetchGroups();
      fetchMyGroups();

    } catch (error) {

      alert(
        error.response?.data?.message ||
        "Failed to leave group"
      );

    }

  };

  return (
    <div className="min-h-screen bg-[#0B1120] flex flex-col lg:flex-row">

      <Sidebar
        role="student"
        active="My Groups"
      />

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

        {/* Available Groups */}

        <div className="bg-slate-900/60 backdrop-blur-xl border-slate-800 rounded-3xl shadow-2xl shadow-black/50 border border-slate-700/50 border-slate-800/60 p-8 mb-8">

          <h1 className="text-4xl font-extrabold text-white mb-3 tracking-tight border-l-4 border-blue-500 pl-3">
            Available Groups
          </h1>

          <p className="text-slate-400 mb-8">
            Join official academic groups.
          </p>

          {loading ? (
            <div className="text-center py-10">
              Loading Groups...
            </div>
          ) : (
            <div className="grid md:grid-cols-2 gap-6">

              {groups
                .filter(group => !myGroups.some(myGroup => myGroup._id === group._id))
                .map((group) => (

                <div
                  key={group._id}
                  className="bg-slate-900/60 backdrop-blur-xl border-slate-800 border border-slate-700/50 border-slate-800/60 rounded-3xl shadow-xl shadow-black/40 hover:shadow-blue-900/20 p-6"
                >

                  <h2 className="text-2xl font-bold text-blue-400 mb-2">
                    {group.name}
                  </h2>

                  <p className="text-slate-400 mb-4">
                    {group.description}
                  </p>

                  <div className="text-slate-450 text-xs mb-3 flex items-center gap-1.5 flex-wrap">
                    <span className="font-semibold text-slate-400">Target:</span>
                    <span className="bg-blue-500/10 text-blue-400 border border-blue-500/20 px-2.5 py-0.5 rounded-full font-bold text-[10px]">
                      {group.department}
                    </span>
                    <span className="text-slate-600 font-bold">•</span>
                    <span className="bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 px-2.5 py-0.5 rounded-full font-bold text-[10px]">
                      {group.year || "All"}
                    </span>
                  </div>

                  <p className="text-slate-400 mb-4">
                    Members:
                    <span className="font-semibold ml-2">
                      {group.members?.length || 0}
                    </span>
                  </p>

                  <button
                    onClick={() =>
                      joinGroup(group._id)
                    }
                    className="bg-blue-600 hover:bg-blue-900/30 text-blue-3000 shadow-lg shadow-blue-600/30 hover:shadow-blue-500/50 transition-all duration-300 hover:-translate-y-0.5 text-white px-5 py-2 rounded-xl"
                  >
                    Join Group
                  </button>

                </div>

              ))}

            </div>
          )}

        </div>

        {/* My Joined Groups */}

        <div className="bg-slate-900/60 backdrop-blur-xl border-slate-800 rounded-3xl shadow-2xl shadow-black/50 border border-slate-700/50 border-slate-800/60 p-8">

          <h1 className="text-4xl font-extrabold text-white mb-3 tracking-tight border-l-4 border-indigo-500 pl-3">
            My Joined Groups
          </h1>

          <p className="text-slate-400 mb-8">
            Groups you are currently enrolled in.
          </p>

          {myGroups.length === 0 ? (

            <div className="text-center py-10 text-slate-400">
              No Joined Groups
            </div>

          ) : (

            <div className="grid md:grid-cols-2 gap-6">

              {myGroups.map((group) => (

                <div
                  key={group._id}
                  className="bg-slate-900/60 backdrop-blur-xl border-slate-800 border border-slate-700/50 border-slate-800/60 rounded-3xl shadow-xl shadow-black/40 hover:shadow-blue-900/20 p-6"
                >

                  <h2 className="text-2xl font-bold text-emerald-400 mb-2">
                    {group.name}
                  </h2>

                  <p className="text-slate-400 mb-3">
                    {group.description}
                  </p>

                  <div className="text-slate-450 text-xs mb-4 flex items-center gap-1.5 flex-wrap font-sans">
                    <span className="font-semibold text-slate-400">Target:</span>
                    <span className="bg-blue-500/10 text-blue-400 border border-blue-500/20 px-2.5 py-0.5 rounded-full font-bold text-[10px]">
                      {group.department || "All"}
                    </span>
                    <span className="text-slate-600 font-bold">•</span>
                    <span className="bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 px-2.5 py-0.5 rounded-full font-bold text-[10px]">
                      {group.year || "All"}
                    </span>
                    <span className="text-slate-600 font-bold">•</span>
                    <span className="text-slate-400">
                      Members: <strong>{group.members?.length || 0}</strong>
                    </span>
                  </div>

                  <div className="flex gap-3">

                    <button
                      onClick={() =>
                        navigate(
                          `/group-chat/${group._id}`
                        )
                      }
                      className="bg-blue-600 hover:bg-blue-900/30 text-blue-3000 shadow-lg shadow-blue-600/30 hover:shadow-blue-500/50 transition-all duration-300 hover:-translate-y-0.5 text-white px-5 py-2 rounded-xl"
                    >
                      Open Chat
                    </button>

                    <button
                      onClick={() =>
                        leaveGroup(group._id)
                      }
                      className="bg-red-600 hover:bg-red-500 shadow-lg shadow-red-600/30 hover:shadow-red-500/50 transition-all duration-300 hover:-translate-y-0.5 text-white px-5 py-2 rounded-xl"
                    >
                      Leave Group
                    </button>

                  </div>

                </div>

              ))}

            </div>

          )}

        </div>

      </div>

    </div>
  );
}

export default MyGroupsPage;