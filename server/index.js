const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const fs = require("fs");
const path = require("path");

const app = express();
const server = http.createServer(app);
const io = new Server(server);

const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(express.static(path.join(__dirname, "../client")));

app.get("/", (req, res) => {
  res.redirect("/login.html");
});

const USERS_FILE = "users.json";
const MSG_FILE = "messages.json";

function load(file) {
  if (fs.existsSync(file)) return JSON.parse(fs.readFileSync(file));
  return {};
}

function loadMsgs() {
  if (fs.existsSync(MSG_FILE)) return JSON.parse(fs.readFileSync(MSG_FILE));
  return [];
}

let users = load(USERS_FILE);
let messages = loadMsgs();

function saveUsers() {
  fs.writeFileSync(USERS_FILE, JSON.stringify(users, null, 2));
}

function saveMsgs() {
  fs.writeFileSync(MSG_FILE, JSON.stringify(messages, null, 2));
}

/* ===== REGISTER ===== */
app.post("/register", (req, res) => {
  const { name, email, password, bio, avatar } = req.body;

  if (!email || !password || !name) {
    return res.json({ ok: false, msg: "همه فیلدها لازم است" });
  }

  if (users[email]) {
    return res.json({ ok: false, msg: "ایمیل قبلاً ثبت شده" });
  }

  users[email] = { name, password, bio, avatar };
  saveUsers();

  res.json({ ok: true });
});

/* ===== LOGIN ===== */
app.post("/login", (req, res) => {
  const { email, password } = req.body;

  if (!users[email] || users[email].password !== password) {
    return res.json({ ok: false, msg: "ایمیل یا رمز اشتباه است" });
  }

  res.json({ ok: true, name: users[email].name });
});

/* ===== FORGOT PASSWORD ===== */
app.post("/forgot", (req, res) => {
  const { email } = req.body;

  if (!users[email]) {
    return res.json({ ok: false, msg: "کاربر پیدا نشد" });
  }

  res.json({
    ok: true,
    msg: "رمز شما: " + users[email].password
  });
});

/* ===== SOCKET CHAT ===== */
let online = {};

io.on("connection", (socket) => {

  // ورود کاربر
  socket.on("login", (name) => {
    online[socket.id] = name;

    io.emit("users", Object.values(online));

    const history = messages.filter(
      m => m.from === name || m.to === name
    );

    socket.emit("chat_history", history);
  });

  // ارسال پیام خصوصی
  socket.on("send", (data) => {

    const msg = {
      from: data.from,
      to: data.to,
      text: data.text,
      time: Date.now()
    };

    messages.push(msg);
    saveMsgs();

    // فقط برای فرستنده و گیرنده
    for (let id in online) {
      if (
        online[id] === data.to ||
        online[id] === data.from
      ) {
        io.to(id).emit("message", msg);
      }
    }
  });

  // قطع اتصال
  socket.on("disconnect", () => {
    delete online[socket.id];
    io.emit("users", Object.values(online));
  });
});

server.listen(PORT, () => {
  console.log("Server running on " + PORT);
});
