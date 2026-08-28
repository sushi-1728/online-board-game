const protocol = location.protocol === "https:" ? "wss:" : "ws:";
const socket = new WebSocket(`${protocol}//${location.host}`);


const statusDisplay =
document.getElementById("status");

// ========================================
// 接続
// ========================================

socket.addEventListener("open", () => {
  console.log("サーバーに接続しました");
  statusDisplay.textContent = "サーバーに接続しました";
});

// ========================================
// メッセージ受信
// ========================================

socket.addEventListener("message", (event) => {
  const message = JSON.parse(event.data);

  // 部屋を作った
  if (message.type === "room_created") {
    location.href = `/game/?room=${message.roomId}`;
    return;
  }

  // 部屋に参加した
  if (message.type === "room_joined") {
    location.href = `/game/?room=${message.roomId}`;
    return;
  }

  // エラー
  if (message.type === "error") {
    statusDisplay.textContent = message.message;
    return;
  }
});

// ========================================
// 部屋を作る
// ========================================

document
  .getElementById("createRoom")
  .addEventListener("click", () => {
    socket.send(JSON.stringify(
      {
        type: "create_room"
      }
    ));
});

// ========================================
// 部屋に参加
// ========================================

document
.getElementById("joinRoom")
.addEventListener("click", () => {
	const roomId =
		document
			.getElementById("roomId")
			.value
			.trim()
      .toUpperCase();

	if (roomId.length !== 4) {
		statusDisplay.textContent ="4文字の部屋IDを入力してください";
		return;
	}

  location.href = `/game/?room=${encodeURIComponent(roomId)}`;
});
