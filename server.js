const http = require("http");
const fs = require("fs");
const path = require("path");
const WebSocket = require("ws");
const { type } = require("os");
const Game = require("./game");

// ========================================
// HTTPサーバー
// ========================================

const server = http.createServer((req, res) => {
  console.log("HTTP:", req.method, req.url);

  const url = new URL(
    req.url,
    `http://${req.headers.host}`
  );

  let filePath;

  switch (url.pathname) {
    case "/"                  : filePath = path.join(__dirname, "public", "lobby", "index.html");  break;
    case "/lobby/"            : filePath = path.join(__dirname, "public", "lobby", "index.html");  break;
    case "/lobby/index.html"  : filePath = path.join(__dirname, "public", "lobby", "index.html");  break;
    case "/lobby/script.js"   : filePath = path.join(__dirname, "public", "lobby", "script.js");   break;
    case "/lobby/style.css"   : filePath = path.join(__dirname, "public", "lobby", "style.css");   break;
    case "/game/"             : filePath = path.join(__dirname, "public", "game", "index.html");   break;
    case "/game/index.html"   : filePath = path.join(__dirname, "public", "game", "index.html");   break;
    case "/game/script.js"    : filePath = path.join(__dirname, "public", "game", "script.js");    break;
    case "/game/style.css"    : filePath = path.join(__dirname, "public", "game", "style.css");    break;
    case "/common/network.js" : filePath = path.join(__dirname, "public", "common", "network.js"); break;
    
    default:
      res.writeHead(404);
      res.end("Not Found");
      return;
  }

  fs.readFile(filePath, (error, data) => {
    if (error) {
      console.error(error);

      res.writeHead(500);
      res.end("Internal Server Error");

      return;
    }

    let contentType;

    if (filePath.endsWith(".js")) {
      contentType = "text/javascript";
    } else if (filePath.endsWith(".css")) {
      contentType = "text/css";
    } else {
      contentType = "text/html";
    }

    res.writeHead(200, {
      "Content-Type": contentType
    });

    res.end(data);
  });
});

// ========================================
// WebSocket
// ========================================

const wss = new WebSocket.Server({
  server: server
});

wss.on("connection", (socket) => {
  console.log("WebSocket: クライアントが接続しました");

  socket.on("message", (data) => {
    let message;
    try {
      message = JSON.parse(data);
    } catch {
      console.log("不正なJSONを受信しました");
      return;
    }
    if (typeof message !== "object" || message === null) return;
    
    handleMessage(socket, message);
  });

  socket.on("close", () => {
    console.log("WebSocket: クライアントが切断しました")

    const room = socket.room;

    if (!room) return;

    room.removePlayer(socket);

    if (room.players.size === 0) {
      rooms.delete(room.id);

      console.log(`Room ${room.id} を削除しました`);
    }
  });
});

// ========================================
// ルームに関する処理
// ========================================

const rooms = new Map();

class Room {
  constructor(id) {
    this.id = id;
    this.game = new Game();
    this.players = new Map();
  }

  addPlayer(socket) {
    if (this.players.size >= 2) return null;

    let player;

    if (![...this.players.values()].includes(1)) {
      player = 1;
    } else if (![...this.players.values()].includes(2)) {
      player = 2;
    } else {
      return null;
    }

    this.players.set(socket, player);

    return player;
  }

  removePlayer(socket) {
    this.players.delete(socket);
  }
}

function generateRoomId() {
  const chars = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ";

  let id = "";
  for (let i = 0; i < 4; i++)
    id += chars[Math.floor(Math.random() * chars.length)];
  
  return id;
}

function createRoom() {
  let id;
  do { id = generateRoomId() } while (rooms.has(id));

  const room = new Room(id);
  rooms.set(id, room);
  return room;
}

function joinRoom(room, socket) {
  const player = room.addPlayer(socket);
  
  if (player === null) return false;

  socket.room = room;
  socket.player = player;

  return true;
}

// ========================================
// メッセージの受信
// ========================================

// メッセージの受信
function handleMessage(socket, message) {
  const handler = messageHandlers.get(message.type);

  if (handler) {
    handler(socket, message);
  } else {
    sendError(socket, `${message.type}は不明なメッセージのタイプです`);
  }
}

// メッセージの種類ごとのハンドラ
const messageHandlers = new Map([
  ["error", handleError],
  ["create_room", handleCreateRoom],
  ["join_room", handleJoinRoom],
  ["place", handlePlace],
  ["move", handleMove],
]);

function handleError(socket, message) {
  console.error("Error:", message.message);
  sendError(socket, `サーバーエラー: ${message.message}`);
}

function handleCreateRoom(socket, message) {
  const room = createRoom();

  sendMessage(socket, "room_created", {roomId: room.id});

  broadcastState(room);
}

function handleJoinRoom(socket, message) {
  const room = rooms.get(message.roomId);

  if (!room) {
    sendError(socket, `部屋${message.roomId}は存在しません`);
    return;
  }

  if (!joinRoom(room, socket)) {
    sendError(socket, `部屋${message.roomId}は満員です`);
    return;
  }

  sendMessage(socket, "room_joined", {
    roomId: room.id,
    player: socket.player,
  });

  broadcastState(room);
}

function handlePlace(socket, message) {
  const room = socket.room;
  
  if (!room) return;

  const success = room.game.place(
    socket.player,
    message.x,
    message.y,
  );

  if (success) broadcastState(room);
}

function handleMove(socket, message) {
  const room = socket.room;
  
  if (!room) return;

  const success = room.game.move(
    socket.player,
    message.fromX,
    message.fromY,
    message.toX,
    message.toY,
  );

  if (success) broadcastState(room);
}

// ========================================
// メッセージの送信
// ========================================

// メッセージの送信
function sendMessage(socket, type, data = {}) {
  socket.send(JSON.stringify({type, ...data}));
}

// エラーの送信
function sendError(socket, message) {
  sendMessage(socket, "error", {message});
}

// 状態を全員へ送信
function broadcastState(room) {
  for (const socket of room.players.keys())
    if (socket.readyState === WebSocket.OPEN)
      sendMessage(socket, "state", room.game.getState());
}

// ========================================
// サーバー起動
// ========================================

const PORT = process.env.PORT || 3000;

server.listen(PORT, "0.0.0.0", () => {
  console.log(`Server started on port ${PORT}`);
});
