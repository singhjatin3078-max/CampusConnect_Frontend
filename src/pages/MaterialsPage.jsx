import Sidebar from "../components/Sidebar";
import { useState, useEffect } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";

function MaterialsPage() {
  const navigate = useNavigate();
  const role = localStorage.getItem("role") || "student";

  const [materials, setMaterials] = useState([]);
  const [loading, setLoading] = useState(true);

  // Form states (Teacher only)
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [targetYear, setTargetYear] = useState("All");
  const [targetBranch, setTargetBranch] = useState("All");
  const [file, setFile] = useState(null);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    fetchMaterials();
  }, []);

  const fetchMaterials = async () => {
    try {
      const token = localStorage.getItem("token");
      const res = await axios.get("http://localhost:5000/api/materials", {
        headers: { Authorization: `Bearer ${token}` }
      });
      setMaterials(res.data);
    } catch (error) {
      console.error("Failed to fetch materials:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!title || !description || !file) {
      alert("All fields including the study material file are required.");
      return;
    }

    // Max 20MB limit
    const maxLimit = 20 * 1024 * 1024;
    if (file.size > maxLimit) {
      alert("File is too large. Max limit is 20MB.");
      return;
    }

    setUploading(true);
    try {
      const token = localStorage.getItem("token");
      const formData = new FormData();
      formData.append("title", title);
      formData.append("description", description);
      formData.append("targetYear", targetYear);
      formData.append("targetBranch", targetBranch);
      formData.append("file", file);

      await axios.post("http://localhost:5000/api/materials", formData, {
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "multipart/form-data"
        }
      });

      alert("Study material uploaded successfully!");
      setTitle("");
      setDescription("");
      setTargetYear("All");
      setTargetBranch("All");
      setFile(null);
      document.getElementById("material-file-input").value = "";

      fetchMaterials();
    } catch (error) {
      console.error("Failed to upload material:", error);
      alert(error.response?.data?.message || "Upload failed");
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this study material?")) return;

    try {
      const token = localStorage.getItem("token");
      await axios.delete(`http://localhost:5000/api/materials/${id}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      alert("Study material deleted successfully.");
      fetchMaterials();
    } catch (error) {
      console.error("Failed to delete material:", error);
      alert(error.response?.data?.message || "Failed to delete material");
    }
  };

  const getFileIcon = (url) => {
    if (!url) return "📄";
    const lower = url.toLowerCase();
    if (lower.endsWith(".pdf")) return "📕";
    if (lower.endsWith(".zip") || lower.endsWith(".rar")) return "📦";
    if (lower.endsWith(".doc") || lower.endsWith(".docx")) return "📘";
    if (lower.endsWith(".ppt") || lower.endsWith(".pptx")) return "📙";
    if (lower.endsWith(".png") || lower.endsWith(".jpg") || lower.endsWith(".jpeg") || lower.endsWith(".webp")) return "🖼️";
    return "📄";
  };

  return (
    <div className="min-h-screen bg-[#0B1120] flex flex-col lg:flex-row text-white">
      <Sidebar role={role} active="Materials" />

      <div className="flex-1 p-8 overflow-y-auto">
        {/* Back Button */}
        <div className="mb-6 max-w-7xl mx-auto">
          <button
            onClick={() => navigate(-1)}
            className="flex items-center gap-2 px-5 py-2.5 bg-slate-900/60 hover:bg-slate-800 border border-slate-800 rounded-xl text-slate-305 hover:text-white text-sm font-bold transition-all duration-300 shadow-md shadow-black/10"
          >
            ← Back
          </button>
        </div>

        <div className="max-w-7xl mx-auto space-y-8">
          
          <div>
            <h1 className="text-4xl font-extrabold tracking-tight mb-2 border-l-4 border-blue-500 pl-3">Study Materials</h1>
            <p className="text-slate-400">Access academic lectures, syllabus guides, notes, and study resources.</p>
          </div>

          <div className="grid lg:grid-cols-12 gap-8">
            {role === "teacher" && (
              <div className="lg:col-span-5 bg-slate-900/60 backdrop-blur-xl border border-slate-800 rounded-3xl p-6 shadow-xl h-fit">
                <h2 className="text-2xl font-extrabold text-white mb-4 tracking-tight border-l-4 border-indigo-500 pl-3">Upload Resource</h2>
                <form onSubmit={handleUpload} className="space-y-4">
                  <div>
                    <label className="block mb-1.5 text-sm font-medium text-slate-300">Title</label>
                    <input
                      type="text"
                      placeholder="e.g. Unit 3 Compiler Design Notes"
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      className="w-full bg-slate-800/40 border border-slate-700/50 text-white placeholder-slate-500 p-3.5 rounded-xl outline-none focus:ring-2 focus:ring-blue-500 transition-all text-sm"
                      required
                    />
                  </div>

                  <div>
                    <label className="block mb-1.5 text-sm font-medium text-slate-300">Description</label>
                    <textarea
                      rows="3"
                      placeholder="Describe this resource (syllabus topics, references)..."
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      className="w-full bg-slate-800/40 border border-slate-700/50 text-white placeholder-slate-500 p-3.5 rounded-xl outline-none focus:ring-2 focus:ring-blue-500 transition-all text-sm resize-none"
                      required
                    ></textarea>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block mb-1.5 text-sm font-medium text-slate-300">Target Year</label>
                      <select
                        value={targetYear}
                        onChange={(e) => setTargetYear(e.target.value)}
                        className="w-full bg-slate-800/40 border border-slate-700/50 text-white p-3.5 rounded-xl outline-none focus:ring-2 focus:ring-blue-500 transition-all text-sm"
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
                        className="w-full bg-slate-800/40 border border-slate-700/50 text-white p-3.5 rounded-xl outline-none focus:ring-2 focus:ring-blue-500 transition-all text-sm"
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

                  <div>
                    <label className="block mb-1.5 text-sm font-medium text-slate-300">Attach File (Max 20MB)</label>
                    <input
                      id="material-file-input"
                      type="file"
                      onChange={(e) => setFile(e.target.files[0])}
                      className="w-full text-slate-350 text-sm file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-blue-600 file:text-white hover:file:bg-blue-500 cursor-pointer"
                      required
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={uploading}
                    className="w-full bg-blue-600 hover:bg-blue-500 disabled:bg-blue-800 shadow-md shadow-blue-600/20 text-white py-3.5 rounded-xl font-bold transition-all text-sm mt-2"
                  >
                    {uploading ? "Uploading..." : "Publish Material"}
                  </button>
                </form>
              </div>
            )}

            <div className={`${role === "teacher" ? "lg:col-span-7" : "lg:col-span-12"} space-y-4`}>
              <h2 className="text-2xl font-extrabold text-white tracking-tight border-l-4 border-indigo-500 pl-3">Study Guides & Notes</h2>

              {loading ? (
                <p className="text-slate-400 text-center py-12">Loading documents...</p>
              ) : materials.length === 0 ? (
                <div className="bg-slate-900/40 border border-slate-800 rounded-3xl p-12 text-center">
                  <p className="text-slate-500 text-lg">No study materials posted yet.</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {materials.map((mat) => (
                    <div
                      key={mat._id}
                      className="bg-slate-900/60 border border-slate-800 rounded-2xl p-5 hover:border-slate-700/80 transition-all duration-300 flex items-start gap-4"
                    >
                      <div className="text-4xl p-2 bg-slate-800/50 rounded-xl">
                        {getFileIcon(mat.fileUrl)}
                      </div>

                      <div className="flex-1">
                        <div className="flex justify-between items-start gap-4">
                          <div>
                            <h3 className="font-bold text-white text-lg">{mat.title}</h3>
                            <p className="text-slate-400 text-xs mt-1">
                              Target Year: <strong className="text-slate-350">{mat.targetYear || "All"}</strong> • Branch: <strong className="text-slate-350">{mat.targetBranch || "All"}</strong>
                            </p>
                          </div>

                          {role === "teacher" && (
                            <button
                              onClick={() => handleDelete(mat._id)}
                              className="text-rose-400 hover:text-rose-300 text-xs font-semibold hover:underline"
                            >
                              Delete
                            </button>
                          )}
                        </div>

                        <p className="text-slate-300 text-sm mt-3 leading-relaxed">{mat.description}</p>

                        <div className="flex justify-between items-center text-xs text-slate-500 pt-4 border-t border-slate-800/80 mt-4">
                          <span>By: <strong className="text-slate-450">{mat.teacherId?.name || "Teacher"}</strong></span>
                          
                          <div className="flex items-center gap-3">
                            {mat.fileUrl && mat.fileUrl.toLowerCase().endsWith(".pdf") ? (
                              <a
                                href={`/pdf-viewer?url=${encodeURIComponent(mat.fileUrl)}&name=${encodeURIComponent(mat.title)}`}
                                className="text-blue-400 hover:text-blue-300 font-semibold"
                              >
                                View PDF
                              </a>
                            ) : null}

                            <a
                              href={mat.fileUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="bg-slate-800 hover:bg-slate-750 text-slate-200 hover:text-white px-3 py-1.5 rounded-lg border border-slate-700/30 transition-colors font-medium"
                            >
                              Download
                            </a>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}

export default MaterialsPage;
