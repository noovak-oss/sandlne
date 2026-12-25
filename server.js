const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const path = require("path");
const app = express();
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: "*" } });
app.use(express.static(__dirname));
const rooms = new Map();\nconst waiting = [];
function code(){let s;do{s=Math.random().toString(36).slice(2,6).toUpperCase()}while(rooms.has(s));return s}
function publish(room){const r=rooms.get(room);if(!r)return;io.to(room).emit("players",[...r.players.values()])}
io.on("connection",socket=>{
 socket.on("createRoom",()=>{
  const c=code();rooms.set(c,{players:new Map(),public:false});join(socket,c);
 });
 socket.on("quickPlay",()=>{
  // Публичный подбор: игрок попадает в существующую открытую комнату или создаёт новую.
  let target=null;
  for(const [c,r] of rooms){if(r.public&&r.players.size>0&&r.players.size<8){target=c;break}}
  if(!target){target=code();rooms.set(target,{players:new Map(),public:true})}
  join(socket,target);
 });
 socket.on("joinRoom",raw=>{const c=String(raw||"").trim().toUpperCase();if(!rooms.has(c)){socket.emit("roomError","Комната не найдена");return}join(socket,c)});
 function join(sock,c){
  const r=rooms.get(c);if(!r||r.players.size>=8){sock.emit("roomError","Комната заполнена");return}
  if(sock.data.room){const old=rooms.get(sock.data.room);if(old){old.players.delete(sock.id);publish(sock.data.room);if(!old.players.size)rooms.delete(sock.data.room)}sock.leave(sock.data.room)}
  sock.data.room=c;sock.join(c);r.players.set(sock.id,{id:sock.id,x:0,y:0,z:0,yaw:0,hp:100,dead:false});
  sock.emit("roomJoined",{code:c,id:sock.id});publish(c);
 }
 socket.on("playerState",state=>{
  const c=socket.data.room,r=rooms.get(c);if(!r||!state)return;
  const p=r.players.get(socket.id);if(!p)return;
  for(const k of ["x","y","z","yaw","hp","dead"])if(typeof state[k]==="number"||typeof state[k]==="boolean")p[k]=state[k];
  publish(c);
 });
 socket.on("disconnect",()=>{const c=socket.data.room,r=rooms.get(c);if(!r)return;r.players.delete(socket.id);publish(c);if(!r.players.size)rooms.delete(c)});
});
const PORT=process.env.PORT||3000;
server.listen(PORT,"0.0.0.0",()=>console.log(`SANDLINE ONLINE: http://localhost:${PORT}`));
