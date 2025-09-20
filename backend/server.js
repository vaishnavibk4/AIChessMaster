const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const { Chess } = require('chess.js');
const ai = require('./ai');

const app = express();

// Allow only your Vite frontend to talk to backend
app.use(cors({
  origin: "http://localhost:5173",
  methods: ["GET", "POST"]
}));
app.use(express.json());

const server = http.createServer(app);

// Configure socket.io with same CORS
const io = new Server(server, {
  cors: {
    origin: "http://localhost:5173",
    methods: ["GET", "POST"]
  }
});

// Simple socket logging
io.on('connection', (socket) => {
  console.log('✅ socket connected:', socket.id);
  socket.on('disconnect', () => {
    console.log('❌ socket disconnected:', socket.id);
  });
});

// POST /api/ai-move
// body: { fen: string, depth: number, socketId: string }
app.post('/api/ai-move', async (req, res) => {
  try {
    const { fen, depth = 3, socketId } = req.body;
    if (!fen) return res.status(400).json({ error: 'Missing FEN' });

    const chess = new Chess(fen);

    // Function to stream AI steps
    const emitStep = (payload) => {
      if (socketId && io.sockets.sockets.get(socketId)) {
        io.to(socketId).emit('ai-step', payload);
      } else {
        io.emit('ai-step', payload);
      }
    };

    // Run AI (blocking for now)
    const result = await ai.findBestMove(chess, { depth, emitStep });

    // Send final result
    if (socketId && io.sockets.sockets.get(socketId)) {
      io.to(socketId).emit('ai-done', result);
    } else {
      io.emit('ai-done', result);
    }

    return res.json(result);
  } catch (err) {
    console.error("AI error:", err);
    res.status(500).json({ error: 'Server error', details: err.message });
  }
});

const PORT = process.env.PORT || 4000;
server.listen(PORT, () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`);
});
