const protocol = location.protocol === "https:" ? "wss:" : "ws:";
const socket = new WebSocket(`${protocol}//${location.host}`);


const params = new URLSearchParams(location.search);
const roomId = params.get("room");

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
// 接続
// ========================================

socket.addEventListener("open", () => {
  // ゲーム画面に来たらこの部屋への参加を要求する
  socket.send(JSON.stringify(
    {
      type: "join_room",
      roomId: roomId
    }
  ));
});

// ========================================
// メッセージ受信
// ========================================

socket.addEventListener("message", (event) => {
  const message = JSON.parse(event.data);

  // 部屋に参加できた
  if (message.type === "room_joined") {
    console.log(`部屋${message.roomId}に参加しました`);
    
    myPlayer = message.player;
    statusDisplay.textContent = "";
    roomDisplay.textContent = message.roomId;

    document.querySelectorAll(".game").forEach((element) => {
      element.style.display = "block";
    })
    return;
  }

  // ゲーム状態
  if (message.type === "state") {
    updateBoard(message);
    return;
  }

  // エラー
  if (message.type === "error") {
    statusDisplay.textContent = message.message;
    return;
  }
});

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
