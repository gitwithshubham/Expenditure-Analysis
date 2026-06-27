import { useState, useRef } from "react";
import {
  PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis,
  Tooltip, ResponsiveContainer, CartesianGrid
} from "recharts";
const COLORS = ["#F97316","#3B82F6","#10B981","#A855F7","#EF4444","#F59E0B","#06B6D4"];
const CATEGORY_ICONS = {
  Food:"🍔", Transport:"🚗", Shopping:"🛍️",
  Health:"💊", Entertainment:"🎬", Utilities:"💡", Other:"📦"
};
const CATEGORIES = Object.keys(CATEGORY_ICONS);
const fmt   = (n) => new Intl.NumberFormat("fr-FR",{style:"currency",currency:"EUR"}).format(n);
const today = ()  => new Date().toISOString().slice(0,10);
const monthKey = (d) => d.slice(0,7);
const SEED_DATA = [
  {id:1, type:"income",  amount:3200,category:"Other",        desc:"Monthly Salary",    date:"2026-04-01"},
  {id:2, type:"expense", amount:420, category:"Food",         desc:"Groceries & Dining",date:"2026-04-05"},
  {id:3, type:"expense", amount:85,  category:"Transport",    desc:"Metro pass",         date:"2026-04-06"},
  {id:4, type:"expense", amount:310, category:"Shopping",     desc:"Clothes",            date:"2026-04-10"},
  {id:5, type:"expense", amount:60,  category:"Health",       desc:"Pharmacy",           date:"2026-04-12"},
  {id:6, type:"expense", amount:120, category:"Entertainment",desc:"Netflix + Cinema",   date:"2026-04-15"},
  {id:7, type:"expense", amount:95,  category:"Utilities",    desc:"Electricity bill",   date:"2026-04-18"},
  {id:8, type:"income",  amount:3200,category:"Other",        desc:"Monthly Salary",    date:"2026-05-01"},
  {id:9, type:"expense", amount:580, category:"Food",         desc:"Groceries & Dining",date:"2026-05-04"},
  {id:10,type:"expense", amount:85,  category:"Transport",    desc:"Metro pass",         date:"2026-05-06"},
  {id:11,type:"expense", amount:200, category:"Shopping",     desc:"Electronics",        date:"2026-05-09"},
  {id:12,type:"expense", amount:45,  category:"Health",       desc:"Vitamins",           date:"2026-05-11"},
  {id:13,type:"expense", amount:90,  category:"Entertainment",desc:"Concert ticket",     date:"2026-05-14"},
  {id:14,type:"expense", amount:110, category:"Utilities",    desc:"Internet + Water",   date:"2026-05-17"},
  {id:15,type:"expense", amount:150, category:"Food",         desc:"Restaurant week",    date:"2026-05-19"},
];
async function fetchAIInsights(transactions) {
  const curMonth  = "2026-05";
  const prevMonth = "2026-04";

  const cur  = transactions.filter(t => t.type==="expense" && monthKey(t.date)===curMonth);
  const prev = transactions.filter(t => t.type==="expense" && monthKey(t.date)===prevMonth);

  const summarise = (list) =>
    CATEGORIES.reduce((acc,cat) => {
      acc[cat] = list.filter(t=>t.category===cat).reduce((s,t)=>s+t.amount,0);
      return acc;
    },{});
  const curSummary  = summarise(cur);
  const prevSummary = summarise(prev);
  const totalCur    = Object.values(curSummary).reduce((a,b)=>a+b,0);
  const totalPrev   = Object.values(prevSummary).reduce((a,b)=>a+b,0);
  const prompt = `You are a personal finance AI assistant. Analyze these spending summaries and give 4-5 sharp, actionable insights.
Current month (May 2026) spending by category (EUR): ${JSON.stringify(curSummary)}
Previous month (Apr 2026) spending by category (EUR): ${JSON.stringify(prevSummary)}
Total current month: €${totalCur} | Total previous month: €${totalPrev}

Rules:
- Each insight must be 1 sentence, punchy and specific with real numbers/percentages.
- Use emojis to start each insight.
- Flag overspending with a percentage change if relevant.
- Give one forward-looking savings tip.
- Respond ONLY with a JSON array of strings, no markdown fences, no preamble.
Example: ["🍔 Food spending jumped 38% vs last month — consider meal prepping.", "..."]`;

const res = await fetch("/api/chat", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      model: "claude-sonnet-4-20250514",
      max_tokens: 1000,
      messages: [{ role: "user", content: prompt }],
    }),
  });

  const data = await res.json();
  const raw  = data.content?.map(b => b.text || "").join("").trim();
  try {
    return JSON.parse(raw.replace(/```json|```/g,"").trim());
  } catch {
    return ["✨ Add more transactions to unlock AI insights."];
  }
}

function StatCard({ label, value, sub, color, icon }) {
  return (
    <div style={{
      background:"rgba(255,255,255,0.04)",border:"1px solid rgba(255,255,255,0.08)",
      borderRadius:16,padding:"20px 24px",flex:1,minWidth:160,
    }}>
      <div style={{fontSize:28,marginBottom:6}}>{icon}</div>
      <div style={{fontSize:13,color:"#9CA3AF",marginBottom:4,letterSpacing:"0.05em",textTransform:"uppercase"}}>{label}</div>
      <div style={{fontSize:26,fontWeight:700,color,fontFamily:"'DM Mono',monospace"}}>{value}</div>
      {sub && <div style={{fontSize:12,color:"#6B7280",marginTop:4}}>{sub}</div>}
    </div>
  );
}

function InsightCard({ text, idx }) {
  return (
    <div style={{
      background:"linear-gradient(135deg,rgba(249,115,22,0.08),rgba(59,130,246,0.08))",
      border:"1px solid rgba(249,115,22,0.2)",borderRadius:12,padding:"14px 18px",
      fontSize:14,color:"#E5E7EB",lineHeight:1.6,
      animation:`fadeSlide 0.4s ease ${idx*0.1}s both`,
    }}>
      {text}
    </div>
  );
}

function CategoryBadge({ cat, selected, onClick }) {
  const color = COLORS[CATEGORIES.indexOf(cat) % COLORS.length];
  return (
    <button onClick={onClick} style={{
      padding:"5px 14px",borderRadius:20,border:"1px solid",
      borderColor:selected ? color : "rgba(255,255,255,0.12)",
      background:selected ? `${color}22` : "transparent",
      color:selected ? color : "#9CA3AF",
      fontSize:13,cursor:"pointer",fontFamily:"inherit",transition:"all 0.2s",
    }}>
      {cat === "All" ? "All" : `${CATEGORY_ICONS[cat]} ${cat}`}
    </button>
  );
}

export default function App() {
  const [transactions, setTransactions] = useState(SEED_DATA);
  const [activeTab,    setActiveTab]    = useState("dashboard");
  const [form, setForm] = useState({type:"expense",amount:"",category:"Food",desc:"",date:today()});
  const [filterCat,    setFilterCat]    = useState("All");
  const [insights,     setInsights]     = useState([]);
  const [loadingAI,    setLoadingAI]    = useState(false);
  const [aiError,      setAiError]      = useState("");
  const nextId = useRef(SEED_DATA.length + 1);

  const curMonth  = "2026-05";
  const prevMonth = "2026-04";

  const curExpenses  = transactions.filter(t => t.type==="expense" && monthKey(t.date)===curMonth);
  const curIncome    = transactions.filter(t => t.type==="income"  && monthKey(t.date)===curMonth);
  const prevExpenses = transactions.filter(t => t.type==="expense" && monthKey(t.date)===prevMonth);
  const totalExpense = curExpenses.reduce((s,t)  => s+t.amount, 0);
  const totalIncome  = curIncome.reduce((s,t)    => s+t.amount, 0);
  const prevTotal    = prevExpenses.reduce((s,t) => s+t.amount, 0);
  const savingsRate  = totalIncome>0 ? (((totalIncome-totalExpense)/totalIncome)*100).toFixed(0) : 0;
  const expChange    = prevTotal>0   ? (((totalExpense-prevTotal)/prevTotal)*100).toFixed(1)     : 0;
  const pieData = CATEGORIES.map(cat => ({
    name:  cat,
    value: curExpenses.filter(t=>t.category===cat).reduce((s,t)=>s+t.amount,0),
  })).filter(d => d.value > 0);

  const barData = ["2026-03","2026-04","2026-05"].map(m => ({
    month:    m.slice(5)==="03"?"Mar": m.slice(5)==="04"?"Apr":"May",
    Expenses: transactions.filter(t=>t.type==="expense"&&monthKey(t.date)===m).reduce((s,t)=>s+t.amount,0),
    Income:   transactions.filter(t=>t.type==="income" &&monthKey(t.date)===m).reduce((s,t)=>s+t.amount,0),
  }));

  const filtered = transactions
    .filter(t => filterCat==="All" || t.category===filterCat)
    .sort((a,b) => new Date(b.date)-new Date(a.date));

  const addTransaction = () => {
    if (!form.amount || isNaN(form.amount) || !form.desc) return;
    setTransactions(prev => [...prev,{...form,amount:parseFloat(form.amount),id:nextId.current++}]);
    setForm({type:"expense",amount:"",category:"Food",desc:"",date:today()});
  };

  const deleteTransaction = (id) => setTransactions(prev => prev.filter(t=>t.id!==id));

  const getAIInsights = async () => {
    setLoadingAI(true); setAiError(""); setInsights([]);
    try {
      const result = await fetchAIInsights(transactions);
      setInsights(result);
    } catch (e) {
      setAiError("Could not reach AI. Make sure your proxy server is running and API key is set.");
    }
    setLoadingAI(false);
  };

    const tabStyle = (t) => ({
    padding:"10px 22px",borderRadius:10,border:"none",cursor:"pointer",
    fontFamily:"inherit",fontSize:14,fontWeight:600,transition:"all 0.2s",
    background:activeTab===t ? "rgba(249,115,22,0.18)" : "transparent",
    color:activeTab===t ? "#F97316" : "#9CA3AF",
  });

  const inputStyle = {
    background:"rgba(255,255,255,0.06)",border:"1px solid rgba(255,255,255,0.1)",
    borderRadius:10,padding:"10px 14px",color:"#F3F4F6",fontFamily:"inherit",
    fontSize:14,outline:"none",width:"100%",boxSizing:"border-box",
  };

    return (
    <div style={{minHeight:"100vh",background:"#0A0B0F",color:"#F3F4F6",fontFamily:"'Syne',sans-serif"}}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Syne:wght@400;600;700;800&family=DM+Mono:wght@400;500&display=swap');
        *{margin:0;box-sizing:border-box;}
        ::-webkit-scrollbar{width:6px;}
        ::-webkit-scrollbar-track{background:#111;}
        ::-webkit-scrollbar-thumb{background:#333;border-radius:3px;}
        @keyframes fadeSlide{from{opacity:0;transform:translateY(12px);}to{opacity:1;transform:none;}}
        @keyframes spin{to{transform:rotate(360deg);}}
        .row-hover:hover{background:rgba(249,115,22,0.05)!important;}
        select option{background:#1a1b21;}
      `}</style>

      {}
      <div style={{background:"rgba(255,255,255,0.02)",borderBottom:"1px solid rgba(255,255,255,0.07)",padding:"0 32px"}}>
        <div style={{maxWidth:1100,margin:"0 auto",display:"flex",alignItems:"center",justifyContent:"space-between",height:64}}>
          <div style={{display:"flex",alignItems:"center",gap:12}}>
            <div style={{width:36,height:36,background:"linear-gradient(135deg,#F97316,#EF4444)",borderRadius:10,display:"flex",alignItems:"center",justifyContent:"center",fontSize:18}}>💸</div>
            <div>
              <div style={{fontWeight:800,fontSize:18,letterSpacing:"-0.02em"}}>SpendSmart</div>
              <div style={{fontSize:11,color:"#6B7280",fontFamily:"'DM Mono',monospace"}}>AI Expense Tracker</div>
            </div>
          </div>
          <nav style={{display:"flex",gap:4}}>
            {["dashboard","transactions","add","insights"].map(t => (
              <button key={t} style={tabStyle(t)} onClick={()=>setActiveTab(t)}>
                {{dashboard:"📊 Dashboard",transactions:"📋 Transactions",add:"➕ Add",insights:"🤖 AI Insights"}[t]}
              </button>
            ))}
          </nav>
        </div>
      </div>

      <div style={{maxWidth:1100,margin:"0 auto",padding:"32px"}}>

        {}
        {activeTab==="dashboard" && (
          <div style={{animation:"fadeSlide 0.3s ease both"}}>
            <div style={{marginBottom:28}}>
              <h1 style={{fontSize:30,fontWeight:800,letterSpacing:"-0.03em"}}>May 2026 Overview</h1>
              <p style={{color:"#6B7280",fontSize:14,marginTop:4}}>Your financial snapshot this month</p>
            </div>

            {}
            <div style={{display:"flex",gap:16,marginBottom:32,flexWrap:"wrap"}}>
              <StatCard label="Total Expenses" value={fmt(totalExpense)} sub={`${expChange>0?"+":""}${expChange}% vs last month`} color={expChange>0?"#EF4444":"#10B981"} icon="💸"/>
              <StatCard label="Total Income"   value={fmt(totalIncome)}  sub="May 2026"                                          color="#10B981"                           icon="💰"/>
              <StatCard label="Net Savings"    value={fmt(totalIncome-totalExpense)} sub={`${savingsRate}% savings rate`}        color={totalIncome-totalExpense>=0?"#3B82F6":"#EF4444"} icon="🏦"/>
              <StatCard label="Transactions"   value={curExpenses.length} sub="expenses this month"                             color="#A855F7"                           icon="📝"/>
            </div>

            {}
            <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:20,marginBottom:32}}>

              {}
              <div style={{background:"rgba(255,255,255,0.03)",border:"1px solid rgba(255,255,255,0.07)",borderRadius:16,padding:24}}>
                <h3 style={{fontSize:15,fontWeight:700,marginBottom:20,color:"#E5E7EB"}}>Spending by Category</h3>
                <div style={{display:"flex",alignItems:"center",gap:16}}>
                  <ResponsiveContainer width="55%" height={200}>
                    <PieChart>
                      <Pie data={pieData} cx="50%" cy="50%" innerRadius={55} outerRadius={90} dataKey="value" stroke="none">
                        {pieData.map((_,i) => <Cell key={i} fill={COLORS[i%COLORS.length]}/>)}
                      </Pie>
                      <Tooltip formatter={v=>fmt(v)} contentStyle={{background:"#1a1b21",border:"1px solid #333",borderRadius:8,fontSize:13}}/>
                    </PieChart>
                  </ResponsiveContainer>
                  <div style={{flex:1,display:"flex",flexDirection:"column",gap:8}}>
                    {pieData.map((d,i) => (
                      <div key={d.name} style={{display:"flex",alignItems:"center",justifyContent:"space-between",fontSize:13}}>
                        <span style={{display:"flex",alignItems:"center",gap:6}}>
                          <span style={{width:8,height:8,borderRadius:"50%",background:COLORS[i%COLORS.length],flexShrink:0}}/>
                          <span style={{color:"#9CA3AF"}}>{CATEGORY_ICONS[d.name]} {d.name}</span>
                        </span>
                        <span style={{color:"#E5E7EB",fontFamily:"'DM Mono',monospace"}}>{fmt(d.value)}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {}
              <div style={{background:"rgba(255,255,255,0.03)",border:"1px solid rgba(255,255,255,0.07)",borderRadius:16,padding:24}}>
                <h3 style={{fontSize:15,fontWeight:700,marginBottom:20,color:"#E5E7EB"}}>Monthly Comparison</h3>
                <ResponsiveContainer width="100%" height={200}>
                  <BarChart data={barData} barSize={18}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)"/>
                    <XAxis dataKey="month" tick={{fill:"#6B7280",fontSize:12}} axisLine={false} tickLine={false}/>
                    <YAxis tick={{fill:"#6B7280",fontSize:12}} axisLine={false} tickLine={false} tickFormatter={v=>`€${v}`}/>
                    <Tooltip formatter={v=>fmt(v)} contentStyle={{background:"#1a1b21",border:"1px solid #333",borderRadius:8,fontSize:13}}/>
                    <Bar dataKey="Income"   fill="#10B981" radius={[4,4,0,0]}/>
                    <Bar dataKey="Expenses" fill="#F97316" radius={[4,4,0,0]}/>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {}
            <div style={{background:"rgba(255,255,255,0.03)",border:"1px solid rgba(255,255,255,0.07)",borderRadius:16,padding:24}}>
              <h3 style={{fontSize:15,fontWeight:700,marginBottom:16}}>Recent Transactions</h3>
              {[...transactions].reverse().slice(0,5).map(t => (
                <div key={t.id} className="row-hover" style={{display:"flex",alignItems:"center",justifyContent:"space-between",padding:"12px 8px",borderRadius:8,borderBottom:"1px solid rgba(255,255,255,0.04)"}}>
                  <div style={{display:"flex",alignItems:"center",gap:12}}>
                    <span style={{fontSize:22}}>{CATEGORY_ICONS[t.category]}</span>
                    <div>
                      <div style={{fontSize:14,fontWeight:600}}>{t.desc}</div>
                      <div style={{fontSize:12,color:"#6B7280"}}>{t.date} · {t.category}</div>
                    </div>
                  </div>
                  <span style={{fontFamily:"'DM Mono',monospace",fontWeight:600,color:t.type==="income"?"#10B981":"#F97316"}}>
                    {t.type==="income"?"+":"-"}{fmt(t.amount)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {}
        {activeTab==="transactions" && (
          <div style={{animation:"fadeSlide 0.3s ease both"}}>
            <div style={{marginBottom:24,display:"flex",alignItems:"center",justifyContent:"space-between",flexWrap:"wrap",gap:12}}>
              <div>
                <h1 style={{fontSize:28,fontWeight:800,letterSpacing:"-0.03em"}}>All Transactions</h1>
                <p style={{color:"#6B7280",fontSize:14,marginTop:4}}>{filtered.length} entries</p>
              </div>
              <div style={{display:"flex",flexWrap:"wrap",gap:8}}>
                <CategoryBadge cat="All" selected={filterCat==="All"} onClick={()=>setFilterCat("All")}/>
                {CATEGORIES.map(c => <CategoryBadge key={c} cat={c} selected={filterCat===c} onClick={()=>setFilterCat(c)}/>)}
              </div>
            </div>
            <div style={{background:"rgba(255,255,255,0.03)",border:"1px solid rgba(255,255,255,0.07)",borderRadius:16,overflow:"hidden"}}>
              {filtered.length===0 && <div style={{padding:32,textAlign:"center",color:"#6B7280"}}>No transactions found.</div>}
              {filtered.map((t,i) => (
                <div key={t.id} className="row-hover" style={{display:"flex",alignItems:"center",justifyContent:"space-between",padding:"14px 20px",borderBottom:i<filtered.length-1?"1px solid rgba(255,255,255,0.05)":"none"}}>
                  <div style={{display:"flex",alignItems:"center",gap:14}}>
                    <div style={{width:40,height:40,borderRadius:10,background:"rgba(255,255,255,0.06)",display:"flex",alignItems:"center",justifyContent:"center",fontSize:20}}>{CATEGORY_ICONS[t.category]}</div>
                    <div>
                      <div style={{fontSize:14,fontWeight:600}}>{t.desc}</div>
                      <div style={{fontSize:12,color:"#6B7280"}}>{t.date} · <span style={{color:COLORS[CATEGORIES.indexOf(t.category)%COLORS.length]}}>{t.category}</span></div>
                    </div>
                  </div>
                  <div style={{display:"flex",alignItems:"center",gap:16}}>
                    <span style={{fontFamily:"'DM Mono',monospace",fontWeight:700,fontSize:16,color:t.type==="income"?"#10B981":"#F97316"}}>
                      {t.type==="income"?"+":"-"}{fmt(t.amount)}
                    </span>
                    <button onClick={()=>deleteTransaction(t.id)} style={{background:"rgba(239,68,68,0.1)",border:"1px solid rgba(239,68,68,0.2)",color:"#EF4444",borderRadius:8,padding:"4px 10px",cursor:"pointer",fontSize:12,fontFamily:"inherit"}}>✕</button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {}
        {activeTab==="add" && (
          <div style={{animation:"fadeSlide 0.3s ease both",maxWidth:520}}>
            <h1 style={{fontSize:28,fontWeight:800,letterSpacing:"-0.03em",marginBottom:8}}>Add Transaction</h1>
            <p style={{color:"#6B7280",fontSize:14,marginBottom:28}}>Log an expense or income entry</p>

            {/* Type toggle */}
            <div style={{display:"flex",background:"rgba(255,255,255,0.04)",borderRadius:12,padding:4,marginBottom:20}}>
              {["expense","income"].map(t => (
                <button key={t} onClick={()=>setForm(f=>({...f,type:t}))} style={{
                  flex:1,padding:"10px 0",borderRadius:9,border:"none",cursor:"pointer",
                  fontFamily:"inherit",fontWeight:700,fontSize:14,transition:"all 0.2s",
                  background:form.type===t ? (t==="expense"?"#F97316":"#10B981") : "transparent",
                  color:form.type===t ? "#fff" : "#6B7280",
                }}>
                  {t==="expense"?"💸 Expense":"💰 Income"}
                </button>
              ))}
            </div>

            <div style={{display:"flex",flexDirection:"column",gap:14}}>
              <div>
                <label style={{fontSize:12,color:"#9CA3AF",display:"block",marginBottom:6,letterSpacing:"0.05em",textTransform:"uppercase"}}>Amount (€)</label>
                <input style={inputStyle} type="number" placeholder="0.00" value={form.amount} onChange={e=>setForm(f=>({...f,amount:e.target.value}))}/>
              </div>
              <div>
                <label style={{fontSize:12,color:"#9CA3AF",display:"block",marginBottom:6,letterSpacing:"0.05em",textTransform:"uppercase"}}>Description</label>
                <input style={inputStyle} type="text" placeholder="e.g. Grocery shopping" value={form.desc} onChange={e=>setForm(f=>({...f,desc:e.target.value}))}/>
              </div>
              <div>
                <label style={{fontSize:12,color:"#9CA3AF",display:"block",marginBottom:6,letterSpacing:"0.05em",textTransform:"uppercase"}}>Category</label>
                <select style={inputStyle} value={form.category} onChange={e=>setForm(f=>({...f,category:e.target.value}))}>
                  {CATEGORIES.map(c => <option key={c} value={c}>{CATEGORY_ICONS[c]} {c}</option>)}
                </select>
              </div>
              <div>
                <label style={{fontSize:12,color:"#9CA3AF",display:"block",marginBottom:6,letterSpacing:"0.05em",textTransform:"uppercase"}}>Date</label>
                <input style={inputStyle} type="date" value={form.date} onChange={e=>setForm(f=>({...f,date:e.target.value}))}/>
              </div>
              <button onClick={addTransaction} style={{
                background:"linear-gradient(135deg,#F97316,#EF4444)",border:"none",borderRadius:12,
                padding:"14px 0",color:"#fff",fontFamily:"inherit",fontWeight:800,fontSize:16,
                cursor:"pointer",marginTop:8,letterSpacing:"-0.01em",
              }}>
                ➕ Add Transaction
              </button>
            </div>
          </div>
        )}

        {}
        {activeTab==="insights" && (
          <div style={{animation:"fadeSlide 0.3s ease both"}}>
            <div style={{marginBottom:28}}>
              <h1 style={{fontSize:28,fontWeight:800,letterSpacing:"-0.03em"}}>AI Insights</h1>
              <p style={{color:"#6B7280",fontSize:14,marginTop:4}}>Powered by Claude — personalized analysis of your spending</p>
            </div>

            <button onClick={getAIInsights} disabled={loadingAI} style={{
              background:loadingAI?"rgba(255,255,255,0.06)":"linear-gradient(135deg,#F97316,#A855F7)",
              border:"none",borderRadius:12,padding:"14px 28px",color:"#fff",
              fontFamily:"inherit",fontWeight:800,fontSize:15,cursor:loadingAI?"not-allowed":"pointer",
              marginBottom:28,display:"flex",alignItems:"center",gap:10,
            }}>
              {loadingAI
                ? <><span style={{display:"inline-block",width:18,height:18,border:"2px solid #fff3",borderTopColor:"#fff",borderRadius:"50%",animation:"spin 0.7s linear infinite"}}/> Analysing your spending...</>
                : "🤖 Generate AI Insights"}
            </button>

            {aiError && (
              <div style={{color:"#EF4444",fontSize:14,marginBottom:16,background:"rgba(239,68,68,0.1)",border:"1px solid rgba(239,68,68,0.2)",borderRadius:10,padding:"12px 16px"}}>
                {aiError}
              </div>
            )}

            {insights.length > 0 && (
              <div style={{display:"flex",flexDirection:"column",gap:12,marginBottom:32}}>
                <h3 style={{fontSize:13,color:"#9CA3AF",letterSpacing:"0.1em",textTransform:"uppercase",marginBottom:4}}>Your Personalized Analysis</h3>
                {insights.map((ins,i) => <InsightCard key={i} text={ins} idx={i}/>)}
              </div>
            )}

            {insights.length===0 && !loadingAI && (
              <div style={{background:"rgba(255,255,255,0.02)",border:"1px dashed rgba(255,255,255,0.1)",borderRadius:16,padding:40,textAlign:"center",color:"#6B7280"}}>
                <div style={{fontSize:48,marginBottom:12}}>🤖</div>
                <div style={{fontSize:16,fontWeight:600,marginBottom:8,color:"#9CA3AF"}}>No insights yet</div>
                <div style={{fontSize:14}}>Click the button above to get AI-powered analysis of your spending patterns.</div>
              </div>
            )}

            {}
            <div style={{background:"rgba(255,255,255,0.03)",border:"1px solid rgba(255,255,255,0.07)",borderRadius:16,padding:24}}>
              <h3 style={{fontSize:15,fontWeight:700,marginBottom:16}}>Data feeding the AI</h3>
              <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12}}>
                {pieData.map((d,i) => (
                  <div key={d.name} style={{display:"flex",alignItems:"center",justifyContent:"space-between",fontSize:14,padding:"8px 12px",background:"rgba(255,255,255,0.03)",borderRadius:8}}>
                    <span style={{color:"#9CA3AF"}}>{CATEGORY_ICONS[d.name]} {d.name}</span>
                    <span style={{fontFamily:"'DM Mono',monospace",color:COLORS[i%COLORS.length],fontWeight:600}}>{fmt(d.value)}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

      </div>
    </div>
  );
}