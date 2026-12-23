import React, { useEffect, useState } from 'react';
import { createClient } from '@supabase/supabase-js';

// Replace with your actual project credentials
const SUPABASE_URL = 'https://czbmsjrrvcthdhvkhdti.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_f2Qiozd3JUG8E7nOwwWz7g_wj6_Kgrr';
const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

// Custom SVG Icons
const BoltIcon = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
    <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
  </svg>
);

const TrendUpIcon = () => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="23 6 13.5 15.5 8.5 10.5 1 18" />
    <polyline points="17 6 23 6 23 12" />
  </svg>
);

const TrendDownIcon = () => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="23 18 13.5 8.5 8.5 13.5 1 6" />
    <polyline points="17 18 23 18 23 12" />
  </svg>
);

const ClockIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="12" cy="12" r="10" />
    <polyline points="12 6 12 12 16 14" />
  </svg>
);

const PatternIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M9 5v4" />
    <rect width="4" height="6" x="7" y="9" rx="1" />
    <path d="M9 15v4" />
    <path d="M17 3v2" />
    <rect width="4" height="8" x="15" y="5" rx="1" />
    <path d="M17 13v8" />
  </svg>
);

const RadarIcon = () => (
  <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <path d="M12 2a10 10 0 1 0 10 10" />
    <path d="M12 6a6 6 0 1 0 6 6" />
    <circle cx="12" cy="12" r="2" />
    <line x1="12" y1="12" x2="20" y2="4" />
  </svg>
);

function App() {
  const [signals, setSignals] = useState([]);
  const [latestSignal, setLatestSignal] = useState(null);
  const [loading, setLoading] = useState(true);

  // Existing function: Fetches top 5 signals >= 99.9%
  const fetchSignals = async () => {
    try {
      const { data, error } = await supabase
        .from('signals')
        .select('*')
        .gte('probability', 99.9) // Only 99.9% and above
        .order('created_at', { ascending: false })
        .limit(5);

      if (error) throw error;
      setSignals(data);
    } catch (err) {
      console.error('Error fetching signals:', err.message);
    } finally {
      setLoading(false);
    }
  };

  // Updated function: Gets the absolute newest signal from the DB (3s surgical auto-refresh)
  const fetchLatestSignal = async () => {
    try {
      const { data, error } = await supabase
        .from('signals')
        .select('*')
        .order('created_at', { ascending: false }) // Newest first
        .limit(1); // Only get the top 1

      if (error) throw error;

      if (data && data.length > 0) {
        setLatestSignal(data[0]); // Update UI with the latest signal
      } else {
        setLatestSignal(null); // No signals found in DB
      }
    } catch (error) {
      console.error('Error fetching signal:', error.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    // Fetch immediately when the page loads
    fetchSignals();
    fetchLatestSignal();

    // Real-time subscription to new signals
    const channel = supabase
      .channel('realtime-signals')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'signals' }, (payload) => {
        fetchLatestSignal();
        if (payload.new.probability >= 99.9) {
          fetchSignals(); // Refresh list when a high-prob signal hits
        }
      })
      .subscribe();

    const interval = setInterval(fetchSignals, 10000); // Poll high-prob list every 10s as backup

    // Surgical 3-second polling interval (3000ms) so :58s signals appear instantly
    const latestInterval = setInterval(() => {
      console.log('Auto-refreshing surgical signal...');
      fetchLatestSignal();
    }, 3000);

    return () => {
      supabase.removeChannel(channel);
      clearInterval(interval);
      clearInterval(latestInterval);
    };
  }, []);

  // Visual helper for direction styling (BUY/UP = RED, DOWN/SELL = GREEN)
  const getDirectionType = (direction = '') => {
    const dir = direction.toUpperCase();
    if (dir.includes('BUY') || dir.includes('UP')) return 'buy';
    if (dir.includes('SELL') || dir.includes('DOWN')) return 'sell';
    return 'neutral';
  };

  const latestDirType = latestSignal ? getDirectionType(latestSignal.direction) : 'neutral';

  return (
    <>
      <style>{`
        :root {
          --bg-base: #07090e;
          --bg-card: rgba(19, 23, 34, 0.85);
          --border-subtle: rgba(255, 255, 255, 0.08);
          --text-main: #f3f4f6;
          --text-muted: #9ca3af;
          --color-buy: #ff3b5c;      /* BUY / UP = RED */
          --color-buy-bg: rgba(255, 59, 92, 0.12);
          --color-sell: #00e676;     /* DOWN / SELL = GREEN */
          --color-sell-bg: rgba(0, 230, 118, 0.12);
          --color-accent: #facc15;
          --color-pattern: #38bdf8;
          --color-pattern-bg: rgba(56, 189, 248, 0.12);
        }

        * {
          box-sizing: border-box;
          margin: 0;
          padding: 0;
        }

        body {
          background-color: var(--bg-base);
          color: var(--text-main);
          font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Inter, sans-serif;
          -webkit-font-smoothing: antialiased;
        }

        .dashboard-wrapper {
          min-height: 100vh;
          width: 100%;
          padding: clamp(16px, 4vw, 40px) clamp(12px, 3vw, 24px);
          background:
            radial-gradient(circle at 15% 10%, rgba(255, 59, 92, 0.07), transparent 35%),
            radial-gradient(circle at 85% 90%, rgba(0, 230, 118, 0.07), transparent 35%),
            var(--bg-base);
          display: flex;
          flex-direction: column;
          align-items: center;
        }

        .dashboard-container {
          width: 100%;
          max-width: 760px;
          margin: 0 auto;
        }

        /* Header */
        .header {
          text-align: center;
          margin-bottom: clamp(20px, 4vw, 32px);
          animation: fadeDown 0.6s ease-out;
        }

        .brand-title {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 10px;
          font-size: clamp(1.5rem, 5vw, 2.3rem);
          font-weight: 800;
          letter-spacing: 1.5px;
          background: linear-gradient(90deg, #ffffff, #cbd5e1);
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
          margin-bottom: 12px;
        }

        .bolt-wrapper {
          display: inline-flex;
          color: var(--color-accent);
          filter: drop-shadow(0 0 8px rgba(250, 204, 21, 0.6));
          animation: pulseGlow 2s infinite ease-in-out;
        }

        .status-bar {
          display: inline-flex;
          flex-wrap: wrap;
          align-items: center;
          justify-content: center;
          gap: 10px;
          padding: 8px 16px;
          background: rgba(255, 255, 255, 0.04);
          border: 1px solid var(--border-subtle);
          border-radius: 999px;
          font-size: clamp(0.75rem, 2.5vw, 0.875rem);
          color: var(--text-muted);
          backdrop-filter: blur(8px);
        }

        .live-dot {
          width: 8px;
          height: 8px;
          background-color: var(--color-sell);
          border-radius: 50%;
          box-shadow: 0 0 10px var(--color-sell);
          animation: blink 1.5s infinite ease-in-out;
        }

        .threshold-badge {
          color: var(--text-main);
          font-weight: 600;
        }

        /* Legend */
        .legend {
          display: flex;
          flex-wrap: wrap;
          justify-content: center;
          gap: 12px;
          margin-top: 14px;
          font-size: 0.78rem;
          font-weight: 600;
          letter-spacing: 0.5px;
        }

        .legend-item {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          padding: 4px 10px;
          border-radius: 6px;
        }

        .legend-buy {
          color: var(--color-buy);
          background: var(--color-buy-bg);
          border: 1px solid rgba(255, 59, 92, 0.25);
        }

        .legend-sell {
          color: var(--color-sell);
          background: var(--color-sell-bg);
          border: 1px solid rgba(0, 230, 118, 0.25);
        }

        /* Section Label */
        .section-label {
          font-size: 0.75rem;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 1.2px;
          color: var(--text-muted);
          margin: 22px 0 10px 4px;
        }

        /* Latest Signal Hero Card */
        .latest-card {
          position: relative;
          background: var(--bg-card);
          border: 1px solid var(--border-subtle);
          border-radius: 16px;
          padding: clamp(16px, 4vw, 24px);
          backdrop-filter: blur(12px);
          overflow: hidden;
          animation: slideUp 0.45s cubic-bezier(0.16, 1, 0.3, 1);
        }

        .latest-card::before {
          content: '';
          position: absolute;
          top: 0;
          left: 0;
          right: 0;
          height: 4px;
        }

        .latest-card.buy {
          border-color: rgba(255, 59, 92, 0.35);
          box-shadow: 0 10px 30px rgba(255, 59, 92, 0.12);
        }
        .latest-card.buy::before {
          background: var(--color-buy);
          box-shadow: 0 0 14px var(--color-buy);
        }

        .latest-card.sell {
          border-color: rgba(0, 230, 118, 0.35);
          box-shadow: 0 10px 30px rgba(0, 230, 118, 0.12);
        }
        .latest-card.sell::before {
          background: var(--color-sell);
          box-shadow: 0 0 14px var(--color-sell);
        }

        .latest-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 14px;
          gap: 10px;
          flex-wrap: wrap;
        }

        .latest-title {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          font-size: 0.9rem;
          font-weight: 700;
          color: var(--color-accent);
        }

        .latest-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(130px, 1fr));
          gap: 12px;
        }

        .latest-stat {
          background: rgba(255, 255, 255, 0.03);
          border: 1px solid var(--border-subtle);
          border-radius: 10px;
          padding: 10px 12px;
        }

        .stat-label {
          display: flex;
          align-items: center;
          gap: 5px;
          font-size: 0.7rem;
          color: var(--text-muted);
          text-transform: uppercase;
          letter-spacing: 0.6px;
          margin-bottom: 5px;
        }

        .stat-value {
          font-size: clamp(0.95rem, 3vw, 1.15rem);
          font-weight: 700;
          color: var(--text-main);
          font-variant-numeric: tabular-nums;
          word-break: break-word;
        }

        .stat-value.pattern-value {
          color: var(--color-pattern);
        }

        .stat-value.entry-value {
          color: var(--color-accent);
        }

        .buy .stat-value.highlight {
          color: var(--color-buy);
        }

        .sell .stat-value.highlight {
          color: var(--color-sell);
        }

        /* Signal List */
        .signals-list {
          display: flex;
          flex-direction: column;
          gap: 14px;
        }

        .signal-card {
          position: relative;
          background: var(--bg-card);
          border: 1px solid var(--border-subtle);
          border-radius: 14px;
          padding: clamp(14px, 3.5vw, 20px);
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 12px;
          backdrop-filter: blur(12px);
          overflow: hidden;
          transition: transform 0.25s ease, box-shadow 0.25s ease, border-color 0.25s ease;
          animation: slideUp 0.45s cubic-bezier(0.16, 1, 0.3, 1) backwards;
        }

        .signal-card:hover {
          transform: translateY(-2px);
        }

        .signal-card::before {
          content: '';
          position: absolute;
          left: 0;
          top: 0;
          bottom: 0;
          width: 5px;
        }

        /* BUY / UP = RED */
        .signal-card.buy::before {
          background: var(--color-buy);
          box-shadow: 0 0 14px var(--color-buy);
        }
        .signal-card.buy:hover {
          border-color: rgba(255, 59, 92, 0.45);
          box-shadow: 0 8px 28px rgba(255, 59, 92, 0.14);
        }

        /* DOWN / SELL = GREEN */
        .signal-card.sell::before {
          background: var(--color-sell);
          box-shadow: 0 0 14px var(--color-sell);
        }
        .signal-card.sell:hover {
          border-color: rgba(0, 230, 118, 0.45);
          box-shadow: 0 8px 28px rgba(0, 230, 118, 0.14);
        }

        .signal-card.neutral::before {
          background: var(--text-muted);
        }

        .card-left {
          display: flex;
          align-items: center;
          gap: clamp(10px, 3vw, 16px);
          min-width: 0;
        }

        .icon-box {
          width: clamp(42px, 10vw, 48px);
          height: clamp(42px, 10vw, 48px);
          border-radius: 12px;
          display: flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
        }

        .buy .icon-box {
          background: var(--color-buy-bg);
          color: var(--color-buy);
          border: 1px solid rgba(255, 59, 92, 0.3);
        }

        .sell .icon-box {
          background: var(--color-sell-bg);
          color: var(--color-sell);
          border: 1px solid rgba(0, 230, 118, 0.3);
        }

        .neutral .icon-box {
          background: rgba(255, 255, 255, 0.06);
          color: var(--text-muted);
        }

        .asset-info {
          display: flex;
          flex-direction: column;
          gap: 6px;
          min-width: 0;
        }

        .asset-name {
          font-size: clamp(1.05rem, 3.8vw, 1.25rem);
          font-weight: 700;
          letter-spacing: 0.3px;
          color: var(--text-main);
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }

        .badges-row {
          display: flex;
          flex-wrap: wrap;
          align-items: center;
          gap: 6px;
        }

        .direction-badge {
          display: inline-flex;
          align-items: center;
          gap: 5px;
          width: fit-content;
          font-size: clamp(0.68rem, 2.2vw, 0.78rem);
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 0.8px;
          padding: 3px 9px;
          border-radius: 6px;
        }

        .buy .direction-badge {
          background: var(--color-buy-bg);
          color: var(--color-buy);
        }

        .sell .direction-badge {
          background: var(--color-sell-bg);
          color: var(--color-sell);
        }

        .pattern-badge {
          display: inline-flex;
          align-items: center;
          gap: 4px;
          font-size: clamp(0.68rem, 2.2vw, 0.78rem);
          font-weight: 600;
          padding: 3px 9px;
          border-radius: 6px;
          background: var(--color-pattern-bg);
          color: var(--color-pattern);
          border: 1px solid rgba(56, 189, 248, 0.25);
        }

        .card-right {
          text-align: right;
          display: flex;
          flex-direction: column;
          align-items: flex-end;
          gap: 6px;
          flex-shrink: 0;
        }

        .probability {
          font-size: clamp(1.1rem, 4vw, 1.35rem);
          font-weight: 800;
          font-variant-numeric: tabular-nums;
        }

        .buy .probability {
          color: var(--color-buy);
          text-shadow: 0 0 12px rgba(255, 59, 92, 0.35);
        }

        .sell .probability {
          color: var(--color-sell);
          text-shadow: 0 0 12px rgba(0, 230, 118, 0.35);
        }

        .timestamp {
          display: inline-flex;
          align-items: center;
          gap: 5px;
          font-size: clamp(0.72rem, 2.2vw, 0.82rem);
          color: var(--text-muted);
          font-variant-numeric: tabular-nums;
        }

        .entry-pill {
          color: var(--color-accent);
          font-weight: 600;
        }

        /* Empty & Loading States */
        .state-card {
          background: var(--bg-card);
          border: 1px dashed var(--border-subtle);
          border-radius: 16px;
          padding: clamp(32px, 7vw, 52px) 20px;
          text-align: center;
          color: var(--text-muted);
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 12px;
        }

        .radar-spin {
          color: var(--text-muted);
          opacity: 0.7;
          animation: spin 6s linear infinite;
        }

        .spinner {
          width: 36px;
          height: 36px;
          border: 3px solid rgba(255, 255, 255, 0.1);
          border-top-color: var(--color-sell);
          border-radius: 50%;
          animation: spin 0.9s linear infinite;
        }

        /* Animations */
        @keyframes spin {
          to { transform: rotate(360deg); }
        }

        @keyframes blink {
          0%, 100% { opacity: 1; transform: scale(1); }
          50% { opacity: 0.4; transform: scale(0.85); }
        }

        @keyframes pulseGlow {
          0%, 100% { opacity: 1; transform: scale(1); }
          50% { opacity: 0.75; transform: scale(1.08); }
        }

        @keyframes slideUp {
          from { opacity: 0; transform: translateY(16px); }
          to { opacity: 1; transform: translateY(0); }
        }

        @keyframes fadeDown {
          from { opacity: 0; transform: translateY(-10px); }
          to { opacity: 1; transform: translateY(0); }
        }

        /* Small Mobile Screens */
        @media (max-width: 440px) {
          .signal-card {
            padding: 12px 12px 12px 16px;
          }
          .card-left {
            gap: 10px;
          }
          .latest-grid {
            grid-template-columns: repeat(2, 1fr);
          }
        }
      `}</style>

      <div className="dashboard-wrapper">
        <div className="dashboard-container">
          <header className="header">
            <h1 className="brand-title">
              <span className="bolt-wrapper"><BoltIcon /></span>
              <span>PRECISION STRIKE</span>
              <span className="bolt-wrapper"><BoltIcon /></span>
            </h1>

            <div className="status-bar">
              <span className="live-dot" />
              <span>SURGICAL LIVE FEED</span>
              <span>•</span>
              <span>Polling: <span className="threshold-badge">3s</span></span>
            </div>

            <div className="legend">
              <span className="legend-item legend-buy">
                <TrendUpIcon /> BUY / UP
              </span>
              <span className="legend-item legend-sell">
                <TrendDownIcon /> DOWN / SELL
              </span>
            </div>
          </header>

          {loading ? (
            <div className="state-card">
              <div className="spinner" />
              <p>Loading Brain...</p>
            </div>
          ) : (
            <>
              {/* Latest Signal Section (3s Surgical Auto-Refresh) */}
              <div className="section-label">Latest Signal Found</div>
              {latestSignal ? (
                <div className={`latest-card ${latestDirType}`}>
                  <div className="latest-header">
                    <span className="latest-title">
                      <BoltIcon /> Signal Found!
                    </span>
                    <div className="badges-row">
                      {latestSignal.pattern && (
                        <span className="pattern-badge">
                          <PatternIcon /> {latestSignal.pattern}
                        </span>
                      )}
                      <span className="direction-badge">{latestSignal.direction}</span>
                    </div>
                  </div>
                  <div className="latest-grid">
                    <div className="latest-stat">
                      <div className="stat-label">Asset</div>
                      <div className="stat-value">{latestSignal.asset}</div>
                    </div>
                    <div className="latest-stat">
                      <div className="stat-label">Direction</div>
                      <div className="stat-value highlight">{latestSignal.direction}</div>
                    </div>
                    <div className="latest-stat">
                      <div className="stat-label">Probability</div>
                      <div className="stat-value highlight">{latestSignal.probability}%</div>
                    </div>
                    <div className="latest-stat">
                      <div className="stat-label">
                        <PatternIcon /> Pattern
                      </div>
                      <div className="stat-value pattern-value">
                        {latestSignal.pattern || 'N/A'}
                      </div>
                    </div>
                    <div className="latest-stat">
                      <div className="stat-label">
                        <ClockIcon /> Entry Time
                      </div>
                      <div className="stat-value entry-value">
                        {latestSignal.entry_time || new Date(latestSignal.created_at).toLocaleTimeString()}
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="state-card">
                  <div className="radar-spin">
                    <RadarIcon />
                  </div>
                  <p style={{ color: '#f3f4f6', fontWeight: 600 }}>Waiting for High Probability Signal...</p>
                  <p>The Brain is scanning the markets every 3s.</p>
                </div>
              )}

              {/* High-Probability 99.9%+ Feed Section */}
              <div className="section-label">99.9%+ Precision Feed</div>
              {signals.length === 0 ? (
                <div className="state-card">
                  <div className="radar-spin">
                    <RadarIcon />
                  </div>
                  <p>Waiting for high-probability signals (99.9%+)...</p>
                </div>
              ) : (
                <div className="signals-list">
                  {signals.map((sig, idx) => {
                    const dirType = getDirectionType(sig.direction);
                    return (
                      <div
                        key={sig.id || idx}
                        className={`signal-card ${dirType}`}
                        style={{ animationDelay: `${idx * 0.08}s` }}
                      >
                        <div className="card-left">
                          <div className="icon-box">
                            {dirType === 'buy' ? (
                              <TrendUpIcon />
                            ) : dirType === 'sell' ? (
                              <TrendDownIcon />
                            ) : (
                              <BoltIcon />
                            )}
                          </div>
                          <div className="asset-info">
                            <strong className="asset-name">{sig.asset}</strong>
                            <div className="badges-row">
                              <span className="direction-badge">{sig.direction}</span>
                              {sig.pattern && (
                                <span className="pattern-badge">
                                  <PatternIcon /> {sig.pattern}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>

                        <div className="card-right">
                          <div className="probability">{sig.probability}%</div>
                          <div className="timestamp entry-pill">
                            <ClockIcon />
                            <span>
                              Entry: {sig.entry_time || new Date(sig.created_at).toLocaleTimeString()}
                            </span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </>
  );
}

export default App;
