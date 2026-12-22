import React, { useEffect, useState } from 'react';
import { createClient } from '@supabase/supabase-js';

// 🚨 REPLACE THESE WITH YOUR ACTUAL KEYS FROM SUPABASE SETTINGS
const SUPABASE_URL = 'https://czbmsjrrvcthdhvkhdti.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_f2Qiozd3JUG8E7nOwwWz7g_wj6_Kgrr';

const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

function App() {
  const [signal, setSignal] = useState(null);

  useEffect(() => {
    const fetchLatestSignal = async () => {
      const { data } = await supabase
        .from('signals')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(1);
      if (data && data.length > 0) setSignal(data[0]);
    };

    fetchLatestSignal();

    const channel = supabase
      .channel('realtime-signals')
      .on('postgres-changes', { event: 'INSERT', schema: 'public', table: 'signals' }, 
      (payload) => {
        setSignal(payload.new);
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  return (
    <div style={{ backgroundColor: '#000', color: '#fff', height: '100vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', fontFamily: 'sans-serif', textAlign: 'center' }}>
      {!signal ? (
        <h2 style={{ color: '#555', letterSpacing: '2px' }}>SCANNING MARKET...</h2>
      ) : (
        <div style={{ animation: 'pulse 2s infinite' }}>
          <h1 style={{ color: '#ff0000', fontSize: '2.5rem', fontWeight: 'bold' }}>🚨 MUST-WIN SIGNAL 🚨</h1>
          <div style={{ fontSize: '2rem', border: '3px solid #ff0000', padding: '20px', borderRadius: '15px', margin: '20px', backgroundColor: '#111' }}>
            <strong style={{ color: '#fff' }}>{signal.asset}</strong> | <strong style={{ color: '#00ff00' }}>{signal.direction}</strong>
          </div>
          <p style={{ fontSize: '1.5rem', color: '#00ff00' }}>Probability: {signal.probability}%</p>
          <p style={{ color: '#aaa', marginTop: '10px' }}>CANDLE : 1 MINUTE</p>
        </div>
      )}
    </div>
  );
}

export default App;
