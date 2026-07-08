import { useSearchParams, useNavigate } from "react-router-dom";
import Sidebar from "../components/Sidebar";

function PdfViewerPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const fileUrl = searchParams.get("url");
  const fileName = searchParams.get("name") || "Document.pdf";
  const userRole = localStorage.getItem("role") || "student";

  const handleBack = () => {
    navigate(-1);
  };

  return (
    <div className="min-h-screen bg-[#0B1120] flex flex-col lg:flex-row text-white">
      <Sidebar role={userRole} active="Chats" />

      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Header */}
        <div className="bg-slate-900/80 backdrop-blur-md border-b border-slate-800 px-6 py-4 flex items-center justify-between z-10">
          <div className="flex items-center gap-4 min-w-0">
            <button 
              onClick={handleBack}
              className="p-2 hover:bg-slate-800 rounded-xl text-slate-400 hover:text-white transition-colors"
              title="Go back"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 19l-7-7m0 0l7-7m-7 7h18" />
              </svg>
            </button>
            <div className="min-w-0">
              <h1 className="text-lg font-bold truncate pr-4 text-slate-200">
                {fileName}
              </h1>
              <p className="text-xs text-slate-400 mt-0.5">CampusConnect PDF Viewer</p>
            </div>
          </div>

          <a 
            href={fileUrl} 
            target="_blank" 
            rel="noopener noreferrer" 
            className="flex items-center gap-2 bg-blue-600 hover:bg-blue-500 text-white px-4 py-2 rounded-xl text-sm font-semibold transition-all shadow-md shadow-blue-600/20"
          >
            <svg className="w-4.5 h-4.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
            </svg>
            Download
          </a>
        </div>

        {/* Viewer */}
        <div className="flex-1 bg-slate-950 relative">
          {fileUrl ? (
            <iframe 
              src={`${fileUrl}#toolbar=1`}
              title={fileName}
              className="w-full h-full border-none"
            />
          ) : (
            <div className="absolute inset-0 flex items-center justify-center text-slate-400">
              No PDF URL provided.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default PdfViewerPage;
