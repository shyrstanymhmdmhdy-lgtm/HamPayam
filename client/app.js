const socket = io();

const myName = localStorage.getItem("name");
socket.emit("login", myName);

let selected = null;

socket.on("users",(users)=>{
  const div=document.getElementById("users");
  div.innerHTML="";

  users.forEach(u=>{
    if(u===myName) return;

    const el=document.createElement("div");
    el.innerText=u;

    el.onclick=()=>{
      selected=u;
      document.getElementById("chatHeader").innerText="چت با "+u;
    };

    div.appendChild(el);
  });
});

function sendMessage(){
  const msg=document.getElementById("msgInput").value;
  if(!msg || !selected) return;

  socket.emit("private_message",{
    from:myName,
    to:selected,
    message:msg
  });

  document.getElementById("msgInput").value="";
}

socket.on("private_message",(msg)=>{
  const div=document.getElementById("messages");
  const el=document.createElement("div");
  el.innerText=msg.from+": "+msg.message;
  div.appendChild(el);
});

socket.on("chat_history",(msgs)=>{
  const div=document.getElementById("messages");
  div.innerHTML="";

  msgs.forEach(m=>{
    const el=document.createElement("div");
    el.innerText=m.from+": "+m.message;
    div.appendChild(el);
  });
});
