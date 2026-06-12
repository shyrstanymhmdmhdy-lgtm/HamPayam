const socket = io();

let username = null;

function login() {
  const name = document.getElementById("name").value;
  const bio = document.getElementById("bio").value;
  const avatar = document.getElementById("avatar").value;

  username = name;

  socket.emit("login", { name, bio, avatar });

  document.getElementById("login").style.display = "none";
}

// ارسال پیام
function send() {
  const text = document.getElementById("msg").value;
  if (!text) return;

  socket.emit("sendMessage", text);

  document.getElementById("msg").value = "";
}

// پیام‌ها
socket.on("newMessage", (msg) => {
  const div = document.createElement("div");
  div.className = "msg";
  div.innerHTML = `<b>${msg.user}</b>: ${msg.text}`;
  document.getElementById("messages").appendChild(div);
});

// کاربران آنلاین
socket.on("onlineUsers", (users) => {
  const box = document.getElementById("users");
  box.innerHTML = "";

  users.forEach(u => {
    const div = document.createElement("div");
    div.className = "userCard";

    div.innerHTML = `
      <img src="${u.avatar}" />
      <div>
        <b>${u.name}</b>
        <div class="bio">${u.bio}</div>
      </div>
    `;

    box.appendChild(div);
  });
});
