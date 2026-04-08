import { useState, useEffect, useRef } from "react";
import { Send, Search, ArrowLeft, MoreVertical } from "lucide-react";
import { socket } from "../socket";
import { useAuth } from "../context/AuthContext";
import axios from "axios";
import { useLocation } from "react-router-dom";

const MessagesPage = () => {
  const [chats, setChats] = useState([]);
  const [selectedChat, setSelectedChat] = useState(null);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const location = useLocation();
  const bottomRef = useRef();
  const { user } = useAuth();

  const myId = user?._id || user?.id;
  const isAdmin = user?.role === "admin";

  // 🔹 Fetch chats
  const fetchChats = async () => {
    try {
      const res = await axios.get("/chats");
      setChats(res.data.chats);
    } catch (error) {
      console.log(error);
    }
  };

  // 🔹 Select chat and load messages
  const handleSelectChat = async (chat) => {
    setSelectedChat(chat);
    try {
      const res = await axios.get(`/messages/${chat._id}`);
      setMessages(res.data.messages);
    } catch (error) {
      console.log(error);
    }
  };

  // 🔹 Send message via socket
  const sendMessage = () => {
    if (!input.trim() || !selectedChat || !myId) return;

    const receiver = selectedChat.members.find(
      (m) => (m._id || m) !== myId
    )?._id;

    if (!receiver) return;

    socket.emit("sendMessage", {
      sender: myId,
      receiver,
      message: input,
      property: selectedChat.property,
    });

    setInput("");
  };

  // 🔹 Connect socket and register user
  useEffect(() => {
    if (!myId) return;

    socket.connect();
    socket.emit("register", myId);

    return () => {
      socket.disconnect();
    };
  }, [myId]);

  // 🔹 Fetch chats on load
  useEffect(() => {
    fetchChats();
  }, []);

  // 🔹 Receive messages via socket
  useEffect(() => {
    const handleReceive = (msg) => {
      console.log("📨 receiveMessage:", msg); // debug

      // Add to messages if this chat is open
      if (
        msg.chat?.toString() === selectedChat?._id?.toString() ||
        msg.chat === selectedChat?._id
      ) {
        setMessages((prev) => [...prev, msg]);
      }

      // Update last message preview in chat list
      setChats((prev) =>
        prev.map((chat) =>
          chat._id?.toString() === msg.chat?.toString()
            ? { ...chat, lastMessage: msg }
            : chat
        )
      );
    };

    socket.on("receiveMessage", handleReceive);

    return () => {
      socket.off("receiveMessage", handleReceive);
    };
  }, [selectedChat]);

  // 🔹 Auto scroll to bottom
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // 🔹 Auto-open chat from navigation state (e.g. from PropertyDetail)
  const chatId = location.state?.chatId;
  useEffect(() => {
    if (chatId && chats.length > 0) {
      const chat = chats.find((c) => c._id === chatId);
      if (chat) handleSelectChat(chat);
    }
  }, [chatId, chats]);

  // 🔹 Filter chats by search
  const filteredChats = chats.filter((chat) => {
    const otherUser = chat.members?.find((m) => (m._id || m) !== myId);
    return otherUser?.name?.toLowerCase().includes(searchQuery.toLowerCase());
  });

  return (
    <div className="h-[calc(100vh-70px)] flex bg-white rounded-xl overflow-hidden border border-gray-200">
      {/* LEFT PANEL */}
      <div
        className={`w-full md:w-[320px] border-r border-gray-200 flex flex-col ${
          selectedChat ? "hidden md:flex" : "flex"
        }`}
      >
        <div className="p-4 border-b border-gray-100">
          <h2 className="text-lg font-semibold text-gray-900 mb-3">Messages</h2>
          <div className="flex items-center gap-2 bg-gray-50 px-3 py-2 rounded-xl border border-gray-100">
            <Search size={16} className="text-gray-400" />
            <input
              type="text"
              placeholder="Search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="bg-transparent outline-none text-sm w-full text-gray-700 placeholder:text-gray-400"
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto">
          {filteredChats.map((chat) => {
            const otherUser = chat.members?.find((m) => (m._id || m) !== myId);
            const lastMessagePreview =
              chat.lastMessage?.message || "Start conversation";
            const previewText =
              lastMessagePreview.length > 35
                ? lastMessagePreview.substring(0, 35) + "..."
                : lastMessagePreview;
            const lastMessageTime = chat.lastMessage?.createdAt
              ? new Date(chat.lastMessage.createdAt).toLocaleTimeString([], {
                  hour: "2-digit",
                  minute: "2-digit",
                })
              : "";

            return (
              <div
                key={chat._id}
                onClick={() => handleSelectChat(chat)}
                className={`flex items-center gap-3 px-4 py-3 cursor-pointer transition-all ${
                  selectedChat?._id === chat._id
                    ? "bg-blue-50 border-l-4 border-l-blue-600"
                    : "hover:bg-gray-50 border-l-4 border-l-transparent"
                }`}
              >
                <div className="w-11 h-11 rounded-full bg-gradient-to-br from-blue-500 to-blue-600 flex items-center justify-center text-white font-semibold text-sm shadow-sm">
                  {otherUser?.name?.[0]?.toUpperCase() || "U"}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex justify-between items-baseline">
                    <span className="text-sm font-semibold text-gray-900 truncate">
                      {otherUser?.name || "User"}
                    </span>
                    {lastMessageTime && (
                      <span className="text-[10px] text-gray-400 ml-2 whitespace-nowrap">
                        {lastMessageTime}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5 mt-0.5">
                    {isAdmin && (
                      <span
                        className={`text-[9px] font-medium px-1.5 py-0.5 rounded-full ${
                          otherUser?.role === "host"
                            ? "bg-purple-100 text-purple-700"
                            : "bg-green-100 text-green-700"
                        }`}
                      >
                        {otherUser?.role || "guest"}
                      </span>
                    )}
                    <p className="text-xs text-gray-500 truncate flex-1">
                      {previewText}
                    </p>
                  </div>
                </div>
              </div>
            );
          })}

          {filteredChats.length === 0 && (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <div className="w-12 h-12 rounded-full bg-gray-100 flex items-center justify-center mb-3">
                <Search size={20} className="text-gray-400" />
              </div>
              <p className="text-sm text-gray-500">No conversations found</p>
            </div>
          )}
        </div>
      </div>

      {/* RIGHT PANEL */}
      <div
        className={`flex-1 flex flex-col ${
          !selectedChat ? "hidden md:flex" : "flex"
        }`}
      >
        {!selectedChat ? (
          <div className="flex flex-1 flex-col items-center justify-center text-gray-400 bg-gray-50">
            <div className="w-16 h-16 rounded-full bg-gray-100 flex items-center justify-center mb-4">
              <svg className="w-8 h-8 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
                  d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"
                />
              </svg>
            </div>
            <div className="text-base font-medium text-gray-600">Select a conversation</div>
            <p className="text-sm mt-1 text-gray-400">Your messages will appear here</p>
          </div>
        ) : (
          <>
            {/* Chat Header */}
            <div className="flex items-center justify-between px-5 py-3 border-b border-gray-200 bg-white">
              <div className="flex items-center gap-3">
                <button
                  onClick={() => setSelectedChat(null)}
                  className="md:hidden p-1 hover:bg-gray-100 rounded-lg transition"
                >
                  <ArrowLeft size={20} className="text-gray-600" />
                </button>
                <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-500 to-blue-600 flex items-center justify-center text-white font-semibold shadow-sm">
                  {selectedChat.members?.find((m) => (m._id || m) !== myId)?.name?.[0]?.toUpperCase()}
                </div>
                <div>
                  <p className="text-sm font-semibold text-gray-900">
                    {selectedChat.members?.find((m) => (m._id || m) !== myId)?.name}
                  </p>
                  {isAdmin && (
                    <p className="text-xs text-gray-500 mt-0.5">
                      {selectedChat.members?.find((m) => (m._id || m) !== myId)?.role === "host" ? "Host" : "Guest"}
                    </p>
                  )}
                </div>
              </div>
              <button className="p-1.5 hover:bg-gray-100 rounded-lg transition">
                <MoreVertical size={18} className="text-gray-500" />
              </button>
            </div>

            {/* Messages Area */}
            <div className="flex-1 overflow-y-auto px-5 py-5 space-y-3 bg-gray-50">
              {messages.map((msg, idx) => {
                const senderId = msg.sender?._id || msg.sender;
                const isOwn = senderId?.toString() === myId?.toString();

                return (
                  <div key={msg._id || idx} className={`flex ${isOwn ? "justify-end" : "justify-start"}`}>
                    <div className={`max-w-xs lg:max-w-md`}>
                      <div
                        className={`px-4 py-2.5 rounded-2xl text-sm shadow-sm ${
                          isOwn
                            ? "bg-blue-600 text-white rounded-br-md"
                            : "bg-white border border-gray-200 text-gray-800 rounded-bl-md"
                        }`}
                      >
                        {msg.message}
                        <div className={`text-[10px] mt-1.5 ${isOwn ? "text-blue-100" : "text-gray-400"}`}>
                          {msg.createdAt
                            ? new Date(msg.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
                            : ""}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
              <div ref={bottomRef}></div>
            </div>

            {/* Input Area */}
            <div className="p-4 border-t border-gray-200 bg-white">
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  placeholder="Type a message..."
                  className="flex-1 border border-gray-200 rounded-xl px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && sendMessage()}
                />
                <button
                  onClick={sendMessage}
                  className="bg-blue-600 text-white p-2.5 rounded-xl hover:bg-blue-700 transition-all shadow-sm disabled:opacity-50 disabled:cursor-not-allowed"
                  disabled={!input.trim()}
                >
                  <Send size={18} />
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default MessagesPage;
