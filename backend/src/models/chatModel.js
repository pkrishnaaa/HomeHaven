const mongoose = require("mongoose");
 
const chatSchema = new mongoose.Schema(
  {
    members: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
      },
    ],
    property: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Property",
    },
    lastMessage: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Message",
    },
  },
  { timestamps: true }
);
 
module.exports = mongoose.model("Chat", chatSchema);