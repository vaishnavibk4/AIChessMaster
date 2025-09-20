import React from 'react';

export default function AIThinkingPanel({ steps = [], done }) {
  return (
    <div className="ai-panel">
      <h3>AI Thinking Trace</h3>
      <div className="ai-list" style={{ maxHeight: 360, overflow: 'auto' }}>
        {steps.length === 0 && <div>No steps yet — make a move to see AI think.</div>}
        {steps.map((s, i) => (
          <div key={i} className="ai-step">
            <div>
              <strong>{s.type}</strong> — {s.move || (s.move && s.move.san) || ''}
            </div>
            <div style={{ fontSize: 12, color: '#444' }}>
              {s.score !== undefined ? `score: ${(s.score/100).toFixed(2)}` : ''}
              {s.depthRemaining !== undefined ? ` depthRem: ${s.depthRemaining}` : ''}
            </div>
          </div>
        ))}
      </div>

      <div style={{ marginTop: 8 }}>
        <h4>Final</h4>
        {done ? (
          <div>
            <div>Best move: <strong>{done.bestMove}</strong></div>
            <div>Score: {(done.bestScore/100).toFixed(2)}</div>
          </div>
        ) : <div>AI not finished</div>}
      </div>
    </div>
  );
}
