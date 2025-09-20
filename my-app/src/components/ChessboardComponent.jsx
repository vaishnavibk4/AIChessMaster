import React, { useState, useRef } from 'react';
import { Chessboard } from 'react-chessboard';
import { Chess } from 'chess.js';
import axios from 'axios';

const API_URL = 'http://localhost:4000/api/ai-move';

export default function ChessboardComponent({ socket, onNewGame, highlightSquares }) {
  const [game, setGame] = useState(new Chess());
  const [selectedSquare, setSelectedSquare] = useState(null);
  const [moveHistory, setMoveHistory] = useState([]);
  const [thinking, setThinking] = useState(false);
  const depthRef = useRef(3);

  const safeGameMutate = (modify) => {
    setGame((g) => {
      const update = new Chess(g.fen());
      modify(update);
      return update;
    });
  };

  function onDrop(sourceSquare, targetSquare) {
    const move = game.move({
      from: sourceSquare,
      to: targetSquare,
      promotion: 'q'
    });

    if (move === null) return false;

    setMoveHistory((h) => [...h, move.san]);

    // after player's move, request AI move
    requestAIMove(game.fen());
    return true;
  }

  async function requestAIMove(fen) {
    if (!socket) {
      alert('Socket not connected');
      return;
    }
    setThinking(true);

    // reset any previous ai-done indicator
    try {
      const resp = await axios.post(API_URL, {
        fen,
        depth: depthRef.current,
        socketId: socket.id
      });
      // server will also emit ai-done; we can handle that via socket listener
      // But to handle the case socket misses event, process resp
      console.log('AI request response:', resp.data);
    } catch (err) {
      console.error('ai move error', err);
    } finally {
      setThinking(false);
    }
  }

  // Listen for ai-done event and apply move
  React.useEffect(() => {
    if (!socket) return;
    const onAIDone = (payload) => {
      if (!payload || !payload.bestMove) return;
      // payload.bestMove is SAN string like "Nf3"
      safeGameMutate((g) => {
        try {
          g.move(payload.bestMove, { sloppy: true });
        } catch (e) {
          // fallback: if SAN didn't work, try from/to
          if (payload.bestMoveFrom && payload.bestMoveTo) {
            g.move({ from: payload.bestMoveFrom, to: payload.bestMoveTo, promotion: 'q' });
          }
        }
      });
      setMoveHistory((h) => [...h, payload.bestMove]);
    };

    socket.on('ai-done', onAIDone);
    return () => {
      socket.off('ai-done', onAIDone);
    };
  }, [socket]);

  function handleReset() {
    setGame(new Chess());
    setMoveHistory([]);
    onNewGame && onNewGame();
  }

  return (
    <div>
      <div style={{ marginBottom: 8 }}>
        <button onClick={() => depthRef.current = Math.max(1, depthRef.current - 1)}>Depth -</button>
        <span style={{ margin: '0 8px' }}>Depth: {depthRef.current}</span>
        <button onClick={() => depthRef.current = Math.min(5, depthRef.current + 1)}>Depth +</button>
        <button style={{ marginLeft: 10 }} onClick={handleReset}>New Game</button>
      </div>
      <Chessboard
        position={game.fen()}
        onPieceDrop={onDrop}
        boardWidth={480}
        customSquareStyles={highlightSquares}
      />
      <div style={{ marginTop: 8 }}>
        <strong>{thinking ? 'AI thinking...' : ''}</strong>
      </div>
    </div>
  );
}
