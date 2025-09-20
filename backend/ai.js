const { Chess } = require('chess.js');
const { evaluateBoard } = require('./evaluation');

/**
 * Minimax + alpha-beta pruning with simple evaluation.
 * Emits "ai-step" events via emitStep({type:'eval', move, depth, score, fen})
 *
 * API:
 *  findBestMove(chessInstance, { depth, emitStep })
 * returns { bestMove, bestScore, thought: [ ... ] }
 */

function cloneChess(chess) {
  const c = new Chess();
  c.load(chess.fen());
  return c;
}

async function findBestMove(chess, opts = {}) {
  const { depth = 3, emitStep = () => {} } = opts;
  const maximizing = chess.turn() === 'w';

  // store thought trace to return as well
  const thought = [];

  function emit(moveObj) {
    // send to socket and also store locally
    emitStep(moveObj);
    thought.push(moveObj);
  }

  function minimax(nodeChess, depthLeft, alpha, beta, isMaximizing) {
    if (depthLeft === 0 || nodeChess.isGameOver()) {
      const val = evaluate(nodeChess);
      return val;
    }

    const moves = nodeChess.moves({ verbose: true });
    // optional move ordering: try captures first
    moves.sort((a, b) => (b.captured ? 1 : 0) - (a.captured ? 1 : 0));

    let bestVal = isMaximizing ? -Infinity : Infinity;
    let bestMove = null;

    for (let mv of moves) {
      nodeChess.move(mv.san);
      const score = minimax(nodeChess, depthLeft - 1, alpha, beta, !isMaximizing);
      nodeChess.undo();

      // At top depth level (depthLeft == originalDepth), emit evaluation for each candidate
      if (depthLeft === depth) {
        const tmp = cloneChess(nodeChess);
        tmp.move(mv.san);

        emit({
          type: 'candidate',
          move: mv.san,
          from: mv.from,
          to: mv.to,
          score,
          depthRemaining: depthLeft - 1,
          fenAfter: tmp.fen()
        });
      }

      if (isMaximizing) {
        if (score > bestVal) {
          bestVal = score;
          bestMove = mv;
        }
        alpha = Math.max(alpha, bestVal);
      } else {
        if (score < bestVal) {
          bestVal = score;
          bestMove = mv;
        }
        beta = Math.min(beta, bestVal);
      }

      if (beta <= alpha) break;
    }

    // If no moves (should have been caught by isGameOver) return evaluation
    if (bestMove === null) {
      return evaluate(nodeChess);
    }

    return bestVal;
  }

  function evaluate(chessInstance) {
    // evaluate board by evaluateBoard function: positive = white better
    return evaluateBoard(chessInstance);
  }

  // top-level: find best move by trying candidate moves and using minimax for each
  const legalMoves = chess.moves({ verbose: true });
  if (legalMoves.length === 0) {
    return { bestMove: null, bestScore: evaluate(chess), thought };
  }

  let bestMove = null;
  let bestScore = maximizing ? -Infinity : Infinity;

  for (let mv of legalMoves) {
    chess.move(mv.san);
    const score = minimax(chess, depth - 1, -Infinity, Infinity, !maximizing);
    chess.undo();

    // Emit a top-level summary step for this candidate
    emit({
      type: 'candidate-summary',
      move: mv.san,
      from: mv.from,
      to: mv.to,
      score,
      depth
    });

    if (maximizing) {
      if (score > bestScore) {
        bestScore = score;
        bestMove = mv;
      }
    } else {
      if (score < bestScore) {
        bestScore = score;
        bestMove = mv;
      }
    }
  }

  return {
    bestMove: bestMove ? bestMove.san : null,
    bestMoveFrom: bestMove ? bestMove.from : null,
    bestMoveTo: bestMove ? bestMove.to : null,
    bestScore,
    thought
  };
}

module.exports = { findBestMove };
