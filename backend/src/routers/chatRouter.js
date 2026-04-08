const express = require("express");
const router = express.Router();
const {
  getChats,
  getOrCreateChat,
  getMessages,
  sendMessage,
} = require("../controllers/chatController");
const { authMiddleware } = require("../middlewares/authMiddleware");
 
// All chat routes require login
router.get("/", authMiddleware, getChats);                          // GET  /chats
router.post("/", authMiddleware, getOrCreateChat);                  // POST /chats
router.get("/:chatId", authMiddleware, getMessages);               // GET  /chats/:chatId (alias)
router.post("/:chatId/messages", authMiddleware, sendMessage);     // POST /chats/:chatId/messages
 
module.exports = router;