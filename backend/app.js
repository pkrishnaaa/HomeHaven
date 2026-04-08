require("dotenv").config(); // ← only once, at the top

const express = require("express");
const http = require("http");
const cors = require("cors");
const cookieParser = require("cookie-parser");
const { Server } = require("socket.io");

const app = express();
const paymentRoutes = require("./src/routers/paymentRoutes");

// ✅ ADD THIS (for saving messages)
const Message = require("./src/models/messageModel");

// ── Middleware ─────────────────────────────────────────────────
app.use(cors({ origin: "http://localhost:5173", credentials: true }));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());
app.use("/uploads", express.static("uploads"));
app.use("/payment", paymentRoutes);

// ── Database ───────────────────────────────────────────────────
const db = require("./src/utils/db.js");
db();

// ── Routes ─────────────────────────────────────────────────────
app.use("/user", require("./src/routers/userRouter.js"));
app.use("/property", require("./src/routers/propertyRouter.js"));
app.use("/booking", require("./src/routers/bookingRouter.js"));
app.use("/wishlist", require("./src/routers/Wishlistrouter.js"));
app.use("/chats", require("./src/routers/chatRouter.js"));
app.use("/messages", require("./src/routers/messageRouter.js"));

// ── Socket.io ──────────────────────────────────────────────────
const server = http.createServer(app);

const io = new Server(server, {
  cors: { origin: true, methods: ["GET", "POST"] },
});

io.on("connection", (socket) => {
  console.log("User connected:", socket.id);

  // join room
  socket.on("join", (userId) => {
    socket.join(userId);
    console.log("User joined room:", userId);
  });

  // send message
  socket.on("sendMessage", async (data) => {
    try {
      const { senderId, receiverId, message, chatId } = data;

      // ✅ Save message in database
      const newMessage = await Message.create({
        sender: senderId,
        chat: chatId,
        content: message,
      });

      const messageData = {
        senderId,
        receiverId,
        message,
        chatId,
        createdAt: newMessage.createdAt,
      };

      // ✅ send to receiver
      io.to(receiverId).emit("receiveMessage", messageData);

      // ✅ send back to sender (so message appears instantly)
      io.to(senderId).emit("receiveMessage", messageData);

    } catch (error) {
      console.error("Socket message error:", error);
    }
  });

  socket.on("disconnect", () => {
    console.log("User disconnected:", socket.id);
  });
});

// ── Start server ───────────────────────────────────────────────
const PORT = process.env.PORT || 5000;

const startServer = (port) => {
  server.listen(port, () => {
    console.log(`Server started at port ${port}`);
  }).on("error", (err) => {
    if (err.code === "EADDRINUSE") {
      console.log(`Port ${port} busy, trying ${port + 1}...`);
      startServer(port + 1);
    } else {
      console.error(err);
    }
  });
};

startServer(PORT);