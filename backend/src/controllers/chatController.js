const Chat = require("../models/chatModel");
const Message = require("../models/messageModel");

// ─── GET all chats for logged-in user ────────────────────────────────────────
const getChats = async (req, res) => {
  try {
    const chats = await Chat.find({ members: req.user._id })
      .populate("members", "name email role profilePic")
      .populate({
        path: "lastMessage",
        populate: { path: "sender", select: "name" },
      })
      .sort({ updatedAt: -1 });

    res.status(200).json({ success: true, chats });
  } catch (error) {
    console.log("ERROR:", error.message);
    res.status(500).json({ message: error.message });
  }
};

// ─── GET or CREATE a chat (prevents duplicates) ───────────────────────────────
const getOrCreateChat = async (req, res) => {
  try {
    const { receiverId, propertyId } = req.body;
    const senderId = req.user._id;

    // Find existing chat between these two users for this property
    let chat = await Chat.findOne({
      members: { $all: [senderId, receiverId], $size: 2 },
      ...(propertyId ? { property: propertyId } : {}),
    })
      .populate("members", "name email role profilePic")
      .populate("lastMessage");

    // Create only if it doesn't exist
    if (!chat) {
      const newChat = await Chat.create({
        members: [senderId, receiverId],
        ...(propertyId ? { property: propertyId } : {}),
      });

      chat = await Chat.findById(newChat._id)
        .populate("members", "name email role profilePic")
        .populate("lastMessage");
    }

    res.status(200).json({ success: true, chat });
  } catch (error) {
    console.log("ERROR:", error.message);
    res.status(500).json({ message: error.message });
  }
};

// ─── GET messages for a chat ──────────────────────────────────────────────────
const getMessages = async (req, res) => {
  try {
    const { chatId } = req.params;

    const messages = await Message.find({ chat: chatId })
      .populate("sender", "name profilePic role")
      .sort({ createdAt: 1 });

    res.status(200).json({ success: true, messages });
  } catch (error) {
    console.log("ERROR:", error.message);
    res.status(500).json({ message: error.message });
  }
};

// ─── SEND a message ───────────────────────────────────────────────────────────
const sendMessage = async (req, res) => {
  try {
    const { chatId } = req.params;
    const { message } = req.body;
    const senderId = req.user._id;

    const newMessage = await Message.create({
      chat: chatId,
      sender: senderId,
      message,
    });

    await Chat.findByIdAndUpdate(chatId, { lastMessage: newMessage._id });

    const populated = await Message.findById(newMessage._id).populate(
      "sender",
      "name profilePic role"
    );

    res.status(201).json({ success: true, message: populated });
  } catch (error) {
    console.log("ERROR:", error.message);
    res.status(500).json({ message: error.message });
  }
};

module.exports = { getChats, getOrCreateChat, getMessages, sendMessage };
