// Very simple evaluation: piece values + positional mobility bonus
const pieceValues = {
  p: 100,
  n: 320,
  b: 330,
  r: 500,
  q: 900,
  k: 20000
};

function evaluateBoard(chess) {
  const board = chess.board();
  let score = 0;
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const sq = board[r][c];
      if (sq) {
        const val = pieceValues[sq.type] || 0;
        score += (sq.color === 'w') ? val : -val;
      }
    }
  }

  // mobility difference (white - black)
  const wMoves = (() => {
    const clone = chess.fen();
    const temp = new (require('chess.js').Chess)(clone);
    if (temp.turn() === 'w') return temp.moves().length;
    temp.load(clone); temp.turn = ()=>'w'; return temp.moves().length;
  })();

  const bMoves = (() => {
    const clone = chess.fen();
    const temp = new (require('chess.js').Chess)(clone);
    if (temp.turn() === 'b') return temp.moves().length;
    temp.load(clone); temp.turn = ()=>'b'; return temp.moves().length;
  })();

  score += (wMoves - bMoves) * 10;

  return score;
}

module.exports = { evaluateBoard };
