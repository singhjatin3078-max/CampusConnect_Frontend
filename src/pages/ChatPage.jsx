import Sidebar from "../components/Sidebar";
import { useState, useEffect, useRef } from "react";
import axios from "axios";
import socket from "../socket";
import { useNavigate } from "react-router-dom";

function ChatPage() {
  const navigate = useNavigate();
  const currentUserId = localStorage.getItem("userId");
  const userRole = localStorage.getItem("role") || "student";
  const userName = localStorage.getItem("userName");

  const [teachers, setTeachers] = useState([]);
  const [students, setStudents] = useState([]);
  const [conversations, setConversations] = useState([]);
  const [activeConversation, setActiveConversation] = useState(null);
  const [messages, setMessages] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [text, setText] = useState("");
  const [typingUser, setTypingUser] = useState("");
  const [onlineUsers, setOnlineUsers] = useState([]);

  // File Upload states
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadError, setUploadError] = useState("");
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);

  // Forward message states
  const [isForwardModalOpen, setIsForwardModalOpen] = useState(false);
  const [messageToForward, setMessageToForward] = useState(null);
  const [forwardTargets, setForwardTargets] = useState([]);
  const [forwardSearch, setForwardSearch] = useState("");

  const getChatFontSizeClass = () => {
    const size = localStorage.getItem("chatTextSize") || "medium";
    if (size === "small") return "text-[12px]";
    if (size === "large") return "text-[16px]";
    if (size === "extra-large") return "text-[18px]";
    return "text-[14px] text-sm";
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
      fetchConversations();
    } catch (error) {
      console.error("Failed to forward message:", error);
      alert(error.response?.data?.message || "Failed to forward message");
    }
  };

  const fileInputRef = useRef(null);
  const messagesEndRef = useRef(null);
  const typingTimeoutRef = useRef(null);

  // Format File Size
  const formatBytes = (bytes, decimals = 2) => {
    if (bytes === 0) return "0 Bytes";
    const k = 1024;
    const dm = decimals < 0 ? 0 : decimals;
    const sizes = ["Bytes", "KB", "MB", "GB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + " " + sizes[i];
  };

  // Scroll to bottom helper
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // Initial user list, recent conversations, and socket registration
  useEffect(() => {
    fetchUsers();
    fetchConversations();

    // Register User with socket
    socket.emit("register-user", {
      userId: currentUserId,
      name: userName,
      email: localStorage.getItem("userEmail")
    });

    // Listen for online users list
    socket.on("online-users", (users) => {
      setOnlineUsers(users);
    });

    // Listen for new direct messages in active chat
    socket.on("receive-direct-message", (message) => {
      if (activeConversation && message.conversationId === activeConversation._id) {
        setMessages((prev) => {
          // Prevent duplicates
          if (prev.some((m) => m._id === message._id)) return prev;
          return [...prev, message];
        });
        // Mark message as read on active conversation
        socket.emit("mark-read", {
          conversationId: activeConversation._id,
          readerId: currentUserId
        });
      }
      fetchConversations();
    });

    // Listen for direct message notifications (to update unread count / recent chats list)
    socket.on("new-direct-message-notification", () => {
      fetchConversations();
    });

    // Listen for read receipts
    socket.on("messages-read", (data) => {
      if (activeConversation && data.conversationId === activeConversation._id) {
        setMessages((prev) =>
          prev.map((msg) =>
            msg.sender._id !== data.readerId ? { ...msg, isRead: true } : msg
          )
        );
      }
    });

    // Listen for typing events
    socket.on("direct-user-typing", (typingName) => {
      setTypingUser(typingName);
    });

    socket.on("direct-user-stop-typing", () => {
      setTypingUser("");
    });

    // Listen for message deletion
    socket.on("direct-message-deleted", (updatedMessage) => {
      if (activeConversation && updatedMessage.conversationId === activeConversation._id) {
        setMessages((prev) =>
          prev.map((msg) => (msg._id === updatedMessage._id ? updatedMessage : msg))
        );
      }
      fetchConversations();
    });

    return () => {
      socket.off("online-users");
      socket.off("receive-direct-message");
      socket.off("new-direct-message-notification");
      socket.off("messages-read");
      socket.off("direct-user-typing");
      socket.off("direct-user-stop-typing");
      socket.off("direct-message-deleted");
    };
  }, [activeConversation]);

  // Fetch users with search
  const fetchUsers = async () => {
    try {
      const token = localStorage.getItem("token");
      const res = await axios.get(
        `http://localhost:5000/api/chat/users?search=${encodeURIComponent(searchQuery)}`,
        {
          headers: { Authorization: `Bearer ${token}` }
        }
      );
      setTeachers(res.data.teachers);
      setStudents(res.data.students);
    } catch (error) {
      console.error("Failed to fetch users:", error);
    }
  };

  // Re-fetch users when search query changes
  useEffect(() => {
    const delayDebounceFn = setTimeout(() => {
      fetchUsers();
    }, 300);

    return () => clearTimeout(delayDebounceFn);
  }, [searchQuery]);

  // Fetch recent conversations
  const fetchConversations = async () => {
    try {
      const token = localStorage.getItem("token");
      const res = await axios.get("http://localhost:5000/api/chat/conversations", {
        headers: { Authorization: `Bearer ${token}` }
      });
      setConversations(res.data);
    } catch (error) {
      console.error("Failed to fetch conversations:", error);
    }
  };

  // Start or open a conversation
  const selectUser = async (userId) => {
    try {
      const token = localStorage.getItem("token");
      const res = await axios.post(
        "http://localhost:5000/api/chat/conversations",
        { receiverId: userId },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      openConversation(res.data);
    } catch (error) {
      console.error("Failed to initialize chat:", error);
    }
  };

  // Open conversation window, fetch message history
  const openConversation = async (conv) => {
    setActiveConversation(conv);
    setMessages([]);
    setTypingUser("");

    try {
      const token = localStorage.getItem("token");
      // Join conversation socket room
      socket.emit("join-conversation", conv._id);

      // Fetch message history
      const res = await axios.get(
        `http://localhost:5000/api/chat/conversations/${conv._id}/messages`,
        {
          headers: { Authorization: `Bearer ${token}` }
        }
      );
      setMessages(res.data);

      // Mark messages as read
      socket.emit("mark-read", {
        conversationId: conv._id,
        readerId: currentUserId
      });

      // Update conversations list to reset unread count
      fetchConversations();
    } catch (error) {
      console.error("Failed to load messages:", error);
    }
  };

  // Handle typing input and emit status
  const handleInputChange = (e) => {
    setText(e.target.value);

    if (activeConversation) {
      socket.emit("direct-typing-start", {
        conversationId: activeConversation._id,
        userName: userName
      });

      if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);

      typingTimeoutRef.current = setTimeout(() => {
        socket.emit("direct-typing-stop", {
          conversationId: activeConversation._id
        });
      }, 2000);
    }
  };

  // Send text message
  const handleSendMessage = () => {
    if (!text.trim() || !activeConversation) return;

    socket.emit("send-direct-message", {
      conversationId: activeConversation._id,
      sender: currentUserId,
      receiver: activeConversation.otherParticipant._id,
      text: text
    });

    setText("");
    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    socket.emit("direct-typing-stop", {
      conversationId: activeConversation._id
    });
  };

  // Trigger File Input Click
  const triggerFileUpload = () => {
    if (uploading || !activeConversation) return;
    setUploadError("");
    fileInputRef.current.click();
  };

  // Upload File Message
  const handleFileUpload = async (e) => {
    const file = e.target.files[0];
    if (!file || !activeConversation) return;

    // Validate size (20MB)
    const maxSize = 20 * 1024 * 1024;
    if (file.size > maxSize) {
      setUploadError("File is too large. Maximum size allowed is 20MB.");
      return;
    }

    // Validate format
    const allowedExtensions = ["jpg", "jpeg", "png", "webp", "pdf", "doc", "docx", "ppt", "pptx", "zip"];
    const extension = file.name.split(".").pop().toLowerCase();
    if (!allowedExtensions.includes(extension)) {
      setUploadError(`Unsupported file format. Allowed: ${allowedExtensions.join(", ")}`);
      return;
    }

    const formData = new FormData();
    formData.append("file", file);
    formData.append("conversationId", activeConversation._id);
    formData.append("receiverId", activeConversation.otherParticipant._id);

    setUploading(true);
    setUploadProgress(0);
    setUploadError("");

    try {
      const token = localStorage.getItem("token");
      const res = await axios.post(
        "http://localhost:5000/api/chat/upload",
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

      // Append message locally
      setMessages((prev) => [...prev, res.data]);

      // Reset file input
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }

      fetchConversations();
    } catch (error) {
      console.error("Error uploading file message:", error);
      setUploadError(error.response?.data?.message || "File upload failed. Please try again.");
    } finally {
      setUploading(false);
    }
  };

  // Soft delete message
  const handleDeleteMessage = async (messageId) => {
    if (!window.confirm("Are you sure you want to delete this message?")) return;

    try {
      const token = localStorage.getItem("token");
      await axios.delete(
        `http://localhost:5000/api/chat/conversations/${activeConversation._id}/messages/${messageId}`,
        {
          headers: { Authorization: `Bearer ${token}` }
        }
      );
    } catch (error) {
      console.error("Failed to delete message:", error);
      alert(error.response?.data?.message || "Failed to delete message");
    }
  };

  // Helper to check if a user is online
  const isUserOnline = (userId) => {
    return onlineUsers.some((u) => u.userId === userId);
  };

  return (
    <div className="min-h-screen lg:min-h-0 bg-[#0B1120] flex flex-col lg:flex-row text-slate-100 overflow-hidden h-screen">
      {/* Sidebar */}
      <Sidebar role={userRole} active="Chats" />

      {/* Main Container */}
      <div className="flex-1 flex overflow-hidden">
        {/* Left Side Panel - Users & Recent Conversations */}
        <div className={`w-full md:w-80 lg:w-96 bg-slate-900/60 backdrop-blur-xl border-slate-800/80 border-r flex flex-col h-full shrink-0 ${
          activeConversation ? "hidden md:flex" : "flex"
        }`}>
          <div className="p-5 border-b border-slate-800/80 flex flex-col gap-4">
            {/* Back Button */}
            <div>
              <button
                onClick={() => navigate(-1)}
                className="flex items-center gap-2 px-5 py-2.5 bg-slate-800/80 hover:bg-slate-700 border border-slate-700/50 rounded-xl text-slate-300 hover:text-white text-sm font-bold transition-all duration-300 shadow-md shadow-black/10"
              >
                ← Back
              </button>
            </div>
            <h2 className="text-2xl font-extrabold text-white tracking-wide border-l-4 border-blue-500 pl-3">Direct Messages</h2>
            <div className="relative">
              <input
                type="text"
                placeholder="Search by name or email..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-slate-800/40 border border-slate-700/50 text-white placeholder-slate-500 p-3 pl-10 rounded-xl outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-300 text-sm shadow-inner"
              />
              <svg className="w-4 h-4 text-slate-500 absolute left-3.5 top-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"></path>
              </svg>
            </div>
          </div>

          {/* Lists Section */}
          <div className="flex-1 overflow-y-auto p-4 space-y-6 scrollbar-thin scrollbar-thumb-slate-800">
            {/* Recent Conversations */}
            {conversations.length > 0 && (
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3 px-1">Recent Chats</h3>
                <div className="space-y-1.5">
                  {conversations.map((conv) => {
                    const isSelected = activeConversation?._id === conv._id;
                    const isOnline = isUserOnline(conv.otherParticipant?._id);
                    return (
                      <div
                        key={conv._id}
                        onClick={() => openConversation(conv)}
                        className={`p-3 rounded-2xl flex items-center justify-between gap-3 cursor-pointer transition-all duration-350 ${
                          isSelected
                            ? "bg-blue-600/20 border border-blue-500/40 text-blue-200"
                            : "bg-slate-900/40 hover:bg-slate-800/40 border border-slate-800/50 hover:border-slate-700/40"
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          {/* Profile Pic Placeholder */}
                          <div className="relative shrink-0">
                            {conv.otherParticipant?.profilePic ? (
                              <img
                                src={conv.otherParticipant.profilePic}
                                alt={conv.otherParticipant.name}
                                className="w-10 h-10 rounded-full object-cover border border-slate-700/50"
                              />
                            ) : (
                              <div className="w-10 h-10 rounded-full bg-slate-800 flex items-center justify-center font-bold text-slate-300 border border-slate-700/40 uppercase">
                                {conv.otherParticipant?.name?.charAt(0)}
                              </div>
                            )}
                            {isOnline && (
                              <div className="absolute right-0 bottom-0 w-3 h-3 bg-emerald-500 rounded-full border-2 border-[#0B1120]"></div>
                            )}
                          </div>

                          <div className="min-w-0">
                            <h4 className="font-bold text-sm text-slate-200 truncate">{conv.otherParticipant?.name}</h4>
                            <p className="text-xs text-slate-400 truncate mt-0.5">{conv.lastMessage}</p>
                          </div>
                        </div>

                        <div className="text-right shrink-0 flex flex-col items-end gap-1.5">
                          <span className="text-[10px] text-slate-500">
                            {new Date(conv.lastMessageTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </span>
                          {conv.unreadCount > 0 && (
                            <span className="w-5 h-5 bg-blue-600 text-white rounded-full flex items-center justify-center text-[10px] font-bold shadow-md shadow-blue-600/30">
                              {conv.unreadCount}
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Teachers section */}
            {teachers.length > 0 && (
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3 px-1">Teachers</h3>
                <div className="space-y-1.5">
                  {teachers.map((teacher) => {
                    const isOnline = isUserOnline(teacher._id);
                    return (
                      <div
                        key={teacher._id}
                        onClick={() => selectUser(teacher._id)}
                        className="p-3 bg-slate-900/40 hover:bg-slate-800/40 border border-slate-800/50 hover:border-slate-700/40 rounded-2xl flex items-center gap-3 cursor-pointer transition-all duration-300"
                      >
                        <div className="relative shrink-0">
                          {teacher.profilePic ? (
                            <img
                              src={teacher.profilePic}
                              alt={teacher.name}
                              className="w-9 h-9 rounded-full object-cover border border-slate-700/50"
                            />
                          ) : (
                            <div className="w-9 h-9 rounded-full bg-slate-800 flex items-center justify-center font-bold text-slate-350 border border-slate-700/40 uppercase">
                              {teacher.name.charAt(0)}
                            </div>
                          )}
                          {isOnline && (
                            <div className="absolute right-0 bottom-0 w-2.5 h-2.5 bg-emerald-500 rounded-full border-2 border-[#0B1120]"></div>
                          )}
                        </div>
                        <div className="min-w-0">
                          <h4 className="font-bold text-sm text-slate-200 truncate">{teacher.name}</h4>
                          <p className="text-[11px] text-slate-400 truncate mt-0.5">{teacher.email}</p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Students section */}
            {students.length > 0 && (
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3 px-1">Students</h3>
                <div className="space-y-1.5">
                  {students.map((student) => {
                    const isOnline = isUserOnline(student._id);
                    return (
                      <div
                        key={student._id}
                        onClick={() => selectUser(student._id)}
                        className="p-3 bg-slate-900/40 hover:bg-slate-800/40 border border-slate-800/50 hover:border-slate-700/40 rounded-2xl flex items-center gap-3 cursor-pointer transition-all duration-300"
                      >
                        <div className="relative shrink-0">
                          {student.profilePic ? (
                            <img
                              src={student.profilePic}
                              alt={student.name}
                              className="w-9 h-9 rounded-full object-cover border border-slate-700/50"
                            />
                          ) : (
                            <div className="w-9 h-9 rounded-full bg-slate-800 flex items-center justify-center font-bold text-slate-350 border border-slate-700/40 uppercase">
                              {student.name.charAt(0)}
                            </div>
                          )}
                          {isOnline && (
                            <div className="absolute right-0 bottom-0 w-2.5 h-2.5 bg-emerald-500 rounded-full border-2 border-[#0B1120]"></div>
                          )}
                        </div>
                        <div className="min-w-0">
                          <h4 className="font-bold text-sm text-slate-200 truncate">{student.name}</h4>
                          <p className="text-[11px] text-slate-400 truncate mt-0.5">{student.email}</p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {teachers.length === 0 && students.length === 0 && (
              <p className="text-slate-500 text-center text-sm py-8">No users found</p>
            )}
          </div>
        </div>

        {/* Right Side Panel - Chat Area */}
        <div className={`flex-1 flex flex-col h-full bg-[#0B1120] ${
          !activeConversation ? "hidden md:flex" : "flex"
        }`}>
          {activeConversation ? (
            <>
              {/* Header */}
              <div className="bg-slate-900/60 backdrop-blur-xl border-slate-800/80 border-b px-6 py-4 flex items-center justify-between shadow-xl shadow-black/20 z-10 shrink-0">
                <div className="flex items-center gap-3.5">
                  {/* Mobile Back Button to list */}
                  <button
                    onClick={() => setActiveConversation(null)}
                    className="md:hidden p-2 bg-slate-800/80 hover:bg-slate-700 border border-slate-700/50 rounded-xl text-slate-350 hover:text-white transition-colors cursor-pointer mr-1"
                    title="Back to list"
                  >
                    ←
                  </button>
                  <div className="relative">
                    {activeConversation.otherParticipant?.profilePic ? (
                      <img
                        src={activeConversation.otherParticipant.profilePic}
                        alt={activeConversation.otherParticipant.name}
                        className="w-10 h-10 rounded-full object-cover border border-slate-700/50"
                      />
                    ) : (
                      <div className="w-10 h-10 rounded-full bg-slate-800 flex items-center justify-center font-bold text-slate-300 border border-slate-700/40 uppercase">
                        {activeConversation.otherParticipant?.name?.charAt(0)}
                      </div>
                    )}
                    {isUserOnline(activeConversation.otherParticipant?._id) && (
                      <div className="absolute right-0 bottom-0 w-3 h-3 bg-emerald-500 rounded-full border-2 border-[#0B1120]"></div>
                    )}
                  </div>
                  <div>
                    <h3 className="font-extrabold text-white text-base leading-none">
                      {activeConversation.otherParticipant?.name}
                    </h3>
                    <p className="text-xs mt-1.5 flex items-center gap-1.5">
                      <span className={`w-1.5 h-1.5 rounded-full ${
                        isUserOnline(activeConversation.otherParticipant?._id) ? "bg-emerald-500 animate-pulse" : "bg-slate-500"
                      }`}></span>
                      <span className="text-slate-450 font-medium text-slate-400">
                        {isUserOnline(activeConversation.otherParticipant?._id) ? "Online" : "Offline"}
                      </span>
                    </p>
                  </div>
                </div>
              </div>

              {/* Messages Area */}
              <div className="flex-1 p-6 overflow-y-auto space-y-4 scrollbar-thin scrollbar-thumb-slate-800 bg-slate-950/20">
                {messages.map((msg) => {
                  const isOwn = msg.sender._id === currentUserId;
                  const isDeleted = msg.isDeleted;
                  const otherParticipantOnline = isUserOnline(activeConversation.otherParticipant?._id);

                  return (
                    <div
                      key={msg._id}
                      className={`flex group gap-2.5 max-w-[75%] ${
                        isOwn ? "ml-auto flex-row-reverse" : "mr-auto"
                      }`}
                    >
                      {/* Message Bubble */}
                      <div
                        className={`p-4 rounded-2xl relative shadow-md ${
                          isOwn
                            ? "bg-blue-600 text-white rounded-tr-none"
                            : "bg-slate-800 text-slate-200 rounded-tl-none border border-slate-700/40"
                        }`}
                      >
                        {/* Text */}
                        {isDeleted ? (
                          <span className="italic text-xs text-slate-400/80 select-none flex items-center gap-1.5">
                            <svg className="w-3.5 h-3.5 text-slate-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path>
                            </svg>
                            This message was deleted
                          </span>
                        ) : msg.messageType === "file" ? (
                          <div className="space-y-3">
                            {/* Images Inline Preview */}
                            {["jpg", "jpeg", "png", "webp"].includes(
                              msg.fileName.split(".").pop().toLowerCase()
                            ) ? (
                              <div className="rounded-xl overflow-hidden max-w-sm border border-slate-700/30">
                                <img
                                  src={msg.fileUrl}
                                  alt={msg.fileName}
                                  className="w-full max-h-60 object-cover cursor-zoom-in"
                                  onClick={() => window.open(msg.fileUrl, "_blank")}
                                />
                              </div>
                            ) : (
                              /* File Card for Document (PDFs, PPT, Word, ZIP) */
                              <div className="bg-slate-900/80 border border-slate-700/60 rounded-xl p-3.5 flex items-center gap-3.5 max-w-sm">
                                <div className="p-2.5 bg-red-500/10 rounded-xl text-red-400 shrink-0">
                                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z"></path>
                                  </svg>
                                </div>
                                <div className="min-w-0">
                                  <h5 className="font-bold text-xs text-slate-100 truncate">{msg.fileName}</h5>
                                  <p className="text-[10px] text-slate-450 mt-1 font-semibold text-slate-400">
                                    {formatBytes(msg.fileSize)}
                                  </p>
                                </div>
                              </div>
                            )}

                            {/* Actions bar for files */}
                            <div className="flex gap-4 text-xs font-bold pt-1">
                              <a
                                href={msg.fileUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className={`hover:underline ${isOwn ? "text-blue-200" : "text-blue-400"}`}
                              >
                                Open
                              </a>
                              <a
                                href={msg.fileUrl}
                                download={msg.fileName}
                                className={`hover:underline ${isOwn ? "text-slate-200" : "text-slate-450 text-slate-400"}`}
                              >
                                Download
                              </a>
                            </div>
                          </div>
                        ) : (
                          <p className={`${getChatFontSizeClass()} leading-relaxed whitespace-pre-wrap`}>{msg.text}</p>
                        )}

                        {/* Message Metadata Footer */}
                        <div className={`flex items-center gap-1.5 text-[9px] mt-2 select-none justify-end ${
                          isOwn ? "text-blue-200/70" : "text-slate-500"
                        }`}>
                          <span>
                            {new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </span>

                          {/* Message receipts checkmarks */}
                          {isOwn && !isDeleted && (
                            <span>
                              {msg.isRead ? (
                                /* Read checkmark (Blue double check) */
                                <svg className="w-3.5 h-3.5 text-blue-200" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M5 13l4 4L19 7M5 13l4 4L19 7"></path>
                                </svg>
                              ) : otherParticipantOnline ? (
                                /* Delivered checkmark (Slate double check) */
                                <svg className="w-3.5 h-3.5 text-blue-300/60" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M5 13l4 4L19 7M5 13l4 4L19 7"></path>
                                </svg>
                              ) : (
                                /* Sent checkmark (Slate single check) */
                                <svg className="w-3.5 h-3.5 text-blue-300/40" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M5 13l4 4L19 7"></path>
                                </svg>
                              )}
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Message Actions on Hover */}
                      {!isDeleted && (
                        <div className="flex flex-col gap-1 self-center opacity-0 group-hover:opacity-100 transition-all duration-200 shrink-0">
                          {isOwn && (
                            <button
                              onClick={() => handleDeleteMessage(msg._id)}
                              className="p-2 rounded-lg bg-slate-800/40 hover:bg-rose-500/20 text-slate-500 hover:text-rose-400 transition-all border border-slate-800/50"
                              title="Delete message"
                            >
                              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path>
                              </svg>
                            </button>
                          )}
                          <button
                            onClick={() => openForwardModal(msg)}
                            className="p-2 rounded-lg bg-slate-800/40 hover:bg-blue-500/20 text-slate-500 hover:text-blue-400 transition-all border border-slate-800/50"
                            title="Forward message"
                          >
                            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 5l7 7-7 7M5 5l7 7-7 7"></path>
                            </svg>
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}

                {/* Receiver is typing indication */}
                {typingUser && (
                  <div className="flex gap-2 mr-auto max-w-[70%]">
                    <div className="bg-slate-800 text-slate-400 p-3 rounded-2xl rounded-tl-none border border-slate-700/30 text-xs italic flex items-center gap-2">
                      <span className="flex gap-1">
                        <span className="w-1.5 h-1.5 bg-slate-450 bg-slate-400 rounded-full animate-bounce delay-0"></span>
                        <span className="w-1.5 h-1.5 bg-slate-450 bg-slate-400 rounded-full animate-bounce delay-150"></span>
                        <span className="w-1.5 h-1.5 bg-slate-450 bg-slate-400 rounded-full animate-bounce delay-300"></span>
                      </span>
                      {activeConversation.otherParticipant?.name} is typing...
                    </div>
                  </div>
                )}

                <div ref={messagesEndRef} />
              </div>

              {/* Upload Status / Error Bar */}
              {(uploading || uploadError) && (
                <div className="bg-slate-900/80 backdrop-blur-md px-6 py-2.5 border-t border-slate-800 flex flex-col gap-2 shrink-0">
                  {uploading && (
                    <div className="flex items-center justify-between text-xs text-blue-400 font-semibold">
                      <span className="flex items-center gap-2">
                        <svg className="animate-spin h-4 w-4 text-blue-500" fill="none" viewBox="0 0 24 24">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                        </svg>
                        Uploading file attachment...
                      </span>
                      <span>{uploadProgress}%</span>
                    </div>
                  )}
                  {uploading && (
                    <div className="w-full bg-slate-800 rounded-full h-1.5">
                      <div
                        className="bg-blue-500 h-1.5 rounded-full transition-all duration-300 shadow-md shadow-blue-500/50"
                        style={{ width: `${uploadProgress}%` }}
                      ></div>
                    </div>
                  )}
                  {uploadError && (
                    <div className="flex justify-between items-center text-xs text-red-400 bg-red-500/5 border border-red-500/10 px-3 py-1.5 rounded-xl">
                      <span>{uploadError}</span>
                      <button
                        onClick={() => setUploadError("")}
                        className="text-slate-450 hover:text-slate-350 font-bold ml-2 text-slate-400"
                      >
                        ✕
                      </button>
                    </div>
                  )}
                </div>
              )}

              {/* Chat Input Area */}
              <div className="bg-slate-900/60 backdrop-blur-xl border-slate-800/85 p-4 flex gap-3 border-t items-center shrink-0">
                {/* Hidden File Input */}
                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={handleFileUpload}
                  className="hidden"
                />

                {/* File Attachment Button */}
                <button
                  onClick={triggerFileUpload}
                  disabled={uploading}
                  className={`p-3.5 bg-slate-800/80 hover:bg-slate-700 border border-slate-700/50 hover:border-slate-600 rounded-xl transition-all duration-300 text-slate-300 ${
                    uploading ? "opacity-50 cursor-not-allowed" : ""
                  }`}
                  title="Attach file (Max 20MB)"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15.172 7l-6.586 6.586a2 2 0 102.828 2.828l6.414-6.586a4 4 0 00-5.656-5.656l-6.415 6.585a6 6 0 108.486 8.486L20.5 13"></path>
                  </svg>
                </button>

                {/* Emoji Picker Button */}
                <div className="relative">
                  <button
                    onClick={() => setShowEmojiPicker(!showEmojiPicker)}
                    className="p-3.5 bg-slate-800/80 hover:bg-slate-700 border border-slate-700/50 hover:border-slate-600 rounded-xl transition-all duration-300 text-slate-300"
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

                {/* Message input */}
                <input
                  type="text"
                  value={text}
                  onChange={handleInputChange}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") handleSendMessage();
                  }}
                  placeholder="Type message..."
                  className="flex-1 border border-slate-700/50 bg-slate-800/50 text-white placeholder-slate-500 p-3 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-300 shadow-inner"
                />

                {/* Send Button */}
                <button
                  onClick={handleSendMessage}
                  className="bg-blue-600 hover:bg-blue-700 shadow-lg shadow-blue-600/30 hover:shadow-blue-500/50 transition-all duration-300 text-white px-6 py-3.5 rounded-xl font-bold"
                >
                  Send
                </button>
              </div>
            </>
          ) : (
            /* Selected Conversation Placeholder */
            <div className="flex-1 flex flex-col items-center justify-center text-center p-8 bg-slate-950/5">
              <div className="p-4 bg-blue-600/10 rounded-full border border-blue-500/20 text-blue-400 mb-4 shadow-xl">
                <svg className="w-10 h-10" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"></path>
                </svg>
              </div>
              <h3 className="text-xl font-extrabold text-white mb-2 tracking-wide">CampusConnect Messaging</h3>
              <p className="text-slate-450 max-w-sm text-sm text-slate-400">
                Select a contact or open a recent conversation to start instant direct messaging with students and teachers.
              </p>
            </div>
          )}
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
    </div>
  );
}

export default ChatPage;
