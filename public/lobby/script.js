
// 要素の取得
const statusDisplay = document.getElementById("status");
const createRoomButton = document.getElementById("createRoom");
const joinRoomButton = document.getElementById("joinRoom");
const roomIdInput = document.getElementById("roomId");

// ========================================
// メッセージの受信
// ========================================

// メッセージの種類ごとのハンドラ
const messageHandlers = new Map([
  ["connected", handleConnected],
  ["error", handleError],
  ["room_created", handleRoomCreated],
  ["room_joined", handleRoomJoined],
]);

function handleConnected() {
  statusDisplay.textContent = "サーバーに接続しました";
}

function handleError(message) {
  statusDisplay.textContent = message.message;
}

function handleRoomCreated(message) {
  location.href = `/game/?room=${message.roomId}`;
}

function handleRoomJoined(message) {
  location.href = `/game/?room=${message.roomId}`;
}

// ========================================
// ボタンのクリックイベント
// ========================================

// 部屋の作成
createRoomButton.addEventListener("click", () => {
  location.href = "/game/?action=create";
});

// 部屋への参加
joinRoomButton.addEventListener("click", () => {
  const roomId = roomIdInput.value.trim().toUpperCase();
  if (roomId.length !== 4) {
    statusDisplay.textContent = "4文字の部屋IDを入力してください";
    return;
  }
  location.href = `/game/?room=${encodeURIComponent(roomId)}`;
});
