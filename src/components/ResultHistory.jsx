import { useState, useEffect } from 'react';
import { db, ref, onValue } from '../firebase';

function getColorStyle(color) {
  switch (color) {
    case 'green': return '#4CAF50';
    case 'red': return '#F44336';
    case 'violet': return '#9C27B0';
    default: return '#999';
  }
}

export default function ResultHistory() {
  const [results, setResults] = useState([]);

  useEffect(() => {
    const resultsRef = ref(db, 'Results');
    const unsub = onValue(resultsRef, (snap) => {
      if (snap.exists()) {
        const data = snap.val();
        const arr = Object.entries(data)
          .map(([id, val]) => ({ id, ...val }))
          .sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0))
          .slice(0, 10);
        setResults(arr);
      }
    });
    return () => unsub();
  }, []);

  return (
    <div className="result-history">
      <h3 className="section-title">Last 10 Results</h3>
      <div className="results-table">
        <div className="results-header">
          <span>Period</span>
          <span>Number</span>
          <span>Color</span>
          <span>Big/Small</span>
        </div>
        {results.length === 0 ? (
          <div className="no-results">No results yet</div>
        ) : (
          results.map((r) => (
            <div key={r.id} className="result-row">
              <span className="period-col">{r.id}</span>
              <span className="number-col">
                <span
                  className="result-number-badge"
                  style={{ backgroundColor: getColorStyle(r.color) }}
                >
                  {r.number}
                </span>
              </span>
              <span className="color-col">
                <span className="color-dot" style={{ backgroundColor: getColorStyle(r.color) }} />
                {r.color}
              </span>
              <span className="bigsmall-col">{r.bigSmall}</span>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
