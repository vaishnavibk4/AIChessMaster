import React, { useEffect, useState } from 'react';
import ChessboardComponent from './components/ChessboardComponent';
import AIThinkingPanel from './components/AIThinkingPanel';
import MoveHistory from './components/MoveHistory';
import { io } from 'socket.io-client';
import './App.css';

const SOCKET_URL = 'http://localhost:4000'; // backend

function App() {
  const [socket, setSocket] = useState(null);
  const [aiSteps, setAiSteps] = useState([]);
  const [aiDone, setAiDone] = useState(null);
  const [highlightSquares, setHighlightSquares] = useState({});

  useEffect(() => {
    // 👇 Add transports option to ensure WebSocket works with Vite
    const s = io(SOCKET_URL, {
      transports: ["websocket"], // force pure WebSocket
      reconnectionAttempts: 5,   // retry a few times if connection fails
      reconnectionDelay: 1000    // wait 1s between retries
    });
    setSocket(s);

    s.on('connect', () => {
      console.log('✅ socket connected:', s.id);
    });

    s.on('disconnect', () => {
      console.log('❌ socket disconnected');
    });

    s.on('ai-step', (payload) => {
      setAiSteps(prev => [...prev, payload]);

      // quick highlight
      if (payload.from && payload.to) {
        setHighlightSquares({
          [payload.from]: { background: 'rgba(255,255,0,0.4)' },
          [payload.to]: { background: 'rgba(255,0,0,0.3)' }
        });
        setTimeout(() => setHighlightSquares({}), 700);
      }
    });

    s.on('ai-done', (payload) => {
      setAiDone(payload);
    });

    return () => {
      s.disconnect();
    };
  }, []);

  // clear AI panel when new game starts
  const clearAiPanel = () => {
    setAiSteps([]);
    setAiDone(null);
  };

  return (
    <div className="app">
      <h1>AI Chess — Show the AI's Thinking</h1>
      <div className="main">
        <ChessboardComponent
          socket={socket}
          onNewGame={clearAiPanel}
          highlightSquares={highlightSquares}
        />
        <div className="right">
          <AIThinkingPanel steps={aiSteps} done={aiDone} />
          <MoveHistory />
        </div>
      </div>
    </div>
  );
}

export default App;
