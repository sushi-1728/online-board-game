
// パラメータの取得
const params = new URLSearchParams(location.search);
const roomId = params.get("room");

// 要素の取得
const statusDisplay = document.getElementById("status");
const roomDisplay = document.getElementById("room");
const turnDisplay = document.getElementById("turn");
const board = document.getElementById("board");
const backButton = document.getElementById("back");

// プレイヤー番号
let myPlayer = null;

// ========================================
// メッセージの受信
// ========================================

const messageHandlers = new Map([
  ["connected", handleConnected],
  ["error", handleError],
  ["room_created", handleRoomCreated],
  ["room_joined", handleRoomJoined],
  ["state", handleState],
]);

function handleConnected() {
  statusDisplay.textContent = "サーバーに接続しました";

  const action = params.get("action");
  const roomId = params.get("room");

  if (action === "create") {
    sendMessage("create_room");
    statusDisplay.textContent = "部屋を作成中...";
  } else if (roomId) {
    sendMessage("join_room", { roomId });
  } else {
    statusDisplay.textContent = "部屋IDが指定されていません";
    throw new Error("Room ID is missing");
  }
}

function handleError(message) {
  console.error("Error:", message.message);
  statusDisplay.textContent = message.message;
}

function handleRoomCreated(message) {
  location.href = `/game/?room=${message.roomId}`;
}

function handleRoomJoined(message) {
  console.log(`部屋${message.roomId}に参加しました`);
  
  myPlayer = message.player;
  statusDisplay.textContent = "";
  roomDisplay.textContent = message.roomId;

  document.querySelectorAll(".game").forEach((element) => {
    element.style.display = "block";
  })
}

function handleState(message) {
  updateBoard(message);
}

// ========================================
// 盤面更新
// ========================================

function updateBoard(state) {
  board.innerHTML = "";

  const isMyTurn = state.turn === myPlayer;

  for (let y = 0; y < 3; y++) {
    for (let x = 0; x < 3; x++) {
      const cell = document.createElement("button");
      cell.classList.add("cell");

      const value = state.board[y][x];
      if (value === 1) cell.textContent = "○";
      if (value === 2) cell.textContent = "×";
      if (value !== 0 || !isMyTurn || state.turn === null) cell.disabled = true;

      if (state.winningCell[y][x]) cell.classList.add("winning");

      cell.addEventListener("click", () => {
        sendMessage("place", { x, y });
      });

      board.appendChild(cell);
    }
  }

  // ゲーム状態表示
  if (state.turn === null) {
    // ゲーム終了
    if (state.winner === null) {
      turnDisplay.textContent = "引き分け！";
    } else if (state.winner === myPlayer) {
      turnDisplay.textContent = "あなたの勝利！";
    } else {
      turnDisplay.textContent = "相手の勝利！";
    }
  } else {
    if (state.turn === myPlayer) {
      turnDisplay.textContent = "あなたのターン";
    } else {
      turnDisplay.textContent = "相手のターン";
    }
  }
}

backButton.addEventListener("click", () => {
  location.href = "/lobby/";
});
