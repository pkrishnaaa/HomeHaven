import { useState, useEffect, useRef } from "react";
import { Send, Search, ArrowLeft, MessageCircle } from "lucide-react";
import { socket } from "../../socket";
import { useAuth } from "../../context/AuthContext";
import axios from "axios";

const ManageMessages = () => {
  const [chats, setChats] = useState([]);
  const [selectedChat, setSelectedChat] = useState(null);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const bottomRef = useRef();
  const { user } = useAuth();

  // 🔹 Fetch all chats for this host
  const fetchChats = async () => {
    try {
      const res = await axios.get("/chats");
      setChats(res.data.chats);
    } catch (error) {
      console.log(error);
    }
  };

  // 🔹 Select a chat and load its messages
  const handleSelectChat = async (chat) => {
    setSelectedChat(chat);
    try {
      const res = await axios.get(`/messages/${chat._id}`);
      setMessages(res.data.messages);
    } catch (error) {
      console.log(error);
    }
  };

  // 🔹 Send message
  const sendMessage = () => {
    if (!input.trim() || !selectedChat) return;

    const receiver = selectedChat.members.find((m) => m._id !== user._id)?._id;

    socket.emit("sendMessage", {
      sender: user._id,
      receiver,
      message: input,
      property: selectedChat.property,
    });

    setInput("");
  };

  // 🔹 Register socket on mount
  useEffect(() => {
    if (user?._id) {
      socket.connect();
      socket.emit("register", user._id);
    }
    return () => socket.disconnect();
  }, [user]);

  // 🔹 Fetch chats on load
  useEffect(() => {
    fetchChats();
  }, []);

  // 🔹 Receive messages via socket
  useEffect(() => {
    const handleReceive = (msg) => {
      if (msg.chat === selectedChat?._id) {
        setMessages((prev) => [...prev, msg]);
      }
      setChats((prev) =>
        prev.map((chat) =>
          chat._id === msg.chat ? { ...chat, lastMessage: msg } : chat
        )
      );
    };

    socket.on("receiveMessage", handleReceive);
    return () => socket.off("receiveMessage", handleReceive);
  }, [selectedChat]);

  // 🔹 Auto scroll to bottom
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // 🔹 Filter chats by guest name
  const filteredChats = chats.filter((chat) => {
    const guest = chat.members?.find((m) => m._id !== user?._id);
    return guest?.name?.toLowerCase().includes(searchQuery.toLowerCase());
  });

  return (
    <div className="h-[calc(100vh-70px)] flex bg-white rounded-xl overflow-hidden border border-gray-200">

      {/* ── LEFT PANEL: Chat List ── */}
      <div className={`w-full md:w-[300px] border-r border-gray-200 flex flex-col ${selectedChat ? "hidden md:flex" : "flex"}`}>

        {/* Header */}
        <div className="p-4 border-b border-gray-100">
          <h2 className="text-lg font-semibold text-[#2d3a1e] mb-3">Guest Messages</h2>
          <div className="flex items-center gap-2 bg-gray-50 px-3 py-2 rounded-xl border border-gray-100">
            <Search size={15} className="text-gray-400" />
            <input
              type="text"
              placeholder="Search guests..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="bg-transparent outline-none text-sm w-full text-gray-700 placeholder:text-gray-400"
            />
          </div>
        </div>

        {/* Chat List */}
        <div className="flex-1 overflow-y-auto">
          {filteredChats.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-center px-4">
              <div className="w-12 h-12 rounded-full bg-[#eef4e6] flex items-center justify-center mb-3">
                <MessageCircle size={20} className="text-[#6b8c3e]" />
              </div>
              <p className="text-sm text-gray-500">No messages yet</p>
              <p className="text-xs text-gray-400 mt-1">Guests will appear here when they message you</p>
            </div>
          ) : (
            filteredChats.map((chat) => {
              const guest = chat.members?.find((m) => m._id !== user?._id);
              const lastMsg = chat.lastMessage?.message || "Start conversation";
              const preview = lastMsg.length > 35 ? lastMsg.substring(0, 35) + "..." : lastMsg;
              const time = chat.lastMessage?.createdAt
                ? new Date(chat.lastMessage.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
                : "";

              return (
                <div
                  key={chat._id}
                  onClick={() => handleSelectChat(chat)}
                  className={`flex items-center gap-3 px-4 py-3 cursor-pointer transition-all ${
                    selectedChat?._id === chat._id
                      ? "bg-[#eef4e6] border-l-4 border-l-[#6b8c3e]"
                      : "hover:bg-gray-50 border-l-4 border-l-transparent"
                  }`}
                >
                  {/* Avatar */}
                  <div className="w-11 h-11 rounded-full bg-[#6b8c3e] flex items-center justify-center text-white font-semibold text-sm shrink-0">
                    {guest?.name?.[0]?.toUpperCase() || "G"}
                  </div>

                  {/* Info */}
                  <div className="flex-1 min-w-0">
                    <div className="flex justify-between items-baseline">
                      <span className="text-sm font-semibold text-gray-900 truncate">{guest?.name || "Guest"}</span>
                      {time && <span className="text-[10px] text-gray-400 ml-2 whitespace-nowrap">{time}</span>}
                    </div>
                    <p className="text-xs text-gray-500 truncate mt-0.5">{preview}</p>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* ── RIGHT PANEL: Chat Window ── */}
      <div className={`flex-1 flex flex-col ${!selectedChat ? "hidden md:flex" : "flex"}`}>
        {!selectedChat ? (
          <div className="flex flex-1 flex-col items-center justify-center text-gray-400 bg-gray-50">
            <div className="w-16 h-16 rounded-full bg-[#eef4e6] flex items-center justify-center mb-4">
              <MessageCircle size={28} className="text-[#6b8c3e]" />
            </div>
            <p className="text-base font-medium text-gray-600">Select a conversation</p>
            <p className="text-sm mt-1 text-gray-400">Reply to your guests here</p>
          </div>
        ) : (
          <>
            {/* Chat Header */}
            <div className="flex items-center gap-3 px-5 py-3 border-b border-gray-200 bg-white">
              <button onClick={() => setSelectedChat(null)} className="md:hidden p-1 hover:bg-gray-100 rounded-lg">
                <ArrowLeft size={20} className="text-gray-600" />
              </button>
              <div className="w-10 h-10 rounded-full bg-[#6b8c3e] flex items-center justify-center text-white font-semibold shrink-0">
                {selectedChat.members?.find((m) => m._id !== user?._id)?.name?.[0]?.toUpperCase()}
              </div>
              <div>
                <p className="text-sm font-semibold text-gray-900">
                  {selectedChat.members?.find((m) => m._id !== user?._id)?.name}
                </p>
                <p className="text-xs text-gray-400">Guest</p>
              </div>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto px-5 py-5 space-y-3 bg-gray-50">
              {messages.map((msg, idx) => {
                const isOwn = msg.sender?._id === user?._id || msg.sender === user?._id;
                return (
                  <div key={msg._id || idx} className={`flex ${isOwn ? "justify-end" : "justify-start"}`}>
                    <div
                      className={`px-4 py-2.5 rounded-2xl text-sm shadow-sm max-w-xs lg:max-w-md ${
                        isOwn
                          ? "bg-[#6b8c3e] text-white rounded-br-md"
                          : "bg-white border border-gray-200 text-gray-800 rounded-bl-md"
                      }`}
                    >
                      {msg.message}
                      <div className={`text-[10px] mt-1.5 ${isOwn ? "text-green-100" : "text-gray-400"}`}>
                        {new Date(msg.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                      </div>
                    </div>
                  </div>
                );
              })}
              <div ref={bottomRef} />
            </div>

            {/* Input */}
            <div className="p-4 border-t border-gray-200 bg-white">
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  placeholder="Type a message..."
                  className="flex-1 border border-gray-200 rounded-xl px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-[#6b8c3e] focus:border-transparent transition-all"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && sendMessage()}
                />
                <button
                  onClick={sendMessage}
                  disabled={!input.trim()}
                  className="bg-[#6b8c3e] text-white p-2.5 rounded-xl hover:bg-[#5a7a30] transition-all disabled:opacity-50 disabled:cursor-not-allowed"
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

export default ManageMessages;
