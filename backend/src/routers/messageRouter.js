const express = require("express");
const router = express.Router();
const { getMessages, sendMessage } = require("../controllers/chatController");
const { authMiddleware } = require("../middlewares/authMiddleware");
 
router.get("/:chatId", authMiddleware, getMessages);            // GET  /messages/:chatId
router.post("/:chatId", authMiddleware, sendMessage);           // POST /messages/:chatId
 
module.exports = router;
 