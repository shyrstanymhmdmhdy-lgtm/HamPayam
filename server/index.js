const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const mongoose = require("mongoose");

const app = express();
const server = http.createServer(app);
const io = new Server(server);

app.use(express.static("client"));

/* =========================
   PORT (مهم برای آنلاین شدن)
========================= */
const PORT = process.env.PORT || 3000;

/* =========================
   MongoDB (اختیاری ولی آماده)
========================= */
mongoose.connect("mongodb://127.0.0.1:27017/hampayam")
  .then(() => console.log("MongoDB connected"))
  .catch(err => console.log("MongoDB error:", err));

const userSchema = new mongoose.Schema({
  name: String,
  bio: String,
  avatar: String
});

const messageSchema = new mongoose.Schema({
  user: String,
  text: String,
  time: String
});

const User = mongoose.model("User", userSchema);
const Message = mongoose.model("Message", messageSchema);

/* =========================
   USERS ONLINE
========================= */
let onlineUsers = {}; // socket.id -> user object

io.on("connection", (socket) => {

  /* LOGIN */
  socket.on("login", async (data) => {
    const { name, bio, avatar } = data;

    const user = {
      name,
      bio: bio || "سلام 👋",
      avatar: avatar || "https://i.imgur.com/6VBx3io.png"
    };

    onlineUsers[socket.id] = user;

    // ذخیره کاربر
    await User.updateOne(
      { name },
      user,
      { upsert: true }
    );

    io.emit("onlineUsers", Object.values(onlineUsers));

    // ارسال پیام‌های قبلی
    const msgs = await Message.find().sort({ _id: 1 });
    socket.emit("loadMessages", msgs);
  });

  /* SEND MESSAGE */
  socket.on("sendMessage", async (text) => {
    const user = onlineUsers[socket.id];
    if (!user) return;

    const msg = new Message({
      user: user.name,
      text,
      time: new Date().toLocaleTimeString()
    });

    await msg.save();

    io.emit("newMessage", msg);
  });

  /* PRIVATE MESSAGE */
  socket.on("privateMessage", ({ to, text }) => {
    const from = onlineUsers[socket.id];

    for (let id in onlineUsers) {
      if (onlineUsers[id].name === to) {
        io.to(id).emit("privateMessage", {
          from: from.name,
          text,
          time: new Date().toLocaleTimeString()
        });
      }
    }
  });

  /* DISCONNECT */
  socket.on("disconnect", () => {
    delete onlineUsers[socket.id];
    io.emit("onlineUsers", Object.values(onlineUsers));
  });
});

/* =========================
   START SERVER
========================= */
server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
