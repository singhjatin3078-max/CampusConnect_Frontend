import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import Sidebar from "../components/Sidebar";

function ManageGroupsPage() {

  const navigate = useNavigate();

  const [groups, setGroups] = useState([]);
  const [loading, setLoading] = useState(true);

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [department, setDepartment] = useState("CSE");
  const [year, setYear] = useState("All");

  useEffect(() => {
    fetchGroups();
  }, []);

  const fetchGroups = async () => {
    try {
      const token = localStorage.getItem("token");

      const res = await axios.get(
        "http://localhost:5000/api/groups",
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      setGroups(res.data);

    } catch (error) {
      console.log(error);
      alert("Failed to load groups");
    } finally {
      setLoading(false);
    }
  };

  const createGroup = async () => {
    try {
      const token = localStorage.getItem("token");

      await axios.post(
        "http://localhost:5000/api/groups",
        {
          name,
          description,
          department,
          year
        },
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      alert("Group Created Successfully");

      setName("");
      setDescription("");
      setDepartment("CSE");
      setYear("All");

      fetchGroups();

    } catch (error) {
      console.log(error);

      alert(
        error.response?.data?.message ||
        "Failed to create group"
      );
    }
  };

  const deleteGroup = async (groupId) => {
    if (!window.confirm("Are you sure you want to delete this group? All students and messages will be removed.")) return;
    
    try {
      const token = localStorage.getItem("token");

      await axios.delete(
        `http://localhost:5000/api/groups/${groupId}`,
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      alert("Group Deleted Successfully");
      fetchGroups();
    } catch (error) {
      console.log(error);
      alert(
        error.response?.data?.message ||
        "Failed to delete group"
      );
    }
  };

  const currentUserId = localStorage.getItem("userId");
  const myCreatedGroups = groups.filter(group => group.createdBy?._id === currentUserId);

  return (
    <div className="min-h-screen bg-[#0B1120] flex flex-col lg:flex-row">
      <Sidebar role="teacher" active="Manage Groups" />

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

        <div className="bg-slate-900/60 backdrop-blur-xl border-slate-800 rounded-3xl shadow-2xl shadow-black/50 border border-slate-700/50 border-slate-800/60 p-8">

          <h1 className="text-4xl font-extrabold text-white mb-3 tracking-tight border-l-4 border-blue-500 pl-3">
            Manage Academic Groups
          </h1>

          <p className="text-slate-400 mb-8">
            View and manage official college communication groups.
          </p>

          {/* Create Group Form */}

          <div className="bg-slate-800/40 backdrop-blur-md border-slate-700/50 p-6 rounded-2xl mb-8 border border-slate-700/50">

            <h2 className="text-2xl font-extrabold text-white mb-4 tracking-tight border-l-4 border-indigo-500 pl-3">
              Create New Group
            </h2>

            <input
              type="text"
              placeholder="Group Name"
              value={name}
              onChange={(e) =>
                setName(e.target.value)
              }
              className="w-full border border-slate-700/50 p-3 rounded-xl mb-3"
            />

            <textarea
              placeholder="Group Description"
              value={description}
              onChange={(e) =>
                setDescription(e.target.value)
              }
              className="w-full border border-slate-700/50 p-3 rounded-xl mb-3"
            />

            <div className="grid grid-cols-2 gap-4 mb-4">
              <div>
                <label className="block mb-1.5 text-sm font-medium text-slate-350 text-slate-300">Target Branch / Department</label>
                <select
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                  className="w-full bg-[#0B1120] border border-slate-700/50 p-3 rounded-xl outline-none focus:ring-2 focus:ring-indigo-500 transition-all text-white text-sm"
                >
                  <option value="All">All Branches</option>
                  <option value="CSE">CSE</option>
                  <option value="IT">IT</option>
                  <option value="ECE">ECE</option>
                  <option value="AIML">AIML</option>
                </select>
              </div>

              <div>
                <label className="block mb-1.5 text-sm font-medium text-slate-355 text-slate-300">Target Year</label>
                <select
                  value={year}
                  onChange={(e) => setYear(e.target.value)}
                  className="w-full bg-[#0B1120] border border-slate-700/50 p-3 rounded-xl outline-none focus:ring-2 focus:ring-indigo-500 transition-all text-white text-sm"
                >
                  <option value="All">All Years</option>
                  <option value="First Year">First Year</option>
                  <option value="Second Year">Second Year</option>
                  <option value="Third Year">Third Year</option>
                  <option value="Fourth Year">Fourth Year</option>
                </select>
              </div>
            </div>

            <button
              onClick={createGroup}
              className="bg-indigo-600 hover:bg-indigo-500 shadow-lg shadow-indigo-600/30 hover:shadow-indigo-500/50 transition-all duration-300 hover:-translate-y-0.5 text-white px-5 py-3 rounded-xl"
            >
              Create Group
            </button>

          </div>

          {/* Groups List */}

          {loading ? (
            <div className="text-center text-slate-400 py-10">
              Loading groups...
            </div>
          ) : myCreatedGroups.length === 0 ? (
            <div className="text-center text-slate-400 py-10">
              No groups found
            </div>
          ) : (
            <div className="grid md:grid-cols-2 gap-6">

              {myCreatedGroups.map((group) => (
                <div
                  key={group._id}
                  className="bg-slate-900/60 backdrop-blur-xl border-slate-800 border border-slate-700/50 border-slate-800/60 rounded-3xl shadow-xl shadow-black/40 hover:shadow-blue-900/20 hover:shadow-xl transition duration-300 p-6"
                >
                  <h2 className="text-2xl font-bold text-blue-400 mb-2">
                    {group.name}
                  </h2>

                  <p className="text-slate-400 mb-3">
                    {group.description}
                  </p>

                  <div className="text-slate-450 text-xs mb-3 flex items-center gap-1.5 flex-wrap">
                    <span className="font-semibold text-slate-400">Target:</span>
                    <span className="bg-blue-500/10 text-blue-400 border border-blue-500/20 px-2.5 py-0.5 rounded-full font-bold">
                      {group.department}
                    </span>
                    <span className="text-slate-600 font-bold">•</span>
                    <span className="bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 px-2.5 py-0.5 rounded-full font-bold">
                      {group.year || "All"}
                    </span>
                  </div>

                  <p className="text-slate-400 mb-4">
                    Members:
                    <span className="font-semibold ml-2">
                      {group.members?.length || 0}
                    </span>
                  </p>

                  <p className="text-xs text-gray-400 mb-4">
                    Created By:
                    {" "}
                    {group.createdBy?.name || "Teacher"}
                  </p>

                  <div className="flex gap-3">

                    <button
                      onClick={() => deleteGroup(group._id)}
                      className="bg-red-600 hover:bg-red-500 shadow-lg shadow-red-600/30 hover:shadow-red-500/50 transition-all duration-300 hover:-translate-y-0.5 text-white px-4 py-2 rounded-xl"
                    >
                      Delete
                    </button>

                    <button
                      onClick={() =>
                        navigate(
                          `/group-chat/${group._id}`
                        )
                      }
                      className="bg-blue-600 hover:bg-blue-900/30 text-blue-3000 shadow-lg shadow-blue-600/30 hover:shadow-blue-500/50 transition-all duration-300 hover:-translate-y-0.5 text-white px-4 py-2 rounded-xl"
                    >
                      Open Chat
                    </button>

                    <button className="bg-emerald-600 hover:bg-emerald-500 shadow-lg shadow-emerald-600/30 hover:shadow-emerald-500/50 transition-all duration-300 hover:-translate-y-0.5 text-white px-4 py-2 rounded-xl">
                      Active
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

export default ManageGroupsPage;