import React, { useEffect, useState } from 'react';
import { createClient } from '@supabase/supabase-js';

const supabase = createClient('https://czbmsjrrvcthdhvkhdti.supabase.co', 'sb_publishable_f2Qiozd3JUG8E7nOwwWz7g_wj6_Kgrr');

function App() {
  const [signal, setSignal] = useState(null);

  useEffect(() => {
    // 1. Fetch the most recent signal immediately
    const fetchLatestSignal = async () => {
      const { data } = await supabase
        .from('signals')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(1);
      if (data && data.length > 0) setSignal(data[0]);
    };

    fetchLatestSignal();

    // 2. LISTEN for new signals in real-time (The Magic)
    const channel = supabase
      .channel('realtime-signals')
      .on('postgres-changes', { event: 'INSERT', schema: 'public', table: 'signals' }, 
      (payload) => {
        setSignal(payload.new);
      })
      .subscribe();

    return () => supabase.channel('realtime-signals').unsubscribe();
  }, []);

  return (
    <div style={{ backgroundColor: '#000', color: '#fff', height: '100vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', fontFamily: 'sans-serif' }}>
      {!signal ? (
        <h2 style={{ color: '#555' }}>SCANNING MARKET...</h2>
      ) : (
        <div style={{ textAlign: 'center', animation: 'pulse 2s infinite' }}>
          <h1 style={{ color: '#ff0000', fontSize: '3rem' }}>🚨 MUST-WIN SIGNAL 🚨</h1>
          <div style={{ fontSize: '2rem', border: '2px solid #ff000es', padding: '20px', borderRadius: '10px' }}>
            <strong>{signal.asset}</strong> | <strong>{signal.direction}</strong>
          </div>
          <p style={{ fontSize: '1.5rem', color: '#00ff00' }}>Probability: {signal.probability}%</p>
          <p style={{ color: '#aaa' }}>CANDLE: 1 MINUTE</p
        </div>
      )
    </div>
  );
}

export default App;
