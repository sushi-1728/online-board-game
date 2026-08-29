const protocol = location.protocol === "https:" ? "wss:" : "ws:";
const socket = new WebSocket(`${protocol}//${location.host}`);

// ========================================
// 接続
// ========================================

socket.addEventListener("open", () => {
  console.log("サーバーに接続しました");
  handleMessage({type: "connected"});
});

// ========================================
// WebSocket
// ========================================

socket.addEventListener("message", (event) => {
  let message;
  try {
    message = JSON.parse(event.data);
  } catch {
    console.error("不正なJSONを受信しました");
    return;
  }
  if (typeof message !== "object" || message === null) return;

  handleMessage(message);
});

// ========================================
// メッセージの受信
// ========================================

// メッセージの受信
function handleMessage(message) {
  const handler = messageHandlers.get(message.type);

  if (handler) {
    handler(message);
  } else {
    sendError(`${message.type}は不明なメッセージのタイプです`);
  }
}

// ========================================
// メッセージの送信
// ========================================

// メッセージの送信
function sendMessage(type, data = {}) {
  if (socket && socket.readyState === WebSocket.OPEN) {
    socket.send(JSON.stringify({ type, ...data }));
  } else {
    console.error("WebSocketが接続されていません");
  }
}

function sendError(message) {
  sendMessage("error", { message });
}
