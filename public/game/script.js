
// パラメータの取得
const params = new URLSearchParams(location.search);
const roomId = params.get("room");

// 要素の取得
const statusDisplay = document.getElementById("status");
const roomDisplay = document.getElementById("room");
const turnDisplay = document.getElementById("turn");
const board = document.getElementById("board");

let myPlayer = null;

// ========================================
// Room ID確認
// ========================================

if (!roomId) {
  statusDisplay.textContent = "部屋IDが指定されていません";
  throw new Error("Room ID is missing");
}

// ========================================
// メッセージの受信
// ========================================

const messageHandlers = new Map([
  ["connected", handleConnected],
  ["error", handleError],
  ["room_joined", handleRoomJoined],
  ["state", handleState],
]);

function handleConnected(message) {
  statusDisplay.textContent = "サーバーに接続しました";
  sendMessage(socket, "join_room", {roomId});
}

function handleError(message) {
  statusDisplay.textContent = message.message;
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

  for (let y = 0; y < 3; y++) {
    for (let x = 0; x < 3; x++) {
      const cell = document.createElement("button");

      cell.classList.add("cell");

      const value = state.board[y][x];
      if (value === 1) {
        cell.textContent = "○";
      } else if (value === 2) {
        cell.textContent = "×";
      }

      if (state.winningCell[y][x]) cell.classList.add("winning");

      cell.addEventListener("click", () => {
        socket.send(JSON.stringify(
          {
            type: "place",
            x: x,
            y: y
          }
        ));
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
