class Game {
  constructor() {
    this.board = [
        [0, 0, 0],
        [0, 0, 0],
        [0, 0, 0],
    ];
    this.winningCell = [
        [0, 0, 0],
        [0, 0, 0],
        [0, 0, 0],
    ];
    this.turn = 1;
    this.winner = null;
    this.placeCount = { 1: 0, 2: 0 };
  }

  getState() {
    return {
      board: this.board,
      turn: this.turn,
      winner: this.winner,
      winningCell: this.winningCell,
      placeCount: this.placeCount,
    }
  }

  isValidPosition(x, y) {
    return (
         Number.isInteger(x)
      && Number.isInteger(y)
      && x >= 0
      && x < 3
      && y >= 0
      && y < 3
    )
  }

  // 駒の配置
  place(player, x, y) {
    if (this.turn !== player)         return false;
    if (!this.isValidPosition(x, y))  return false;
    if (this.board[y][x] !== 0)       return false;
    if (this.placeCount[player] >= 3) return false;

    // 駒を置く
    this.board[y][x] = player;

    // プレイヤーごとの配置回数を更新
    this.placeCount[player]++;

    // 勝敗判定
    this.checkWinner();

    if (this.winner !== null) {
      this.turn = null;
    } else {
      this.turn = this.turn === 1 ? 2 : 1;
    }

    return true;
  }

  // 駒の移動
  move(player, fromX, fromY, toX, toY) {
    if (this.turn !== player)                return false;
    if (!this.isValidPosition(fromX, fromY)) return false;
    if (!this.isValidPosition(toX, toY))     return false;
    if (this.board[toY][toX] !== 0)          return false;
    if (this.board[fromY][fromX] !== player) return false;

    // 駒を移動
    this.board[toY][toX] = player;
    this.board[fromY][fromX] = 0;

    // 勝敗判定
    this.checkWinner();

    if (this.winner !== null) {
      this.turn = null;
    } else {
      this.turn = this.turn === 1 ? 2 : 1;
    }

    return true;
  }

  // 勝者の判定
  checkWinner() {
    [
      [[0,0],[1,0],[2,0]],
      [[0,1],[1,1],[2,1]],
      [[0,2],[1,2],[2,2]],

      [[0,0],[0,1],[0,2]],
      [[1,0],[1,1],[1,2]],
      [[2,0],[2,1],[2,2]],

      [[0,0],[1,1],[2,2]],
      [[2,0],[1,1],[0,2]],
    ]
    .forEach(line => {
      if ( this.board[line[0][1]][line[0][0]] !== 0
        && this.board[line[0][1]][line[0][0]] === this.board[line[1][1]][line[1][0]]
        && this.board[line[0][1]][line[0][0]] === this.board[line[2][1]][line[2][0]]
      ) {
        this.winningCell[line[0][1]][line[0][0]] = 1;
        this.winningCell[line[1][1]][line[1][0]] = 1;
        this.winningCell[line[2][1]][line[2][0]] = 1;

        this.winner = this.board[line[0][1]][line[0][0]];
      }
    })
  }

  isBoardFull() {
    for (let y = 0; y < 3; y++)
      for (let x = 0; x < 3; x++)
        if (this.board[y][x] === 0)
          return false;

    return true;
  }
}

module.exports = Game;
