import { useEffect, useState } from 'react';
import './love-code-effects.css';

const matrixColumns = Array.from({ length: 22 }, (_, index) => ({
  content: ['01001100', 'LOVE', '</YOU>', 'FOREVER', 'true', '♥'][index % 6],
  left: `${(index * 4.8) % 100}%`,
  delay: `${-(index % 8) * 0.7}s`,
  duration: `${4.5 + (index % 5) * 0.8}s`,
}));

export function CodeConfessionEffect() {
  const [runCount, setRunCount] = useState(0);
  const [complete, setComplete] = useState(false);
  const running = runCount > 0;

  useEffect(() => {
    if (runCount === 0) return;
    const timer = window.setTimeout(() => setComplete(true), 2200);
    return () => window.clearTimeout(timer);
  }, [runCount]);

  const run = () => {
    setComplete(false);
    setRunCount((count) => count + 1);
  };

  return (
    <div className="love-scene terminal-love-scene">
      <div className="terminal-window">
        <div className="terminal-toolbar">
          <span className="terminal-dot terminal-dot-red" />
          <span className="terminal-dot terminal-dot-yellow" />
          <span className="terminal-dot terminal-dot-green" />
          <span className="terminal-title">~/heart/love.exe</span>
        </div>
        <div className="terminal-body" aria-live="polite">
          <p><span className="terminal-prompt">you@my-heart</span>:~$ ./love.exe</p>
          {running ? (
            <div className="terminal-output">
              <p style={{ '--line': 0 } as React.CSSProperties}>[✓] Searching 8.1 billion people...</p>
              <p style={{ '--line': 1 } as React.CSSProperties}>[✓] Perfect match found: YOU</p>
              <p style={{ '--line': 2 } as React.CSSProperties}>[✓] Installing butterflies...</p>
              <p style={{ '--line': 3 } as React.CSSProperties}>[✓] Removing distance.dll...</p>
              <p style={{ '--line': 4 } as React.CSSProperties}>[♥] My heart compiled successfully.</p>
            </div>
          ) : (
            <p className="terminal-muted">Press Run to execute the most important program.</p>
          )}
          {complete && (
            <div className="terminal-confession">
              <span>I choose you.</span>
              <strong>Today. Tomorrow. Every deploy.</strong>
            </div>
          )}
        </div>
      </div>
      <button type="button" className="love-action-button" onClick={run} aria-label="Run love.exe">
        {complete ? 'Run again ↻' : running ? 'Compiling feelings…' : '▶ Run love.exe'}
      </button>
    </div>
  );
}

export function MatrixHeartEffect() {
  const [compiled, setCompiled] = useState(false);

  return (
    <div className={`love-scene matrix-love-scene ${compiled ? 'is-compiled' : ''}`}>
      <div className="matrix-rain" aria-hidden="true">
        {matrixColumns.map((column, index) => (
          <span
            key={index}
            style={{
              left: column.left,
              animationDelay: column.delay,
              animationDuration: column.duration,
            }}
          >
            {column.content}
          </span>
        ))}
      </div>
      <div className="matrix-heart" aria-live="polite">
        <div className="matrix-heart-shape">
          <span>{compiled ? '♥' : '{ }'}</span>
        </div>
        <code>while (alive) {'{'} loveYou++; {'}'}</code>
        <strong>{compiled ? 'BUILD SUCCESSFUL: US ♥' : 'Awaiting compilation…'}</strong>
      </div>
      <button type="button" className="matrix-button" onClick={() => setCompiled((value) => !value)}>
        {compiled ? 'Reset build' : 'Compile our future'}
      </button>
    </div>
  );
}

export function LoveCompilerEffect() {
  const [status, setStatus] = useState<'idle' | 'compiling' | 'success'>('idle');

  useEffect(() => {
    if (status !== 'compiling') return;
    const timer = window.setTimeout(() => setStatus('success'), 1800);
    return () => window.clearTimeout(timer);
  }, [status]);

  return (
    <div className="love-scene compiler-love-scene">
      <div className="compiler-editor">
        <div className="compiler-tabs">
          <span className="active">OurFuture.ts</span>
          <span>README.love</span>
        </div>
        <div className="compiler-code">
          <span className="line-number">1</span><code><b>interface</b> Future {'{'}</code>
          <span className="line-number">2</span><code>&nbsp;&nbsp;you: <i>"my favorite person"</i>;</code>
          <span className="line-number">3</span><code>&nbsp;&nbsp;me: <i>"your biggest fan"</i>;</code>
          <span className="line-number">4</span><code>&nbsp;&nbsp;together: <em>true</em>;</code>
          <span className="line-number">5</span><code>{'}'}</code>
          <span className="line-number">6</span><code>&nbsp;</code>
          <span className="line-number">7</span><code><b>const</b> us: Future = forever();</code>
        </div>
        <div className="compiler-console" aria-live="polite">
          {status === 'idle' && '> Ready to compile OurFuture.ts'}
          {status === 'compiling' && (
            <>
              <span>&gt; Resolving dependencies: trust, laughter, patience…</span>
              <span className="compiler-progress"><i /></span>
            </>
          )}
          {status === 'success' && (
            <strong>✓ 0 errors, 0 warnings, ∞ reasons to love you.</strong>
          )}
        </div>
      </div>
      <button
        type="button"
        className="compiler-button"
        disabled={status === 'compiling'}
        onClick={() => setStatus('compiling')}
      >
        {status === 'success' ? 'Compile again' : status === 'compiling' ? 'Building…' : 'Build our future'}
      </button>
    </div>
  );
}

export function GitLoveStoryEffect() {
  const [merged, setMerged] = useState(false);

  return (
    <div className={`love-scene git-love-scene ${merged ? 'is-merged' : ''}`}>
      <div className="git-card">
        <div className="git-header">
          <span>main</span>
          <code>git log --oneline --all</code>
        </div>
        <div className="git-history">
          <div className="git-commit"><i /><code>a11ce01</code><span>feat: met you</span></div>
          <div className="git-commit"><i /><code>b37a002</code><span>fix: days without your smile</span></div>
          <div className="git-commit"><i /><code>c0ffee3</code><span>feat: shared a thousand tiny moments</span></div>
          <div className="git-commit git-branch"><i /><code>f0rever</code><span>proposal: merge our stories?</span></div>
        </div>
        {merged && (
          <div className="merge-result" aria-live="polite">
            <div className="merge-heart">♥</div>
            <strong>Merged into main successfully</strong>
            <code>git commit -m "choose you, every day"</code>
          </div>
        )}
      </div>
      <button type="button" className="git-merge-button" onClick={() => setMerged(true)} disabled={merged}>
        {merged ? '✓ Forever merged' : 'Merge our future'}
      </button>
      {merged && (
        <div className="merge-confetti" aria-hidden="true">
          {Array.from({ length: 18 }, (_, index) => <span key={index}>♥</span>)}
        </div>
      )}
    </div>
  );
}
