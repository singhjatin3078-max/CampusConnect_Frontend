import {
  useEffect,
  useState,
  useRef
} from "react";

import {
  useParams,
  useNavigate
} from "react-router-dom";

import axios from "axios";

import Sidebar from "../components/Sidebar";
import socket from "../socket";

function GroupChatPage() {

  const { groupId } = useParams();
  const navigate = useNavigate();

  const [group, setGroup] =
    useState(null);

  const [messages, setMessages] =
    useState([]);

  const [text, setText] =
    useState("");

    const [onlineUsers, setOnlineUsers] =
  useState([]);

  const [typingUser, setTypingUser] =
  useState("");

  const messagesEndRef =
    useRef(null);

  const currentUserId =
    localStorage.getItem(
      "userId"
    );

  const fileInputRef = useRef(null);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadError, setUploadError] = useState("");
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [isEditingName, setIsEditingName] = useState(false);
  const [editedGroupName, setEditedGroupName] = useState("");
  const [isMembersModalOpen, setIsMembersModalOpen] = useState(false);

  // Forward message states
  const [isForwardModalOpen, setIsForwardModalOpen] = useState(false);
  const [messageToForward, setMessageToForward] = useState(null);
  const [forwardTargets, setForwardTargets] = useState([]);
  const [forwardSearch, setForwardSearch] = useState("");

  const getChatFontSizeClass = () => {
    const size = localStorage.getItem("chatTextSize") || "medium";
    if (size === "small") return "text-[11px]";
    if (size === "large") return "text-[15px]";
    if (size === "extra-large") return "text-[17px]";
    return "text-[13px]";
  };

  const openForwardModal = (msg) => {
    setMessageToForward(msg);
    setIsForwardModalOpen(true);
    loadForwardTargets();
  };

  const loadForwardTargets = async () => {
    try {
      const token = localStorage.getItem("token");
      const convRes = await axios.get("http://localhost:5000/api/chat/conversations", {
        headers: { Authorization: `Bearer ${token}` }
      });
      const groupRes = await axios.get("http://localhost:5000/api/groups/my-groups", {
        headers: { Authorization: `Bearer ${token}` }
      });
      const usersRes = await axios.get("http://localhost:5000/api/chat/users", {
        headers: { Authorization: `Bearer ${token}` }
      });

      const targets = [];
      const addedUserIds = new Set();

      // Recent conversations
      convRes.data.forEach(c => {
        if (c.otherParticipant) {
          targets.push({
            id: c._id,
            name: c.otherParticipant.name,
            type: "direct"
          });
          addedUserIds.add(c.otherParticipant._id.toString());
        }
      });

      // Groups
      groupRes.data.forEach(g => {
        targets.push({
          id: g._id,
          name: g.name,
          type: "group"
        });
      });

      // Other Teachers
      if (usersRes.data.teachers) {
        usersRes.data.teachers.forEach(t => {
          if (!addedUserIds.has(t._id.toString())) {
            targets.push({
              id: t._id,
              name: t.name,
              type: "user"
            });
          }
        });
      }

      // Other Students
      if (usersRes.data.students) {
        usersRes.data.students.forEach(s => {
          if (!addedUserIds.has(s._id.toString())) {
            targets.push({
              id: s._id,
              name: s.name,
              type: "user"
            });
          }
        });
      }

      setForwardTargets(targets);
    } catch (error) {
      console.error("Failed to load forward targets:", error);
    }
  };

  const handleConfirmForward = async (target) => {
    try {
      const token = localStorage.getItem("token");
      await axios.post("http://localhost:5000/api/chat/forward", {
        originalMessageId: messageToForward._id,
        targetType: target.type,
        targetId: target.id
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      alert(`Message forwarded successfully!`);
      setIsForwardModalOpen(false);
      setMessageToForward(null);
      setForwardSearch("");
    } catch (error) {
      console.error("Failed to forward message:", error);
      alert(error.response?.data?.message || "Failed to forward message");
    }
  };

  const formatBytes = (bytes, decimals = 2) => {
    if (bytes === 0) return "0 Bytes";
    const k = 1024;
    const dm = decimals < 0 ? 0 : decimals;
    const sizes = ["Bytes", "KB", "MB", "GB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + " " + sizes[i];
  };

  const triggerFileUpload = () => {
    if (uploading) return;
    setUploadError("");
    fileInputRef.current.click();
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    // Validate size (20MB)
    const maxSize = 20 * 1024 * 1024;
    if (file.size > maxSize) {
      setUploadError("File is too large. Maximum size allowed is 20MB.");
      return;
    }

    // Validate extensions
    const allowedExtensions = [
      "jpg", "jpeg", "png", "webp",
      "pdf",
      "doc", "docx",
      "ppt", "pptx",
      "zip"
    ];
    const extension = file.name.split(".").pop().toLowerCase();
    if (!allowedExtensions.includes(extension)) {
      setUploadError(`Unsupported file format. Allowed: ${allowedExtensions.join(", ")}`);
      return;
    }

    // Prepare FormData
    const formData = new FormData();
    formData.append("file", file);

    setUploading(true);
    setUploadProgress(0);
    setUploadError("");

    try {
      const token = localStorage.getItem("token");
      await axios.post(
        `http://localhost:5000/api/groups/${groupId}/upload`,
        formData,
        {
          headers: {
            "Content-Type": "multipart/form-data",
            Authorization: `Bearer ${token}`
          },
          onUploadProgress: (progressEvent) => {
            const percentCompleted = Math.round(
              (progressEvent.loaded * 100) / progressEvent.total
            );
            setUploadProgress(percentCompleted);
          }
        }
      );
      
      // Clear file input
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    } catch (error) {
      console.error("Error uploading file:", error);
      setUploadError(
        error.response?.data?.message || "File upload failed. Please try again."
      );
    } finally {
      setUploading(false);
    }
  };

  const deleteMessage = async (messageId) => {
    if (!window.confirm("Are you sure you want to delete this message? This action cannot be undone.")) {
      return;
    }

    try {
      const token = localStorage.getItem("token");
      await axios.delete(
        `http://localhost:5000/api/groups/${groupId}/messages/${messageId}`,
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );
    } catch (error) {
      console.error("Error deleting message:", error);
      alert(error.response?.data?.message || "Failed to delete message");
    }
  };

  useEffect(() => {

  fetchGroup();
  fetchMessages();

  socket.emit(
  "register-user",
  {
    userId: currentUserId,
    name:
      localStorage.getItem(
        "userName"
      ),
    email:
      localStorage.getItem(
        "userEmail"
      )
  }
);

  socket.emit(
    "join-group",
    groupId
  );

  socket.on(
    "receive-message",
    (message) => {

      setMessages(prev => [
        ...prev,
        message
      ]);

    }
  );

  socket.on(
    "online-users",
    (users) => {

      setOnlineUsers(users);

    }
  );

  socket.on(
    "user-typing",
    (userName) => {

      setTypingUser(
        userName
      );

    }
  );

  socket.on(
    "user-stop-typing",
    () => {

      setTypingUser("");

    }
  );

  socket.on(
    "message-deleted",
    (updatedMessage) => {
      setMessages(prev => prev.map(msg => msg._id === updatedMessage._id ? updatedMessage : msg));
    }
  );

  socket.on("group-renamed", (data) => {
    if (data.groupId === groupId) {
      setGroup(prev => prev ? { ...prev, name: data.name } : null);
    }
  });

  socket.on("chat-cleared", (data) => {
    if (data.groupId === groupId) {
      setMessages([]);
    }
  });

  return () => {

    socket.off(
      "receive-message"
    );

    socket.off(
      "online-users"
    );

    socket.off(
      "user-typing"
    );

    socket.off(
      "user-stop-typing"
    );

    socket.off(
      "message-deleted"
    );

    socket.off("group-renamed");
    socket.off("chat-cleared");

  };

}, [groupId]);

  useEffect(() => {

    messagesEndRef.current
      ?.scrollIntoView({
        behavior: "smooth"
      });

  }, [messages]);

  const handleRenameGroup = async () => {
    if (!editedGroupName.trim()) {
      alert("Group name cannot be empty");
      return;
    }
    try {
      const token = localStorage.getItem("token");
      await axios.put(`http://localhost:5000/api/groups/${groupId}/rename`, {
        name: editedGroupName
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setGroup(prev => prev ? { ...prev, name: editedGroupName } : null);
      setIsEditingName(false);
    } catch (error) {
      console.error("Failed to rename group:", error);
      alert(error.response?.data?.message || "Failed to rename group");
    }
  };

  const handleClearChat = async () => {
    if (!window.confirm("Are you sure you want to delete the WHOLE chat? This will remove all messages from this group for everyone and cannot be undone.")) {
      return;
    }
    try {
      const token = localStorage.getItem("token");
      await axios.delete(`http://localhost:5000/api/groups/${groupId}/clear-chat`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setMessages([]);
      alert("Chat cleared successfully!");
    } catch (error) {
      console.error("Failed to clear chat:", error);
      alert(error.response?.data?.message || "Failed to clear chat");
    }
  };

  const fetchGroup = async () => {

    try {

      const token =
        localStorage.getItem(
          "token"
        );

      const res =
        await axios.get(
          `http://localhost:5000/api/groups/${groupId}`,
          {
            headers: {
              Authorization:
                `Bearer ${token}`
            }
          }
        );

      setGroup(res.data);

    } catch (error) {

      console.log(error);

    }

  };

  const fetchMessages = async () => {

    try {

      const token =
        localStorage.getItem(
          "token"
        );

      const res =
        await axios.get(
          `http://localhost:5000/api/groups/${groupId}/messages`,
          {
            headers: {
              Authorization:
                `Bearer ${token}`
            }
          }
        );

      setMessages(
        res.data
      );

    } catch (error) {

      console.log(error);

    }

  };

  const sendMessage = () => {

    if (!text.trim()) {
      return;
    }

    socket.emit(
      "send-message",
      {
        groupId,
        sender:
          currentUserId,
        text
      }
    );

    setText("");
    socket.emit(
  "typing-stop",
  groupId
);

  };

  const studentMembers = (group?.members || []).filter(member => member._id !== group?.createdBy?._id);
  const sortedStudents = [...studentMembers].sort((a, b) => {
    const aOnline = onlineUsers.some((ou) => ou.userId === a._id);
    const bOnline = onlineUsers.some((ou) => ou.userId === b._id);
    if (aOnline && !bOnline) return -1;
    if (!aOnline && bOnline) return 1;
    return 0;
  });

  return (
    <div className="min-h-screen bg-[#0B1120] flex flex-col lg:flex-row">

      <Sidebar
        role={
          localStorage.getItem(
            "role"
          )
        }
        active="Chats"
      />

      <div className="flex-1 flex flex-col">
        {/* Back Button */}
        <div className="px-6 pt-4 bg-slate-900/60 backdrop-blur-xl">
          <button
            onClick={() => navigate(-1)}
            className="flex items-center gap-2 px-5 py-2.5 bg-slate-800/80 hover:bg-slate-700 border border-slate-700/50 rounded-xl text-slate-300 hover:text-white text-sm font-bold transition-all duration-300 shadow-md shadow-black/10"
          >
            ← Back
          </button>
        </div>

        {/* Header */}

        <div className="bg-slate-900/60 backdrop-blur-xl border-slate-800 shadow-xl shadow-black/40 px-6 py-4">

          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            {isEditingName ? (
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={editedGroupName}
                  onChange={(e) => setEditedGroupName(e.target.value)}
                  className="bg-slate-800 border border-slate-700/50 text-white px-3.5 py-2 rounded-xl text-xl focus:ring-2 focus:ring-blue-500 outline-none transition-all duration-300"
                />
                <button
                  onClick={handleRenameGroup}
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-500 rounded-xl text-sm font-semibold transition-all duration-300 shadow-lg shadow-blue-600/20"
                >
                  Save
                </button>
                <button
                  onClick={() => setIsEditingName(false)}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-xl text-sm font-semibold transition-all duration-300"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-3">
                <h1 className="text-3xl font-extrabold text-blue-400 tracking-tight border-l-4 border-blue-500 pl-3">
                  {group?.name || "Loading..."}
                </h1>
                {localStorage.getItem("role") === "teacher" && (
                  <button
                    onClick={() => {
                      setEditedGroupName(group?.name || "");
                      setIsEditingName(true);
                    }}
                    className="p-2 bg-slate-800/80 hover:bg-slate-700 border border-slate-700/55 rounded-xl text-sm text-slate-300 transition-all duration-300 hover:scale-105"
                    title="Edit group name"
                  >
                    ✏️
                  </button>
                )}
              </div>
            )}

            {localStorage.getItem("role") === "teacher" && (
              <button
                onClick={handleClearChat}
                className="px-4 py-2.5 bg-red-500/10 hover:bg-red-500/25 border border-red-500/20 hover:border-red-500/30 text-red-400 rounded-xl text-xs font-bold transition-all duration-300 flex items-center gap-1.5 shadow-lg shadow-red-500/5"
                title="Delete whole chat"
              >
                🗑️ Clear Chat
              </button>
            )}
          </div>

          <p className="text-slate-400 mt-1">
            Department:
            {" "}
            {group?.department}
          </p>

          <p className="text-slate-400">
            Members:
            {" "}
            {group?.members?.length || 0}
          </p>

          <div className="mt-4">

            <p className="font-semibold text-slate-200 mb-2">
              Group Members:
            </p>

            <div className="flex flex-wrap gap-2">

              {group?.createdBy && (
                <span
                  key={group.createdBy._id}
                  className={`px-3 py-1 rounded-full text-sm border border-slate-700/50 ${
                    onlineUsers.some((ou) => ou.userId === group.createdBy._id)
                      ? "bg-emerald-500/20 text-emerald-400 border-emerald-500/30"
                      : "bg-slate-800 text-slate-300 border-slate-700/50"
                  }`}
                >
                  {onlineUsers.some((ou) => ou.userId === group.createdBy._id) ? "🟢 " : "⚪ "}
                  {group.createdBy.name} (Teacher)
                </span>
              )}

              {sortedStudents.slice(0, 5).map((member) => {
                const isOnline = onlineUsers.some((ou) => ou.userId === member._id);
                return (
                  <span
                    key={member._id}
                    className={`px-3 py-1 rounded-full text-sm border border-slate-700/50 ${
                      isOnline
                        ? "bg-emerald-500/20 text-emerald-400 border-emerald-500/30"
                        : "bg-slate-800 text-slate-300 border-slate-700/50"
                    }`}
                  >
                    {isOnline ? "🟢 " : "⚪ "}
                    {member.name}
                  </span>
                );
              })}

              {sortedStudents.length > 5 && (
                <button
                  onClick={() => setIsMembersModalOpen(true)}
                  className="px-3 py-1 rounded-full text-sm border border-blue-500/35 bg-blue-500/10 text-blue-400 hover:bg-blue-500/20 transition-all font-semibold"
                >
                  many more ......
                </button>
              )}

            </div>

          </div>

          <p className="text-slate-400">
            Created By:
            {" "}
            {group?.createdBy?.name ||
              "Teacher"}
          </p>

        </div>

        {/* Messages */}

        <div className="flex-1 overflow-y-auto p-6 space-y-4">

          {messages.map((msg) => {

            const isMine =
              msg.sender?._id ===
              currentUserId;

            return (

              <div
                key={msg._id}
                className={`flex ${
                  isMine
                    ? "justify-end"
                    : "justify-start"
                }`}
              >

                <div
                  className={`max-w-[85%] sm:max-w-sm px-3 py-2 rounded-xl border shadow-md transition-all ${
                    isMine
                      ? "bg-blue-600/20 border-blue-500/35 text-slate-100 shadow-blue-900/5"
                      : "bg-slate-900/60 border-slate-800/90 text-slate-200 shadow-black/10"
                  }`}
                >
                  <div className="flex justify-between items-center gap-4 mb-0.5">
                    <p
                      className={`text-[11px] font-bold tracking-wide ${
                        isMine ? "text-blue-300" : "text-blue-400"
                      }`}
                    >
                      {msg.sender?.name || "User"}
                    </p>
                    <div className="flex items-center gap-1">
                      {!msg.isDeleted && (
                        <button
                          onClick={() => openForwardModal(msg)}
                          className="text-slate-400 hover:text-blue-400 transition-colors p-0.5 rounded hover:bg-slate-800/30"
                          title="Forward message"
                        >
                          <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 5l7 7-7 7M5 5l7 7-7 7"></path>
                          </svg>
                        </button>
                      )}
                      {isMine && !msg.isDeleted && (
                        <button
                          onClick={() => deleteMessage(msg._id)}
                          className="text-slate-400 hover:text-red-400 transition-colors p-0.5 rounded hover:bg-slate-800/30"
                          title="Delete message"
                        >
                          <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                          </svg>
                        </button>
                      )}
                    </div>
                  </div>

                  {msg.isDeleted ? (
                    <p className="text-[12px] text-slate-400/60 italic flex items-center gap-1.5 py-0.5">
                      <svg className="w-3.5 h-3.5 text-slate-500/70" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M18.364 18.364A9 9 0 005.636 5.636m12.728 12.728A9 9 0 015.636 5.636m12.728 12.728L5.636 5.636" />
                      </svg>
                      This message was deleted
                    </p>
                  ) : msg.messageType === "file" ? (
                    msg.fileName?.match(/\.(jpeg|jpg|gif|png|webp)$/i) ? (
                      <div className="mt-1.5 rounded-lg overflow-hidden border border-slate-700/25 max-w-[240px] relative group">
                        <img 
                          src={msg.fileUrl} 
                          alt={msg.fileName} 
                          className="max-h-40 object-cover w-full bg-slate-950/20"
                        />
                        <div className="p-1.5 bg-slate-900/90 text-[10px] flex justify-between items-center gap-2 border-t border-slate-800/80">
                          <span className="truncate text-slate-300 font-medium max-w-[120px]">{msg.fileName}</span>
                          <div className="flex items-center gap-1">
                            <a 
                              href={msg.fileUrl} 
                              target="_blank" 
                              rel="noopener noreferrer" 
                              className="text-blue-400 hover:text-blue-300 p-0.5 hover:bg-slate-800 rounded transition-colors"
                              title="Open image"
                            >
                              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"></path></svg>
                            </a>
                            {isMine && (
                              <button 
                                onClick={() => deleteMessage(msg._id)}
                                className="text-red-400 hover:text-red-300 p-0.5 hover:bg-slate-800 rounded transition-colors"
                                title="Delete file"
                              >
                                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path></svg>
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    ) : msg.fileName?.endsWith(".pdf") ? (
                      <div className="mt-1.5 bg-slate-950/40 border border-slate-800/80 rounded-lg p-2 max-w-[270px] hover:border-slate-700/60 transition-all flex items-center justify-between gap-3">
                        <div className="flex items-center gap-2 min-w-0">
                          <div className="p-1.5 bg-red-500/10 rounded text-red-400 shrink-0">
                            <svg className="w-4.5 h-4.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z"></path></svg>
                          </div>
                          <div className="min-w-0">
                            <p className="text-[11px] font-semibold text-slate-200 truncate max-w-[110px]">{msg.fileName}</p>
                            <p className="text-[9px] text-slate-400 mt-0.5">{formatBytes(msg.fileSize)}</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <a 
                            href={`/pdf-viewer?url=${encodeURIComponent(msg.fileUrl)}&name=${encodeURIComponent(msg.fileName)}`}
                            className="bg-blue-600/80 hover:bg-blue-600 text-white text-center py-1 px-2 rounded text-[10px] font-medium transition-colors"
                          >
                            Open
                          </a>
                          <a 
                            href={msg.fileUrl} 
                            target="_blank" 
                            rel="noopener noreferrer" 
                            className="p-1 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded hover:text-white transition-colors border border-slate-700/30"
                            title="Download PDF"
                          >
                            <svg className="w-3 h-3 text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"></path></svg>
                          </a>
                          {isMine && (
                            <button 
                              onClick={() => deleteMessage(msg._id)}
                              className="p-1 bg-red-500/10 hover:bg-red-500/20 text-red-400 rounded transition-colors border border-red-500/20"
                              title="Delete PDF"
                            >
                              <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path></svg>
                            </button>
                          )}
                        </div>
                      </div>
                    ) : (
                      <div className="mt-1.5 bg-slate-950/40 border border-slate-800/80 rounded-lg p-2 max-w-[270px] hover:border-slate-700/60 transition-all flex items-center justify-between gap-3">
                        <div className="flex items-center gap-2 min-w-0">
                          <div className="p-1.5 bg-blue-500/10 rounded text-blue-400 shrink-0">
                            <svg className="w-4.5 h-4.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z"></path></svg>
                          </div>
                          <div className="min-w-0">
                            <p className="text-[11px] font-semibold text-slate-200 truncate max-w-[130px]">{msg.fileName}</p>
                            <p className="text-[9px] text-slate-400 mt-0.5">{formatBytes(msg.fileSize)}</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <a 
                            href={msg.fileUrl} 
                            target="_blank" 
                            rel="noopener noreferrer" 
                            className="p-1 bg-slate-800 hover:bg-slate-700 text-slate-350 rounded hover:text-white transition-colors border border-slate-700/30"
                            title="Download file"
                          >
                            <svg className="w-3 h-3 text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"></path></svg>
                          </a>
                          {isMine && (
                            <button 
                              onClick={() => deleteMessage(msg._id)}
                              className="p-1 bg-red-500/10 hover:bg-red-500/20 text-red-400 rounded transition-colors border border-red-500/20"
                              title="Delete file"
                            >
                              <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path></svg>
                            </button>
                          )}
                        </div>
                      </div>
                    )
                  ) : (
                    <p className={`${getChatFontSizeClass()} leading-relaxed mt-0.5 text-slate-200`}>
                      {msg.text}
                    </p>
                  )}

                  <span className={`text-[9px] text-right block select-none mt-1 opacity-70 ${
                    isMine ? "text-blue-300" : "text-slate-400"
                  }`}>
                    {msg.createdAt
                      ? new Date(msg.createdAt).toLocaleTimeString([], {
                          hour: "2-digit",
                          minute: "2-digit"
                        })
                      : "Now"}
                  </span>
                </div>

              </div>

            );

          })}
          {typingUser && (

  <p className="text-sm text-slate-400 italic">

    {typingUser}
    {" "}
    is typing...

  </p>

)}

          <div
          
            ref={messagesEndRef}
          />

        </div>

        {/* Upload Status / Error Bar */}
        {(uploading || uploadError) && (
          <div className="bg-slate-900/80 backdrop-blur-md px-6 py-2 border-t border-slate-800 flex flex-col gap-1.5">
            {uploading && (
              <div className="flex items-center justify-between text-xs text-blue-400">
                <span className="flex items-center gap-2">
                  <svg className="animate-spin h-3.5 w-3.5 text-blue-500" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  Uploading file...
                </span>
                <span className="font-semibold">{uploadProgress}%</span>
              </div>
            )}
            {uploading && (
              <div className="w-full bg-slate-800 rounded-full h-1">
                <div 
                  className="bg-blue-500 h-1 rounded-full transition-all duration-300" 
                  style={{ width: `${uploadProgress}%` }}
                ></div>
              </div>
            )}
            {uploadError && (
              <div className="flex justify-between items-center text-xs text-red-400">
                <span>{uploadError}</span>
                <button 
                  onClick={() => setUploadError("")}
                  className="text-slate-400 hover:text-slate-300 font-bold ml-2"
                >
                  ✕
                </button>
              </div>
            )}
          </div>
        )}

        {/* Input */}
        <div className="bg-slate-900/60 backdrop-blur-xl border-slate-800 p-4 flex gap-3 border-t items-center">
          
          {/* Hidden File Input */}
          <input 
            type="file" 
            ref={fileInputRef} 
            onChange={handleFileUpload} 
            className="hidden" 
          />

          {/* File Upload Button */}
          <button
            onClick={triggerFileUpload}
            disabled={uploading}
            className={`p-3 bg-slate-800/80 hover:bg-slate-700 border border-slate-700/50 hover:border-slate-600 rounded-xl transition-all duration-300 text-slate-300 ${uploading ? "opacity-50 cursor-not-allowed" : ""}`}
            title="Attach file"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15.172 7l-6.586 6.586a2 2 0 102.828 2.828l6.414-6.586a4 4 0 00-5.656-5.656l-6.415 6.585a6 6 0 108.486 8.486L20.5 13"></path>
            </svg>
          </button>

          {/* Emoji Picker Button */}
          <div className="relative">
            <button
              onClick={() => setShowEmojiPicker(!showEmojiPicker)}
              className="p-3 bg-slate-800/80 hover:bg-slate-700 border border-slate-700/50 hover:border-slate-600 rounded-xl transition-all duration-300 text-slate-300"
              title="Choose emoji"
            >
              😀
            </button>
            {showEmojiPicker && (
              <div className="absolute bottom-full mb-3 left-0 bg-slate-900 border border-slate-800 rounded-2xl p-4 shadow-2xl z-50 grid grid-cols-6 gap-2 w-56 backdrop-blur-xl">
                {["😀", "😂", "😍", "👍", "🔥", "🎉", "❤️", "🚀", "😎", "🙌", "👏", "💡", "🤔", "👀", "✨", "💯", "👋", "🙏"].map(emoji => (
                  <button
                    key={emoji}
                    onClick={() => {
                      setText(prev => prev + emoji);
                      setShowEmojiPicker(false);
                    }}
                    className="text-xl p-1.5 hover:bg-slate-800 rounded-xl transition-all hover:scale-110"
                  >
                    {emoji}
                  </button>
                ))}
              </div>
            )}
          </div>

          <input
            type="text"
            value={text}
            onChange={(e) => {
              setText(e.target.value);
              socket.emit("typing-start", {
                groupId,
                userName: localStorage.getItem("userEmail")
              });
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                sendMessage();
              }
            }}
            placeholder="Type message..."
            className="flex-1 border border-slate-700/50 bg-slate-800/50 text-white placeholder-slate-400 p-3 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-300 shadow-inner shadow-black/20"
          />

          <button
            onClick={sendMessage}
            className="bg-blue-600 hover:bg-blue-700 shadow-lg shadow-blue-600/30 hover:shadow-blue-500/50 transition-all duration-300 hover:-translate-y-0.5 text-white px-6 py-3.5 rounded-xl font-semibold"
          >
            Send
          </button>

        </div>

      </div>

      {/* Forward Modal */}
      {isForwardModalOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-[#0B1120] border border-slate-800 rounded-3xl w-full max-w-md p-6 flex flex-col max-h-[80vh] shadow-2xl">
            <div className="flex justify-between items-center pb-4 border-b border-slate-800">
              <h3 className="text-lg font-bold text-white">Forward Message</h3>
              <button
                onClick={() => {
                  setIsForwardModalOpen(false);
                  setMessageToForward(null);
                  setForwardSearch("");
                }}
                className="text-slate-400 hover:text-white transition-colors"
              >
                ✕
              </button>
            </div>

            <div className="my-4 relative">
              <input
                type="text"
                placeholder="Search recipient or group..."
                value={forwardSearch}
                onChange={(e) => setForwardSearch(e.target.value)}
                className="w-full bg-slate-900/60 border border-slate-800 text-white placeholder-slate-500 p-2.5 pl-9 rounded-xl outline-none focus:ring-1 focus:ring-blue-500 text-xs"
              />
              <svg className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"></path>
              </svg>
            </div>

            <div className="flex-1 overflow-y-auto space-y-1.5 scrollbar-thin">
              {forwardTargets
                .filter(t => t.name?.toLowerCase().includes(forwardSearch.toLowerCase()))
                .map(target => (
                  <div
                    key={`${target.type}-${target.id}`}
                    onClick={() => handleConfirmForward(target)}
                    className="p-3 bg-slate-900/40 hover:bg-blue-600/10 border border-slate-800 hover:border-blue-500/20 rounded-2xl flex items-center justify-between cursor-pointer transition-all duration-200"
                  >
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-full bg-slate-800 flex items-center justify-center font-bold text-slate-350 text-xs uppercase border border-slate-700/30">
                        {target.name?.charAt(0)}
                      </div>
                      <div>
                        <p className="text-xs font-bold text-slate-200">{target.name}</p>
                        <span className="text-[9px] text-slate-500 font-semibold uppercase tracking-wider block mt-0.5">
                          {target.type === "group" ? "👥 Group" : target.type === "user" ? "👤 Contact" : "👤 Direct Chat"}
                        </span>
                      </div>
                    </div>
                    <button className="bg-blue-600 hover:bg-blue-500 text-white text-[10px] font-bold px-3 py-1.5 rounded-lg transition-all">
                      Send
                    </button>
                  </div>
                ))}
              {forwardTargets.filter(t => t.name?.toLowerCase().includes(forwardSearch.toLowerCase())).length === 0 && (
                <p className="text-slate-500 text-center text-xs py-6">No recipients found</p>
              )}
            </div>
          </div>
        </div>
      )}
      {/* Members Modal */}
      {isMembersModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="bg-[#0B1120] border border-slate-800 rounded-3xl w-full max-w-md shadow-2xl p-6 relative animate-in fade-in zoom-in-95 duration-200">
            <button
              onClick={() => setIsMembersModalOpen(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-white transition-colors"
            >
              ✕
            </button>
            <h2 className="text-xl font-bold text-white mb-4">All Group Members</h2>
            <div className="max-h-96 overflow-y-auto space-y-2 pr-1 scrollbar-thin">
              {group?.createdBy && (
                <div className="flex items-center justify-between p-3 bg-slate-900/60 rounded-xl border border-slate-800">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-500"></span>
                    <span className="text-slate-200 font-medium">{group.createdBy.name}</span>
                  </div>
                  <span className="text-xs text-slate-400 font-bold uppercase tracking-wider">Teacher</span>
                </div>
              )}
              {sortedStudents.map(member => {
                const isOnline = onlineUsers.some((ou) => ou.userId === member._id);
                return (
                  <div key={member._id} className="flex items-center justify-between p-3 bg-slate-900/30 rounded-xl border border-slate-800/60">
                    <div className="flex items-center gap-2">
                      <span className={`w-2.5 h-2.5 rounded-full ${isOnline ? "bg-emerald-500 animate-pulse" : "bg-slate-650"}`}></span>
                      <span className="text-slate-200 font-medium">{member.name}</span>
                    </div>
                    <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold uppercase tracking-wider ${
                      isOnline ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20" : "bg-slate-800 text-slate-400 border border-slate-700/50"
                    } border`}>
                      {isOnline ? "Online" : "Offline"}
                    </span>
                  </div>
                );
              })}
            </div>
            <button
              onClick={() => setIsMembersModalOpen(false)}
              className="w-full mt-6 bg-blue-600 hover:bg-blue-500 text-white font-bold py-3 rounded-xl transition-colors shadow-lg shadow-blue-600/20"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default GroupChatPage;