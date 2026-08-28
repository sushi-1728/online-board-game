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
    case "/":
      filePath = path.join(__dirname, "public", "index.html"); break;
    case "/lobby.js":
      filePath = path.join(__dirname, "public", "lobby.js"); break;
    case "/lobby.css":
      filePath = path.join(__dirname, "public", "lobby.css"); break;
    case "/game/":
      filePath = path.join(__dirname, "public", "game", "index.html"); break;
    case "/game/game.js":
      filePath = path.join(__dirname, "public", "game", "game.js"); break;
    case "/game/game.css":
      filePath = path.join(__dirname, "public", "game", "game.css"); break;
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
      console.log("不正なJSON");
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
  console.log(
    "addPlayer:",
    player,
    "players:",
    room.players.size
  );
  if (player === null) return false;

  socket.room = room;
  socket.player = player;

  return true;
}


// ========================================
// メッセージの受信
// ========================================

function handleMessage(socket, message) {

  if (message.type === "create_room") {
    const room = createRoom();

    socket.send(JSON.stringify(
      {
        type: "room_created",
        roomId: room.id,
      }
    ));

    broadcastState(room);
    
    return;
  }

  if (message.type === "join_room") {
    const room = rooms.get(message.roomId);

    console.log(
      "join_room:", message.roomId,
      "players:", room.players.size
    );

    if (!room) {
      socket.send(JSON.stringify(
        {
          type: "error",
          message: `部屋${message.roomId}は存在しません`,
        }
      ));

      return;
    }

    if (!joinRoom(room, socket)) {
      socket.send(
        JSON.stringify({
          type: "error",
          message: `部屋${message.roomId}は満員です`,
        })
      );

      return;
    }

    socket.send(JSON.stringify(
      {
        type: "room_joined",
        roomId: room.id,
        player: socket.player,
      }
    ));

    broadcastState(room);

    return;
  }

  if (message.type === "place") {
    const room = socket.room;

    if (!room) return;

    const success = room.game.place(
      socket.player,
      message.x,
      message.y,
    );

    if (success) broadcastState(room);

    return;
  }
}


// ========================================
// メッセージの送信
// ========================================

// 状態の送信
function sendState(socket, message) {
  socket.send(
    JSON.stringify(message)
  );
}

// 状態を全員へ送信
function broadcastState(room) {
  const message = {
    type: "state",
    ...room.game.getState(),
  }

  for (const socket of room.players.keys())
    if (socket.readyState === WebSocket.OPEN)
      sendState(socket, message);
}


// ========================================
// サーバー起動
// ========================================

const PORT = process.env.PORT || 3000;

server.listen(PORT, "0.0.0.0", () => {
  console.log(`Server started on port ${PORT}`);
});
