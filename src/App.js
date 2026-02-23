import React, { useEffect, useState, useMemo } from "react";
import { 
  onAuthStateChanged, 
  signOut,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword
} from "firebase/auth";
import { 
  doc, 
  setDoc, 
  onSnapshot 
} from "firebase/firestore";
import { auth, db } from "./firebase";
import "./App.css";

// --- COMPONENT: AUTH PAGE ---
function AuthPage() {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    try {
      if (isLogin) {
        await signInWithEmailAndPassword(auth, email, password);
      } else {
        await createUserWithEmailAndPassword(auth, email, password);
      }
    } catch (err) {
      // Check the specific Firebase error code and show a friendly message
      if (err.code === 'auth/invalid-credential' || err.code === 'auth/user-not-found') {
        setError("You don't have an account or the password is wrong. Please register first!");
      } else if (err.code === 'auth/email-already-in-use') {
        setError("An account with this email already exists. Please log in instead.");
      } else if (err.code === 'auth/weak-password') {
        setError("Password is too weak. Please use at least 6 characters.");
      } else {
        // Fallback for any other random errors
        setError("Something went wrong. Please try again.");
      }
    }
  };

  return (
    <div className="auth-container">
      <div className="auth-card">
        <div className="auth-header">
          <div className="logo-badge">PRO</div>
          <h2>{isLogin ? "Welcome Back" : "Get Started"}</h2>
          <p>{isLogin ? "Enter your credentials to access your portfolio" : "Create a new account to start simulating trades"}</p>
        </div>
        
        <form onSubmit={handleSubmit} className="auth-form">
          <div className="input-field">
            <label>Email Address</label>
            <input
              type="email"
              placeholder="e.g. trader@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>
          <div className="input-field">
            <label>Password</label>
            <input
              type="password"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>
          
          <button type="submit" className="primary-button full-width">
            {isLogin ? "Sign In" : "Register Account"}
          </button>
        </form>

        {error && <div className="error-message">{error}</div>}

        <div className="auth-footer">
          <span>{isLogin ? "Don't have an account?" : "Already a member?"}</span>
          <button onClick={() => setIsLogin(!isLogin)} className="text-link">
            {isLogin ? "Join now" : "Login here"}
          </button>
        </div>
      </div>
    </div>
  );
}

// --- TASK 6: ADVANCED ANALYTICS ENGINES ---
const calculateSMA = (data, period = 10) => {
  return data.map((d, i, arr) => {
    if (i < period - 1) return { ...d, sma: null };
    const slice = arr.slice(i - period + 1, i + 1);
    const sum = slice.reduce((acc, curr) => acc + curr.c, 0);
    return { ...d, sma: sum / period };
  });
};

const calculateRSI = (data, period = 14) => {
  let gains = 0;
  let losses = 0;
  return data.map((d, i, arr) => {
    if (i === 0) return { ...d, rsi: null };
    const change = d.c - arr[i - 1].c;
    if (change > 0) gains += change;
    else losses -= change;

    if (i < period) return { ...d, rsi: null };

    const avgGain = gains / period;
    const avgLoss = losses / period;
    const rs = avgGain / (avgLoss === 0 ? 1 : Math.abs(avgLoss));
    const rsi = 100 - (100 / (1 + rs));

    const oldChange = arr[i - period + 1].c - arr[i - period].c;
    if (oldChange > 0) gains -= oldChange;
    else losses += oldChange;

    return { ...d, rsi };
  });
};

const detectPatterns = (data) => {
  if (!data || data.length < 2) return [];
  const patterns = [];
  for (let i = 1; i < data.length; i++) {
    const curr = data[i];
    const prev = data[i - 1];
    const bodyHigh = Math.max(curr.o, curr.c);
    const bodyLow = Math.min(curr.o, curr.c);
    const bodySize = bodyHigh - bodyLow;
    const candleHeight = curr.h - curr.l;
    const lowerShadow = bodyLow - curr.l;
    const upperShadow = curr.h - bodyHigh;

    if (candleHeight > 0 && bodySize <= candleHeight * 0.1) {
      patterns.push({ x: curr.x, name: "Doji", type: "Neutral", color: "#fbbf24", desc: "Market indecision." });
    }
    if (candleHeight > 0 && lowerShadow >= bodySize * 2 && upperShadow <= bodySize * 0.5) {
      patterns.push({ x: curr.x, name: "Hammer", type: "Bullish", color: "#22c55e", desc: "Bullish reversal." });
    }
    if (curr.c > curr.o && prev.c < prev.o && curr.o <= prev.c && curr.c >= prev.o) {
      patterns.push({ x: curr.x, name: "Bullish Engulfing", type: "Bullish", color: "#10b981", desc: "Strong Buy." });
    }
    if (curr.c < curr.o && prev.c > prev.o && curr.o >= prev.c && curr.c <= prev.o) {
      patterns.push({ x: curr.x, name: "Bearish Engulfing", type: "Bearish", color: "#ef4444", desc: "Strong Sell." });
    }
  }
  return patterns;
};

// --- CHART COMPONENT ---
const CandlestickChart = ({ data, showPatterns, patterns, showSMA }) => {
  if (!data || data.length === 0) return null;

  const width = 800;
  const height = 400;
  const padding = 40;
  const minPrice = Math.min(...data.map(d => d.l)) * 0.99;
  const maxPrice = Math.max(...data.map(d => d.h)) * 1.01;
  const priceRange = maxPrice - minPrice;
  const getY = (p) => height - padding - ((p - minPrice) / priceRange) * (height - 2 * padding);
  const getX = (i) => padding + (i * (width - 2 * padding)) / (data.length - 1 || 1);
  const candleWidth = Math.max(4, (width - 2 * padding) / data.length * 0.7);

  // Generate SVG polyline points for the SMA
  const smaPoints = data.map((d, i) => d.sma ? `${getX(i)},${getY(d.sma)}` : '').filter(Boolean).join(' ');

  return (
    <div className="chart-view">
      <svg viewBox={`0 0 ${width} ${height}`} width="100%" height="100%" preserveAspectRatio="none">
        {[0, 0.25, 0.5, 0.75, 1].map(v => (
          <line key={v} x1={padding} y1={getY(minPrice + v * priceRange)} x2={width - padding} y2={getY(minPrice + v * priceRange)} className="chart-grid" />
        ))}
        
        {/* Draw SMA Line */}
        {showSMA && smaPoints && (
          <polyline fill="none" stroke="#38bdf8" strokeWidth="2" points={smaPoints} />
        )}

        {/* Draw Candlesticks */}
        {data.map((d, i) => {
          const x = getX(i);
          const color = d.c >= d.o ? "#22c55e" : "#ef4444";
          const pattern = patterns.find(p => p.x === d.x);
          return (
            <g key={i}>
              <line x1={x} y1={getY(d.h)} x2={x} y2={getY(d.l)} stroke={color} strokeWidth="1.5" />
              <rect x={x - candleWidth/2} y={getY(Math.max(d.o, d.c))} width={candleWidth} height={Math.max(1, Math.abs(getY(d.o) - getY(d.c)))} fill={color} />
              {showPatterns && pattern && (
                <circle cx={x} cy={getY(pattern.type === 'Bullish' ? d.l - 5 : d.h + 5)} r="4" fill={pattern.color} className="pulse-dot" />
              )}
            </g>
          );
        })}
      </svg>
      <div className="y-axis">
        <span>{maxPrice.toFixed(2)}</span>
        <div style={{ flex: 1 }} />
        <span>{minPrice.toFixed(2)}</span>
      </div>
    </div>
  );
};

// --- MAIN APP ---
export default function App() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [running, setRunning] = useState(true);
  
  // Analytics Toggles
  const [showPatterns, setShowPatterns] = useState(true);
  const [showSMA, setShowSMA] = useState(true);
  const [showRSI, setShowRSI] = useState(true);
  
  // Multi-Asset State
  const [activeAsset, setActiveAsset] = useState("stock");
  const [assets, setAssets] = useState({
    stock: { label: "Blue Chip Stock", data: [{ x: Date.now(), o: 150, h: 155, l: 148, c: 152 }] },
    crypto: { label: "Bitcoin (BTC)", data: [{ x: Date.now(), o: 60000, h: 61000, l: 59500, c: 60500 }] }
  });

  // Task 5: Advanced Portfolio State
  const [cash, setCash] = useState(100000);
  const [holdings, setHoldings] = useState({
    stock: { qty: 0, totalCost: 0 },
    crypto: { qty: 0, totalCost: 0 }
  });
  const [tradeQuantity, setTradeQuantity] = useState(1);
  const TRANSACTION_FEE = 0.005; // 0.5% trading fee

  // Auth Listener
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (u) => {
      setUser(u);
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  // Data Persistence
  useEffect(() => {
    if (!user) return;
    const userDoc = doc(db, 'users', user.uid);
    const unsubscribe = onSnapshot(userDoc, (docSnap) => {
      if (docSnap.exists()) {
        const data = docSnap.data();
        setCash(data.cash ?? 100000);
        // Fallback for older databases that used 'shares'
        if (data.holdings) {
          setHoldings(data.holdings);
        } else if (data.shares) {
          setHoldings({ stock: { qty: data.shares, totalCost: 0 }, crypto: { qty: 0, totalCost: 0 } });
        }
      }
    });
    return () => unsubscribe();
  }, [user]);

  // Market Simulation Loop
  useEffect(() => {
    if (!running) return;
    const interval = setInterval(() => {
      setAssets(prev => {
        const updated = { ...prev };
        Object.keys(updated).forEach(key => {
          const assetData = [...updated[key].data];
          const last = assetData[assetData.length - 1];
          const open = last.c;
          const volatility = key === "crypto" ? 500 : 4;
          const close = open + (Math.random() - 0.5) * volatility;
          const high = Math.max(open, close) + Math.random() * (volatility / 2);
          const low = Math.min(open, close) - Math.random() * (volatility / 2);
          
          updated[key].data = [...assetData, { x: Date.now(), o: open, h: high, l: low, c: close }].slice(-40);
        });
        return updated;
      });
    }, 2000);
    return () => clearInterval(interval);
  }, [running]);

  // Apply Analytics calculations to active dataset
  const processedData = useMemo(() => {
    let data = assets[activeAsset].data;
    data = calculateSMA(data, 10);
    data = calculateRSI(data, 14);
    return data;
  }, [assets, activeAsset]);

  const currentPrice = processedData[processedData.length - 1].c;
  const currentRSI = processedData[processedData.length - 1].rsi;
  const patterns = useMemo(() => detectPatterns(processedData), [processedData]);

  // Calculate Total Net Worth across ALL assets
  const stockValue = holdings.stock.qty * (assets.stock.data[assets.stock.data.length - 1].c);
  const cryptoValue = holdings.crypto.qty * (assets.crypto.data[assets.crypto.data.length - 1].c);
  const portfolioValue = cash + stockValue + cryptoValue;

  // Task 5: Advanced Buying Logic
  const handleBuy = async () => {
    const qty = Number(tradeQuantity);
    const cost = currentPrice * qty;
    const fee = cost * TRANSACTION_FEE;
    const totalDeduction = cost + fee;

    if (cash >= totalDeduction && user && qty > 0) {
      const newCash = cash - totalDeduction;
      const currentAsset = holdings[activeAsset];
      const newHoldings = {
        ...holdings,
        [activeAsset]: {
          qty: currentAsset.qty + qty,
          totalCost: currentAsset.totalCost + cost
        }
      };

      setCash(newCash);
      setHoldings(newHoldings);
      await setDoc(doc(db, 'users', user.uid), { cash: newCash, holdings: newHoldings }, { merge: true });
    } else {
      alert("Insufficient funds or invalid quantity.");
    }
  };

  // Task 5: Advanced Selling Logic
  const handleSell = async () => {
    const qty = Number(tradeQuantity);
    const currentAsset = holdings[activeAsset];

    if (currentAsset.qty >= qty && user && qty > 0) {
      const revenue = currentPrice * qty;
      const fee = revenue * TRANSACTION_FEE;
      const totalAddition = revenue - fee;
      
      const newCash = cash + totalAddition;
      const costBasisPerShare = currentAsset.qty > 0 ? (currentAsset.totalCost / currentAsset.qty) : 0;
      
      const newHoldings = {
        ...holdings,
        [activeAsset]: {
          qty: currentAsset.qty - qty,
          totalCost: currentAsset.totalCost - (costBasisPerShare * qty)
        }
      };

      setCash(newCash);
      setHoldings(newHoldings);
      await setDoc(doc(db, 'users', user.uid), { cash: newCash, holdings: newHoldings }, { merge: true });
    } else {
      alert("Insufficient shares to sell.");
    }
  };

  if (loading) return <div className="full-loader"><div className="loader-ring"></div></div>;
  if (!user) return <AuthPage />;

  return (
    <div className="app-layout">
      <div className="main-container">
        <header className="navbar">
          <div className="brand-logo">
            <h1>Trading Simulator <span></span></h1>
            <p>Active Trader: {user.email}</p>
          </div>
          <div className="nav-actions">
            <select className="asset-select" value={activeAsset} onChange={(e) => setActiveAsset(e.target.value)}>
              <option value="stock">Blue Chip Stock</option>
              <option value="crypto">Bitcoin (Crypto)</option>
            </select>
            
            {/* Task 6 Toggles */}
            <button className={`ghost-button ${showSMA ? 'active' : ''}`} onClick={() => setShowSMA(!showSMA)}>
              {showSMA ? "Hide SMA" : "Show SMA"}
            </button>
            <button className={`ghost-button ${showPatterns ? 'active' : ''}`} onClick={() => setShowPatterns(!showPatterns)}>
              {showPatterns ? "Hide Patterns" : "Show Patterns"}
            </button>

            <button className="danger-button" onClick={() => signOut(auth)}>Sign Out</button>
          </div>
        </header>

        <section className="stats-dashboard">
          <div className="stat-box">
            <small>Total Net Worth</small>
            <h2 className="text-primary">₹{portfolioValue.toLocaleString(undefined, { maximumFractionDigits: 2 })}</h2>
          </div>
          <div className="stat-box">
            <small>Liquid Cash</small>
            <h2 className="text-success">₹{cash.toLocaleString(undefined, { maximumFractionDigits: 2 })}</h2>
          </div>
          <div className="stat-box">
            <small>Current Price ({activeAsset.toUpperCase()})</small>
            <h2 className="text-accent">₹{currentPrice.toLocaleString(undefined, { maximumFractionDigits: 2 })}</h2>
          </div>
          {showRSI && (
            <div className="stat-box" style={{ border: currentRSI > 70 ? '1px solid #ef4444' : currentRSI < 30 ? '1px solid #22c55e' : '' }}>
              <small>RSI (14-period Momentum)</small>
              <h2 style={{ color: currentRSI > 70 ? '#ef4444' : currentRSI < 30 ? '#22c55e' : '#f1f5f9' }}>
                {currentRSI ? currentRSI.toFixed(2) : "Calculating..."}
              </h2>
            </div>
          )}
        </section>

        <main className="trading-view">
          <div className="chart-container">
            <div className="chart-header">
              <h3>Real-time {assets[activeAsset].label}</h3>
              <div className="legend-pills">
                <span className="pill doji">Doji</span>
                <span className="pill hammer">Hammer</span>
                {showSMA && <span className="pill" style={{ color: '#38bdf8', border: '1px solid #38bdf8' }}>SMA (10)</span>}
              </div>
            </div>
            <CandlestickChart data={processedData} patterns={patterns} showPatterns={showPatterns} showSMA={showSMA} />
          </div>
          
          <aside className="trading-sidebar">
            <div className="action-panel">
              <h4>Execution Panel</h4>
              <button className={`state-toggle ${running ? 'running' : 'paused'}`} onClick={() => setRunning(!running)}>
                {running ? "Pause Market" : "Start Market"}
              </button>
              
              <div style={{ marginBottom: '15px' }}>
                <label style={{ fontSize: '11px', color: '#94a3b8', display: 'block', marginBottom: '5px' }}>Trade Quantity</label>
                <input 
                  type="number" 
                  min="1"
                  value={tradeQuantity}
                  onChange={(e) => setTradeQuantity(e.target.value)}
                  style={{ width: '100%', padding: '10px', borderRadius: '8px', background: '#0f172a', color: 'white', border: '1px solid #1e293b' }}
                />
              </div>

              <div className="btn-group">
                <button className="buy-btn" onClick={handleBuy} disabled={cash <= 0}>Buy</button>
                <button className="sell-btn" onClick={handleSell} disabled={holdings[activeAsset].qty <= 0}>Sell</button>
              </div>
              <p style={{ fontSize: '11px', color: '#94a3b8', marginTop: '10px', textAlign: 'center' }}>*0.5% transaction fee applies</p>
            </div>

            <div className="action-panel">
              <h4>My Holdings ({activeAsset.toUpperCase()})</h4>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '10px' }}>
                <span style={{ color: '#94a3b8', fontSize: '13px' }}>Quantity Owned:</span>
                <strong style={{ color: 'white' }}>{holdings[activeAsset].qty.toFixed(4)}</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: '#94a3b8', fontSize: '13px' }}>Avg Cost Basis:</span>
                <strong style={{ color: 'white' }}>
                  ₹{holdings[activeAsset].qty > 0 ? (holdings[activeAsset].totalCost / holdings[activeAsset].qty).toFixed(2) : "0.00"}
                </strong>
              </div>
            </div>
            
            <div className="signals-panel">
              <h4>Recent Signals</h4>
              {patterns.length === 0 ? <p className="empty-signals">Scanning data streams...</p> : (
                <div className="signal-feed">
                  {[...patterns].reverse().slice(0, 3).map((p, i) => (
                    <div key={i} className={`signal-item ${p.type.toLowerCase()}`}>
                      <div className="signal-top">
                        <strong>{p.name}</strong>
                        <span className="badge">{p.type}</span>
                      </div>
                      <p>{p.desc}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </aside>
        </main>
      </div>
    </div>
  );
}