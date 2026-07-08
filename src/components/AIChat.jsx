import { useState, useEffect, useRef } from "react";
import { useLocation } from "react-router-dom";
import axios from "axios";
import { Bot, Send, X, Minus, Sparkles, Copy, Check, Paperclip } from "lucide-react";

function AIChat() {
  const location = useLocation();
  const messagesEndRef = useRef(null);
  const fileInputRef = useRef(null);

  const hasToken = !!localStorage.getItem("token");
  const isAuthPage = location.pathname === "/" || location.pathname === "/register";

  const [isOpen, setIsOpen] = useState(false);
  const [inputMessage, setInputMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [copiedIndex, setCopiedIndex] = useState(null);

  // File upload states
  const [attachment, setAttachment] = useState(null); // { url, name }
  const [uploadingFile, setUploadingFile] = useState(false);

  // Initialize messages state
  const [messages, setMessages] = useState([
    {
      role: "model",
      text: "Hi! I'm **Campus AI**, your virtual assistant. Ask me anything about programming, DSA, technical concepts, or general doubts! Teachers can also ask me to draft notices, materials, and curriculum descriptions."
    }
  ]);

  // Reset chat states when token is removed or user goes to auth pages
  useEffect(() => {
    if (!hasToken || isAuthPage) {
      setMessages([
        {
          role: "model",
          text: "Hi! I'm **Campus AI**, your virtual assistant. Ask me anything about programming, DSA, technical concepts, or general doubts! Teachers can also ask me to draft notices, materials, and curriculum descriptions."
        }
      ]);
      setAttachment(null);
      setIsOpen(false);
    }
  }, [hasToken, isAuthPage]);

  // Fetch private chat history from database on mount or when token becomes available
  useEffect(() => {
    if (hasToken && !isAuthPage) {
      fetchChatHistory();
    }
  }, [hasToken, location.pathname]);

  const fetchChatHistory = async () => {
    try {
      const token = localStorage.getItem("token");
      const res = await axios.get("http://localhost:5000/api/ai/history", {
        headers: { Authorization: `Bearer ${token}` }
      });

      if (res.data && res.data.success) {
        if (res.data.history.length > 0) {
          setMessages(res.data.history);
        } else {
          setMessages([
            {
              role: "model",
              text: "Hi! I'm **Campus AI**, your virtual assistant. Ask me anything about programming, DSA, technical concepts, or general doubts! Teachers can also ask me to draft notices, materials, and curriculum descriptions."
            }
          ]);
        }
      }
    } catch (error) {
      console.error("Failed to load AI chat history:", error);
    }
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  useEffect(() => {
    if (isOpen) {
      scrollToBottom();
    }
  }, [isOpen]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  if (!hasToken || isAuthPage) {
    return null;
  }

  const handleFileUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    // Validate size limit (20 MB)
    const maxLimit = 20 * 1024 * 1024;
    if (file.size > maxLimit) {
      alert("File is too large. Max limit is 20MB.");
      return;
    }

    setUploadingFile(true);
    try {
      const token = localStorage.getItem("token");
      const formData = new FormData();
      formData.append("file", file);

      const res = await axios.post(
        "http://localhost:5000/api/ai/upload",
        formData,
        {
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "multipart/form-data"
          }
        }
      );

      if (res.data && res.data.success) {
        setAttachment({
          url: res.data.fileUrl,
          name: res.data.fileName
        });
      } else {
        throw new Error(res.data?.message || "Upload failed");
      }
    } catch (err) {
      console.error("Attachment upload failed:", err);
      alert(err.response?.data?.message || "Failed to upload file attachment.");
    } finally {
      setUploadingFile(false);
      // Reset input
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const handleSend = async (e) => {
    e.preventDefault();
    if ((!inputMessage.trim() && !attachment) || loading || uploadingFile) return;

    const userMessage = inputMessage.trim() || `Analyze the attached file: ${attachment?.name}`;
    setInputMessage("");

    // Read details of attachment
    const currentAttachment = attachment;
    setAttachment(null); // clear attachment box

    // Optimistically update local view
    const newMsg = {
      role: "user",
      text: userMessage,
      fileUrl: currentAttachment?.url || "",
      fileName: currentAttachment?.name || ""
    };
    setMessages(prev => [...prev, newMsg]);
    setLoading(true);

    try {
      const token = localStorage.getItem("token");

      const res = await axios.post(
        "http://localhost:5000/api/ai/chat",
        {
          message: userMessage,
          fileUrl: currentAttachment?.url || "",
          fileName: currentAttachment?.name || ""
        },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      if (res.data && res.data.success) {
        setMessages(prev => [...prev, { role: "model", text: res.data.response }]);
      } else {
        throw new Error(res.data?.message || "Failed to generate response.");
      }
    } catch (error) {
      console.error("AI Assistant response failure:", error);
      setMessages(prev => [
        ...prev,
        {
          role: "model",
          text: "⚠️ Sorry, I encountered an error connecting to the AI helper. Please try sending your query again."
        }
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleCopyCode = (codeText, index) => {
    navigator.clipboard.writeText(codeText);
    setCopiedIndex(index);
    setTimeout(() => setCopiedIndex(null), 2000);
  };

  // Safe inline formatting and code blocks markdown support
  const formatInline = (text) => {
    if (!text) return "";
    const tokens = text.split(/(\*\*.*?\*\*|`.*?`)/g);
    return tokens.map((token, idx) => {
      if (token.startsWith("**") && token.endsWith("**")) {
        return <strong key={idx} className="font-extrabold text-white">{token.slice(2, -2)}</strong>;
      }
      if (token.startsWith("`") && token.endsWith("`")) {
        return <code key={idx} className="bg-slate-950/80 text-blue-400 font-mono text-xs px-1.5 py-0.5 rounded border border-slate-800/40">{token.slice(1, -1)}</code>;
      }
      return token;
    });
  };

  const renderMessageContent = (text) => {
    if (!text) return null;

    // Split by triple backticks for code blocks
    const parts = text.split(/(```[\s\S]*?```)/g);

    return parts.map((part, index) => {
      if (part.startsWith("```")) {
        const match = part.match(/```(\w*)\n([\s\S]*?)```/);
        const language = match ? match[1] : "";
        const code = match ? match[2] : part.slice(3, -3).trim();
        const blockId = `${index}-${code.substring(0, 10)}`;

        return (
          <div key={index} className="my-3 rounded-xl overflow-hidden border border-slate-850 bg-[#070b13] font-mono text-xs">
            <div className="bg-slate-950 px-4 py-1.5 text-[10px] font-bold text-slate-400 border-b border-slate-900/80 uppercase tracking-wider flex justify-between items-center">
              <span>{language || "code"}</span>
              <button
                onClick={() => handleCopyCode(code, blockId)}
                className="flex items-center gap-1 hover:text-white transition-colors cursor-pointer"
              >
                {copiedIndex === blockId ? (
                  <>
                    <Check className="w-3 h-3 text-emerald-400" />
                    <span className="text-[9px] text-emerald-455">copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3 h-3" />
                    <span className="text-[9px] lowercase opacity-50">copy</span>
                  </>
                )}
              </button>
            </div>
            <pre className="p-4 overflow-x-auto text-slate-300 select-all leading-relaxed">
              <code>{code}</code>
            </pre>
          </div>
        );
      }

      const lines = part.split("\n");
      return (
        <div key={index} className="space-y-1">
          {lines.map((line, lineIdx) => {
            const isBullet = line.trim().startsWith("* ") || line.trim().startsWith("- ");
            const content = isBullet ? line.trim().substring(2) : line;
            const formatted = formatInline(content);

            if (isBullet) {
              return (
                <ul key={lineIdx} className="list-disc pl-5 my-0.5 text-slate-300">
                  <li>{formatted}</li>
                </ul>
              );
            }

            return line.trim() ? (
              <p key={lineIdx} className="text-slate-300 leading-relaxed text-[13px]">
                {formatted}
              </p>
            ) : (
              <div key={lineIdx} className="h-1.5" />
            );
          })}
        </div>
      );
    });
  };

  return (
    <>
      {/* Floating Action Button */}
      {!isOpen && (
        <button
          onClick={() => setIsOpen(true)}
          className="fixed bottom-6 right-6 z-50 flex items-center gap-2.5 px-4.5 py-3 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-extrabold rounded-2xl shadow-xl shadow-blue-500/20 hover:shadow-blue-500/40 transition-all duration-300 hover:scale-[1.04] cursor-pointer group"
        >
          <div className="bg-white/10 p-1 rounded-lg">
            <Bot className="w-4 h-4 animate-pulse" />
          </div>
          <span className="text-sm tracking-wide">Campus AI</span>
        </button>
      )}

      {/* Chat Popup Window */}
      {isOpen && (
        <div className="fixed bottom-6 right-6 w-96 max-w-[calc(100vw-32px)] h-[550px] bg-slate-950/95 backdrop-blur-2xl border border-slate-800/80 rounded-3xl shadow-2xl flex flex-col z-50 overflow-hidden transition-all duration-300 animate-in fade-in slide-in-from-bottom-6">
          {/* Header */}
          <div className="bg-slate-900/60 backdrop-blur-md px-5 py-4 border-b border-slate-850 flex justify-between items-center">
            <div className="flex items-center gap-2.5">
              <div className="p-1.5 bg-blue-500/10 border border-blue-500/20 rounded-xl text-blue-400">
                <Bot className="w-4 h-4" />
              </div>
              <div className="flex flex-col">
                <span className="text-sm font-extrabold text-white">Campus AI Assistant</span>
                <span className="text-[10px] font-medium text-slate-500 flex items-center gap-1">
                  <Sparkles className="w-3 h-3 text-indigo-400" /> Private Chat Log
                </span>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setIsOpen(false)}
                className="p-1.5 hover:bg-slate-800 rounded-lg text-slate-400 hover:text-white transition-colors cursor-pointer"
                title="Minimize"
              >
                <Minus className="w-4 h-4" />
              </button>
              <button
                onClick={() => setIsOpen(false)}
                className="p-1.5 hover:bg-rose-500/10 hover:text-rose-400 rounded-lg text-slate-400 transition-colors cursor-pointer"
                title="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Chat Messages Log */}
          <div className="flex-1 overflow-y-auto p-5 space-y-4 scrollbar-thin scrollbar-thumb-slate-850">
            {messages.map((msg, index) => (
              <div
                key={index}
                className={`flex flex-col ${msg.role === "user" ? "items-end" : "items-start"}`}
              >
                <div
                  className={`px-4 py-3 rounded-2xl text-[13px] break-words ${msg.role === "user"
                      ? "bg-blue-600 text-white rounded-tr-none max-w-[85%] shadow-md shadow-blue-600/5"
                      : "bg-slate-900/60 border border-slate-800/60 text-slate-100 rounded-tl-none max-w-[85%] shadow-sm"
                    }`}
                >
                  {renderMessageContent(msg.text)}

                  {/* Render attached files within bubbles */}
                  {msg.fileUrl && (
                    <div className="mt-2.5 p-2 bg-slate-950/60 rounded-xl border border-slate-800/60 flex items-center justify-between gap-3 text-[11px] text-slate-350">
                      <div className="flex items-center gap-2 min-w-0">
                        <Paperclip className="w-3.5 h-3.5 text-blue-400 shrink-0" />
                        <span className="truncate max-w-[130px] font-medium">{msg.fileName || "Attachment"}</span>
                      </div>
                      <a
                        href={msg.fileUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-blue-450 hover:text-blue-350 font-bold ml-auto"
                      >
                        Open
                      </a>
                    </div>
                  )}
                </div>
              </div>
            ))}

            {/* Loading / Typing indicator */}
            {loading && (
              <div className="flex flex-col items-start">
                <div className="px-4 py-3 bg-slate-900/60 border border-slate-800/60 rounded-2xl rounded-tl-none flex items-center gap-1">
                  <span className="w-1.5 h-1.5 bg-blue-500 rounded-full animate-bounce [animation-delay:-0.3s]"></span>
                  <span className="w-1.5 h-1.5 bg-blue-500 rounded-full animate-bounce [animation-delay:-0.15s]"></span>
                  <span className="w-1.5 h-1.5 bg-blue-500 rounded-full animate-bounce"></span>
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Attachment Preview Box */}
          {attachment && (
            <div className="bg-slate-900/80 border-t border-slate-850 px-4 py-2 flex items-center justify-between gap-3 text-xs text-slate-300">
              <div className="flex items-center gap-2 min-w-0">
                <Paperclip className="w-3.5 h-3.5 text-blue-400 shrink-0 animate-bounce" />
                <span className="truncate max-w-[200px] font-semibold text-slate-200">{attachment.name}</span>
              </div>
              <button
                onClick={() => setAttachment(null)}
                className="p-1 hover:bg-slate-800 rounded text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* Footer Input Area */}
          <form onSubmit={handleSend} className="p-3 bg-slate-950 border-t border-slate-900/80 flex gap-2 items-center">
            {/* Hidden File Input */}
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleFileUpload}
              className="hidden"
            />

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={loading || uploadingFile}
              className="p-2.5 bg-slate-900 hover:bg-slate-800 text-slate-400 hover:text-white border border-slate-800/80 rounded-xl cursor-pointer transition-colors flex items-center justify-center shrink-0 disabled:opacity-40"
              title="Attach document or image"
            >
              {uploadingFile ? (
                <div className="w-4 h-4 border-2 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
              ) : (
                <Paperclip className="w-4 h-4" />
              )}
            </button>

            <input
              type="text"
              value={inputMessage}
              onChange={(e) => setInputMessage(e.target.value)}
              placeholder="Ask a question or request notice content..."
              className="flex-1 bg-slate-900 border border-slate-800/80 focus:border-blue-500/50 rounded-xl px-4 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:ring-0 transition-colors"
              disabled={loading || uploadingFile}
            />

            <button
              type="submit"
              disabled={(!inputMessage.trim() && !attachment) || loading || uploadingFile}
              className="p-2.5 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white rounded-xl shadow-md transition-all disabled:opacity-40 disabled:hover:from-blue-600 disabled:hover:to-indigo-600 shrink-0 cursor-pointer flex items-center justify-center"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      )}
    </>
  );
}

export default AIChat;
