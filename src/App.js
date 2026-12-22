import React, { useEffect, useState } from 'react';
import { createClient } from '@supabase/supabase-js';

// ==============================================================================
// CONFIGURATION - Replace these with your actual Supabase details
// ==============================================================================
const SUPABASE_URL = "https://czbmsjrrvcthdhvkhdti.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_f2Qiozd3JUG8E7nOwwWz7g_wj6_Kgrr";

const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

function App() {
  const [signals, setSignals] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchSignals = async () => {
    try {
      // Fetch signals ordered by the newest first
      const { data, error } = await supabase
        .from('signals')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(5); // Only show the 5 most recent high-accuracy signals

      if (error) throw error;
      setSignals(data);
    } catch (error) {
      console.error("Error fetching signals:", error.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    // Initial fetch
    fetchSignals();

    // Set up real-time subscription to the 'signals' table
    const channel = supabase
      .channel('schema-db-changes')
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'signals' },
        (payload) => {
          console.log('New Signal Received!', payload);
          fetchSignals(); // Refresh list when a new signal hits the vault
        }
      )
      .subscribe();

    // Refresh data every 10 seconds just to be safe
    const interval = setInterval(fetchSignals, 10000);

    return () => {
      supabase.removeChannel(channel);
      clearInterval(interval);
    };
  }, []);

  if (loading) {
    return (
      <div style={styles.centerContainer}>
        <h1 style={styles.loadingText}>SCANNING MARKET...</h1>
      </div>
    );
  }

  return (
    <div style={styles.container}>
      <header style={styles.header}>
        <h1 style={styles.title}>THOMAS SUPERIOR</h1>
        <div style={styles.statusBadge}>99.9% ACCURACY MODE</div>
      </header>

      <div style={styles.signalList}>
        {signals.length === 0 ? (
          <p style={styles.noSignals}>Waiting for High-Probability Signal...</p>
        ) : (
          signals.map((sig) => (
            <div key={sig.id} style={styles.card}>
              <div style={styles.cardHeader}>
                <span style={styles.assetName}>{sig.asset}</span> 
                <span style={{...styles.badge, backgroundColor: sig.direction === 'CALL' ? '#00c853' : '#d50000'}}>
                  {sig.direction}
                </span>
              </div>

              <div style={styles.cardBody}>
                <div style={styles.dataRow}>
                  <span>PROBABILITY:</span>
                  <span style={styles.dataValue}>{sig.probability}%</span>
                </div>
                <div style={styles.dataRow}>
                  <span>STRIKE TIME:</span>
                  <span style={styles.strikeValue}>{sig.strike_time}</span>
                </div>
              </div>
              <div style={styles.footer}>RED STRIKE ALERT</div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

const styles = {
  container: {
    backgroundColor: '#0a0a0a',
    color: '#ffffff',
    minHeight: '100vh',
    fontFamily: '"Segoe UI", Roboto, Helvetica, Arial, sans-serif',
    padding: '20px',
    boxSizing: 'border-box',
  },
  header: {
    textAlign: 'center',
    marginBottom: '30px',
    borderBottom: '2px solid #333',
    paddingBottom: '20px',
  },
  title: {
    fontSize: '24px',
    letterSpacing: '4px',
    margin: '0 0 10px 0',
    color: '#fff',
  },
  statusBadge: {
    display: 'inline-block',
    backgroundColor: '#ff0000',
    color: '#fff',
    padding: '5px 15px',
    borderRadius: '20px',
    fontSize: '12px',
    fontWeight: 'bold',
    boxShadow: '0 0 10px #ff0000',
  },
  signalList: {
    display: 'flex',
    flexDirection: 'column',
    gap: '20px',
    maxWidth: '500px',
    margin: '0 auto',
  },
  card: {
    backgroundColor: '#1a1a1a',
    border: '1px solid #333',
    borderRadius: '12px',
    overflow: 'hidden',
    boxShadow: '0 4px 15px rgba(0,0,0,0.5)',
  },
  cardHeader: {
    backgroundColor: '#222',
    padding: '15px',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderBottom: '1px solid #333',
  },
  assetName: {
    fontSize: '18px',
    fontWeight: 'bold',
    color: '#aaa',
  },
  badge: {
    padding: '4px 12px',
    borderRadius: '6px',
    fontSize: '14px',
    fontWeight: 'bold',
    color: '#fff',
  },
  cardBody: {
    padding: '20px',
    display: 'flex',
    flexDirection: 'column',
    gap: '10px',
  },
  dataRow: {
    display: 'flex',
    justifyContent: 'space-between',
    fontSize: '14px',
    color: '#888',
  },
  dataValue: {
    color: '#fff',
    fontWeight: 'bold',
  },
  strikeValue: {
    color: '#ffeb3b',
    fontWeight: 'bold',
    fontSize: '18px',
  },
  footer: {
    backgroundColor: '#ff0000',
    color: '#fff',
    textAlign: 'center',
    padding: '8px',
    fontSize: '12px',
    fontWeight: 'bold',
    letterSpacing: '1px',
  },
  centerContainer: {
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    height: '100vh',
    backgroundColor: '#000',
    color: '#fff',
    fontFamily: 'monospace',
  },
  loadingText: {
    animation: 'blink 1s infinite',
  },
}; 

export default App;
