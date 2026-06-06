import { useState, useEffect, useCallback } from "react";

// ==================== SUPABASE CONFIG ====================
const SUPABASE_URL = "https://wkwyjookqulxfdnsltuc.supabase.co";
const SUPABASE_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Indrd3lqb29rcXVseGZkbnNsdHVjIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODA2MDUzMDQsImV4cCI6MjA5NjE4MTMwNH0.ATkmJORGjaax3ODEDJeSrzAhLSaqNNJWzAEssA_XqKg";
const HEADERS = { "Content-Type": "application/json", "apikey": SUPABASE_KEY, "Authorization": `Bearer ${SUPABASE_KEY}`, "Prefer": "return=representation" };

// ==================== API HELPERS ====================
const api = {
  get: async (table, query = "") => {
    const r = await fetch(`${SUPABASE_URL}/rest/v1/${table}?${query}&order=id.asc`, { headers: HEADERS });
    if (!r.ok) throw new Error(await r.text());
    return r.json();
  },
  post: async (table, body) => {
    const r = await fetch(`${SUPABASE_URL}/rest/v1/${table}`, { method: "POST", headers: HEADERS, body: JSON.stringify(body) });
    if (!r.ok) throw new Error(await r.text());
    return r.json();
  },
  patch: async (table, id, body) => {
    const r = await fetch(`${SUPABASE_URL}/rest/v1/${table}?id=eq.${id}`, { method: "PATCH", headers: HEADERS, body: JSON.stringify(body) });
    if (!r.ok) throw new Error(await r.text());
    return r.json();
  },
  delete: async (table, id) => {
    const r = await fetch(`${SUPABASE_URL}/rest/v1/${table}?id=eq.${id}`, { method: "DELETE", headers: HEADERS });
    if (!r.ok) throw new Error(await r.text());
  },
};

// ==================== CONSTANTS ====================
const MONTHS = ["يناير","فبراير","مارس","أبريل","مايو","يونيو","يوليو","أغسطس","سبتمبر","أكتوبر","نوفمبر","ديسمبر"];
const EXPENSE_CATEGORIES = ["رواتب","إعلانات","إيجار","برامج","إنترنت","مواصلات","أخرى"];
const DEPARTMENTS = ["التسويق","التصميم","الإنتاج","المبيعات","الإدارة","التطوير"];
const ROLES_AR = { admin: "مدير النظام", accountant: "مدير حسابات", employee: "موظف" };
const SESSION_KEY = "flowx_user_v2";

// ==================== UTILS ====================
const fmt = (n) => new Intl.NumberFormat("ar-EG").format(Math.round(n || 0)) + " ج.م";
const fmtN = (n) => new Intl.NumberFormat("ar-EG").format(n || 0);

const toSnake = (obj) => {
  const map = { nameAr: "name_ar", joinDate: "join_date", absenceDays: "absence_days", lateDays: "late_days", startDate: "start_date", endDate: "end_date", monthlyValue: "monthly_value", paidAmount: "paid_amount", commissionRate: "commission_rate", clientId: "client_id", dueDate: "due_date" };
  const out = {};
  for (const k in obj) out[map[k] || k] = obj[k];
  return out;
};

const toCamel = (obj) => {
  if (!obj) return obj;
  const map = { name_ar: "nameAr", join_date: "joinDate", absence_days: "absenceDays", late_days: "lateDays", start_date: "startDate", end_date: "endDate", monthly_value: "monthlyValue", paid_amount: "paidAmount", commission_rate: "commissionRate", client_id: "clientId", due_date: "dueDate", created_at: "createdAt" };
  const out = {};
  for (const k in obj) out[map[k] || k] = obj[k];
  return out;
};

const calcSalary = (emp) => {
  const daily = (emp.salary || 0) / 30;
  const absenceDeduct = (emp.absenceDays || 0) * daily;
  const lateDeduct = (emp.lateDays || 0) * (daily / 8) * 2;
  const net = (emp.salary || 0) + (emp.bonus || 0) - absenceDeduct - lateDeduct - (emp.advances || 0);
  return { gross: emp.salary || 0, bonus: emp.bonus || 0, absenceDeduct, lateDeduct, advances: emp.advances || 0, net: Math.max(0, net) };
};

// ==================== STYLES ====================
const css = `
  @import url('https://fonts.googleapis.com/css2?family=Cairo:wght@300;400;500;600;700;800;900&family=Tajawal:wght@300;400;500;700;800&display=swap');
  *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
  :root {
    --bg:#0a0c14; --surface:#111420; --surface2:#171b2e; --surface3:#1e2340;
    --border:rgba(255,255,255,0.06); --border2:rgba(255,255,255,0.12);
    --accent:#5b6ef5; --accent2:#7c3aed; --accent3:#06b6d4;
    --gold:#f59e0b; --green:#10b981; --red:#ef4444; --orange:#f97316;
    --text:#f1f5f9; --text2:#94a3b8; --text3:#64748b;
    --gradient:linear-gradient(135deg,#5b6ef5 0%,#7c3aed 50%,#06b6d4 100%);
    --radius:16px; --radius-sm:10px;
  }
  html{direction:rtl;}
  body{font-family:'Cairo',sans-serif;background:var(--bg);color:var(--text);min-height:100vh;}
  ::-webkit-scrollbar{width:6px;} ::-webkit-scrollbar-track{background:var(--surface);} ::-webkit-scrollbar-thumb{background:var(--accent);border-radius:3px;}
  .app{display:flex;min-height:100vh;}
  .sidebar{width:260px;background:var(--surface);border-left:1px solid var(--border);display:flex;flex-direction:column;position:fixed;height:100vh;overflow-y:auto;z-index:100;}
  .main{margin-right:260px;flex:1;min-height:100vh;}
  .content{padding:28px;}
  .logo{padding:22px 20px;border-bottom:1px solid var(--border);}
  .logo-inner{display:flex;align-items:center;gap:12px;}
  .logo-icon{width:44px;height:44px;background:var(--gradient);border-radius:12px;display:flex;align-items:center;justify-content:center;font-size:20px;font-weight:900;color:white;}
  .logo-text{font-family:'Tajawal',sans-serif;font-weight:800;font-size:20px;background:var(--gradient);-webkit-background-clip:text;-webkit-text-fill-color:transparent;}
  .logo-sub{font-size:11px;color:var(--text3);margin-top:2px;}
  .nav{padding:16px 12px;flex:1;}
  .nav-label{font-size:10px;font-weight:700;color:var(--text3);text-transform:uppercase;letter-spacing:1px;padding:8px 12px 4px;}
  .nav-item{display:flex;align-items:center;gap:12px;padding:11px 14px;border-radius:var(--radius-sm);cursor:pointer;transition:all 0.2s;color:var(--text2);font-size:14px;font-weight:500;border:1px solid transparent;margin-bottom:2px;}
  .nav-item:hover{background:var(--surface2);color:var(--text);}
  .nav-item.active{background:linear-gradient(135deg,rgba(91,110,245,0.2),rgba(124,58,237,0.1));border-color:rgba(91,110,245,0.3);color:var(--accent);}
  .nav-icon{font-size:18px;width:22px;text-align:center;}
  .user-bar{padding:16px 20px;border-top:1px solid var(--border);}
  .user-info{display:flex;align-items:center;gap:10px;}
  .user-avatar{width:36px;height:36px;background:var(--gradient);border-radius:50%;display:flex;align-items:center;justify-content:center;font-weight:700;font-size:14px;flex-shrink:0;}
  .user-name{font-size:13px;font-weight:600;}
  .user-role{font-size:11px;color:var(--text3);}
  .header{padding:18px 28px;background:var(--surface);border-bottom:1px solid var(--border);display:flex;align-items:center;justify-content:space-between;position:sticky;top:0;z-index:50;}
  .page-title{font-family:'Tajawal',sans-serif;font-size:22px;font-weight:800;}
  .page-sub{font-size:13px;color:var(--text3);margin-top:2px;}
  .header-actions{display:flex;gap:10px;align-items:center;}
  .btn{display:inline-flex;align-items:center;gap:8px;padding:10px 18px;border-radius:var(--radius-sm);font-family:'Cairo',sans-serif;font-size:13px;font-weight:600;cursor:pointer;transition:all 0.2s;border:none;}
  .btn:disabled{opacity:0.5;cursor:not-allowed;}
  .btn-primary{background:var(--gradient);color:white;}
  .btn-primary:hover:not(:disabled){opacity:0.9;transform:translateY(-1px);box-shadow:0 8px 25px rgba(91,110,245,0.4);}
  .btn-ghost{background:var(--surface2);color:var(--text2);border:1px solid var(--border2);}
  .btn-ghost:hover:not(:disabled){background:var(--surface3);color:var(--text);}
  .btn-danger{background:rgba(239,68,68,0.15);color:var(--red);border:1px solid rgba(239,68,68,0.3);}
  .btn-danger:hover:not(:disabled){background:rgba(239,68,68,0.25);}
  .btn-success{background:rgba(16,185,129,0.15);color:var(--green);border:1px solid rgba(16,185,129,0.3);}
  .btn-sm{padding:7px 12px;font-size:12px;}
  .card{background:var(--surface);border:1px solid var(--border);border-radius:var(--radius);padding:22px;}
  .card-header{display:flex;align-items:center;justify-content:space-between;margin-bottom:18px;}
  .card-title{font-size:15px;font-weight:700;display:flex;align-items:center;gap:10px;}
  .stats-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:14px;margin-bottom:24px;}
  .stat-card{background:var(--surface);border:1px solid var(--border);border-radius:var(--radius);padding:20px;position:relative;overflow:hidden;transition:transform 0.2s;}
  .stat-card:hover{transform:translateY(-2px);}
  .stat-card::before{content:'';position:absolute;top:0;right:0;width:4px;height:100%;}
  .stat-card.blue::before{background:var(--accent);}
  .stat-card.purple::before{background:var(--accent2);}
  .stat-card.cyan::before{background:var(--accent3);}
  .stat-card.gold::before{background:var(--gold);}
  .stat-card.green::before{background:var(--green);}
  .stat-card.red::before{background:var(--red);}
  .stat-icon{font-size:26px;margin-bottom:10px;}
  .stat-label{font-size:11px;color:var(--text3);font-weight:600;text-transform:uppercase;letter-spacing:0.5px;}
  .stat-value{font-family:'Tajawal',sans-serif;font-size:24px;font-weight:800;margin:4px 0;}
  .stat-value.blue{color:var(--accent);}  .stat-value.purple{color:var(--accent2);}
  .stat-value.cyan{color:var(--accent3);}  .stat-value.gold{color:var(--gold);}
  .stat-value.green{color:var(--green);}  .stat-value.red{color:var(--red);}
  .stat-sub{font-size:11px;color:var(--text3);}
  .grid-2{display:grid;grid-template-columns:1fr 1fr;gap:18px;}
  .table-wrap{overflow-x:auto;border-radius:var(--radius-sm);}
  table{width:100%;border-collapse:collapse;}
  th{background:var(--surface2);padding:11px 14px;text-align:right;font-size:11px;font-weight:700;color:var(--text3);text-transform:uppercase;letter-spacing:0.5px;white-space:nowrap;}
  td{padding:12px 14px;border-top:1px solid var(--border);font-size:13px;vertical-align:middle;}
  tr:hover td{background:rgba(255,255,255,0.02);}
  .td-actions{display:flex;gap:6px;}
  .badge{display:inline-flex;align-items:center;gap:4px;padding:3px 10px;border-radius:20px;font-size:11px;font-weight:700;}
  .badge-green{background:rgba(16,185,129,0.15);color:var(--green);border:1px solid rgba(16,185,129,0.3);}
  .badge-red{background:rgba(239,68,68,0.15);color:var(--red);border:1px solid rgba(239,68,68,0.3);}
  .badge-gold{background:rgba(245,158,11,0.15);color:var(--gold);border:1px solid rgba(245,158,11,0.3);}
  .badge-blue{background:rgba(91,110,245,0.15);color:var(--accent);border:1px solid rgba(91,110,245,0.3);}
  .badge-gray{background:rgba(100,116,139,0.15);color:var(--text3);border:1px solid rgba(100,116,139,0.3);}
  .form-grid{display:grid;grid-template-columns:1fr 1fr;gap:14px;}
  .form-group{display:flex;flex-direction:column;gap:5px;}
  .form-group.full{grid-column:1/-1;}
  .form-label{font-size:12px;font-weight:700;color:var(--text2);}
  .form-input,.form-select,.form-textarea{background:var(--surface2);border:1px solid var(--border2);border-radius:var(--radius-sm);padding:10px 13px;color:var(--text);font-family:'Cairo',sans-serif;font-size:13px;transition:border 0.2s;outline:none;width:100%;}
  .form-input:focus,.form-select:focus,.form-textarea:focus{border-color:var(--accent);box-shadow:0 0 0 3px rgba(91,110,245,0.15);}
  .form-select option{background:var(--surface2);}
  .form-textarea{resize:vertical;min-height:80px;}
  .modal-overlay{position:fixed;inset:0;background:rgba(0,0,0,0.8);backdrop-filter:blur(8px);z-index:200;display:flex;align-items:center;justify-content:center;padding:20px;}
  .modal{background:var(--surface);border:1px solid var(--border2);border-radius:var(--radius);padding:28px;width:100%;max-width:640px;max-height:90vh;overflow-y:auto;animation:modalIn 0.25s ease;}
  @keyframes modalIn{from{opacity:0;transform:scale(0.95) translateY(20px);}to{opacity:1;transform:scale(1) translateY(0);}}
  .modal-title{font-family:'Tajawal',sans-serif;font-size:19px;font-weight:800;margin-bottom:22px;display:flex;align-items:center;gap:10px;}
  .modal-actions{display:flex;gap:10px;justify-content:flex-end;margin-top:22px;}
  .chart-bar-wrap{display:flex;flex-direction:column;gap:12px;}
  .chart-bar-row{display:flex;align-items:center;gap:10px;}
  .chart-bar-label{font-size:12px;color:var(--text2);width:130px;flex-shrink:0;}
  .chart-bar-track{flex:1;background:var(--surface2);border-radius:4px;height:8px;overflow:hidden;}
  .chart-bar-fill{height:100%;border-radius:4px;transition:width 1s ease;}
  .chart-bar-value{font-size:11px;font-weight:700;width:90px;flex-shrink:0;text-align:left;}
  .service-tag{display:inline-flex;align-items:center;gap:4px;padding:2px 8px;border-radius:20px;font-size:11px;background:rgba(91,110,245,0.1);border:1px solid rgba(91,110,245,0.2);color:var(--accent);margin:2px;}
  .salary-card{background:var(--surface2);border-radius:var(--radius-sm);padding:16px;border:1px solid var(--border);}
  .salary-row{display:flex;justify-content:space-between;align-items:center;padding:8px 0;border-bottom:1px solid var(--border);}
  .salary-row:last-child{border:none;font-weight:700;}
  .salary-plus{color:var(--green);}  .salary-minus{color:var(--red);}
  .search-bar{position:relative;}
  .search-input{padding-right:36px;}
  .search-icon{position:absolute;right:11px;top:50%;transform:translateY(-50%);color:var(--text3);font-size:14px;}
  .divider{height:1px;background:var(--border);margin:16px 0;}
  .empty-state{text-align:center;padding:50px 20px;color:var(--text3);}
  .empty-icon{font-size:44px;margin-bottom:14px;}
  .empty-text{font-size:15px;font-weight:600;margin-bottom:6px;}
  .loading-screen{display:flex;flex-direction:column;align-items:center;justify-content:center;min-height:300px;gap:16px;color:var(--text3);}
  .spinner{width:40px;height:40px;border:3px solid var(--border2);border-top-color:var(--accent);border-radius:50%;animation:spin 0.8s linear infinite;}
  @keyframes spin{to{transform:rotate(360deg);}}
  .toast{position:fixed;bottom:24px;left:50%;transform:translateX(-50%);background:var(--surface3);border:1px solid var(--border2);color:var(--text);padding:10px 22px;border-radius:30px;font-size:13px;font-weight:600;z-index:999;animation:toastIn 0.3s ease;display:flex;align-items:center;gap:8px;box-shadow:0 8px 32px rgba(0,0,0,0.4);}
  @keyframes toastIn{from{opacity:0;transform:translateX(-50%) translateY(20px);}to{opacity:1;transform:translateX(-50%) translateY(0);}}
  .login-page{min-height:100vh;display:flex;align-items:center;justify-content:center;background:var(--bg);position:relative;overflow:hidden;}
  .login-bg{position:absolute;inset:0;background:radial-gradient(ellipse at 30% 50%,rgba(91,110,245,0.15) 0%,transparent 60%),radial-gradient(ellipse at 70% 20%,rgba(124,58,237,0.1) 0%,transparent 50%);}
  .login-card{background:var(--surface);border:1px solid var(--border2);border-radius:24px;padding:44px 36px;width:100%;max-width:410px;position:relative;z-index:1;}
  .login-logo{text-align:center;margin-bottom:36px;}
  .login-logo-icon{width:68px;height:68px;background:var(--gradient);border-radius:20px;display:flex;align-items:center;justify-content:center;font-size:30px;font-weight:900;color:white;margin:0 auto 14px;box-shadow:0 20px 40px rgba(91,110,245,0.4);}
  .login-title{font-family:'Tajawal',sans-serif;font-size:26px;font-weight:900;background:var(--gradient);-webkit-background-clip:text;-webkit-text-fill-color:transparent;}
  .login-sub{color:var(--text3);font-size:13px;margin-top:4px;}
  .login-form{display:flex;flex-direction:column;gap:14px;}
  .login-error{background:rgba(239,68,68,0.1);border:1px solid rgba(239,68,68,0.3);color:var(--red);padding:11px;border-radius:var(--radius-sm);font-size:13px;text-align:center;}
`;

// ==================== TOAST ====================
function Toast({ msg, color = "var(--green)" }) {
  return <div className="toast" style={{ borderColor: color }}><span style={{ color }}>{msg}</span></div>;
}

// ==================== STAT CARD ====================
function StatCard({ icon, label, value, sub, color = "blue" }) {
  return (
    <div className={`stat-card ${color}`}>
      <div className="stat-icon">{icon}</div>
      <div className="stat-label">{label}</div>
      <div className={`stat-value ${color}`}>{value}</div>
      {sub && <div className="stat-sub">{sub}</div>}
    </div>
  );
}

// ==================== MODAL ====================
function Modal({ title, onClose, children, wide }) {
  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal" style={wide ? { maxWidth: 780 } : {}}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 20 }}>
          <div className="modal-title">{title}</div>
          <button className="btn btn-ghost btn-sm" onClick={onClose}>✕</button>
        </div>
        {children}
      </div>
    </div>
  );
}

// ==================== DASHBOARD ====================
function Dashboard({ employees, clients, expenses, revenues, services }) {
  const totalRevenue = revenues.reduce((s, r) => s + (r.amount || 0), 0);
  const totalExpenses = expenses.reduce((s, e) => s + (e.amount || 0), 0);
  const totalSalaries = employees.reduce((s, e) => s + calcSalary(e).net, 0);
  const netProfit = totalRevenue - totalExpenses - totalSalaries;

  const lateClients = clients.filter(c => {
    if (!c.startDate) return false;
    const months = Math.max(0, Math.floor((Date.now() - new Date(c.startDate)) / (1000*60*60*24*30)));
    return c.paidAmount < months * c.monthlyValue;
  });

  const serviceUsage = services.map(s => ({
    ...s,
    count: clients.filter(c => (c.services || []).includes(s.id)).length
  })).sort((a, b) => b.count - a.count).slice(0, 6);
  const maxUsage = Math.max(...serviceUsage.map(s => s.count), 1);

  const monthlyData = MONTHS.slice(0, 6).map((m, i) => ({
    month: m,
    rev: revenues.filter(r => r.month === i + 1).reduce((s, r) => s + r.amount, 0),
    exp: expenses.filter(e => e.month === i + 1).reduce((s, e) => s + e.amount, 0),
  }));
  const maxVal = Math.max(...monthlyData.map(m => Math.max(m.rev, m.exp)), 1);

  return (
    <div>
      <div className="stats-grid">
        <StatCard icon="💰" label="إجمالي الإيرادات" value={fmt(totalRevenue)} color="green" />
        <StatCard icon="💸" label="إجمالي المصروفات" value={fmt(totalExpenses + totalSalaries)} sub="شامل الرواتب" color="red" />
        <StatCard icon="📈" label="صافي الربح" value={fmt(netProfit)} sub={netProfit >= 0 ? "✅ ربح" : "⚠️ خسارة"} color={netProfit >= 0 ? "blue" : "red"} />
        <StatCard icon="🏢" label="العملاء" value={fmtN(clients.length)} sub={`${clients.filter(c => c.status === "active").length} نشط`} color="cyan" />
        <StatCard icon="👨‍💼" label="الموظفون" value={fmtN(employees.length)} color="purple" />
        <StatCard icon="⚠️" label="تأخير في الدفع" value={fmtN(lateClients.length)} sub="عميل متأخر" color="gold" />
      </div>

      <div className="grid-2" style={{ marginBottom: 18 }}>
        <div className="card">
          <div className="card-header"><div className="card-title">📊 الإيرادات مقابل المصروفات</div></div>
          <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            {monthlyData.map(m => (
              <div key={m.month}>
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 5, fontSize: 12 }}>
                  <span style={{ color: "var(--text2)" }}>{m.month}</span>
                  <span style={{ color: "var(--text3)", fontSize: 11 }}>{fmt(m.rev)}</span>
                </div>
                <div style={{ background: "var(--surface2)", borderRadius: 4, height: 9, marginBottom: 3, overflow: "hidden" }}>
                  <div style={{ width: `${(m.rev / maxVal) * 100}%`, height: "100%", background: "var(--green)", borderRadius: 4 }} />
                </div>
                <div style={{ background: "var(--surface2)", borderRadius: 4, height: 5, overflow: "hidden" }}>
                  <div style={{ width: `${(m.exp / maxVal) * 100}%`, height: "100%", background: "var(--red)", borderRadius: 4 }} />
                </div>
              </div>
            ))}
            <div style={{ display: "flex", gap: 14, fontSize: 11, color: "var(--text3)", marginTop: 4 }}>
              <span style={{ display: "flex", alignItems: "center", gap: 5 }}><span style={{ width: 10, height: 10, background: "var(--green)", borderRadius: 2, display: "inline-block" }} />إيرادات</span>
              <span style={{ display: "flex", alignItems: "center", gap: 5 }}><span style={{ width: 10, height: 10, background: "var(--red)", borderRadius: 2, display: "inline-block" }} />مصروفات</span>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="card-header"><div className="card-title">🏆 أكثر الخدمات مبيعًا</div></div>
          <div className="chart-bar-wrap">
            {serviceUsage.map((s, i) => (
              <div key={s.id} className="chart-bar-row">
                <span className="chart-bar-label">{s.icon} {s.nameAr || s.name_ar}</span>
                <div className="chart-bar-track">
                  <div className="chart-bar-fill" style={{ width: `${(s.count / maxUsage) * 100}%`, background: `hsl(${220 + i * 30},70%,60%)` }} />
                </div>
                <span className="chart-bar-value" style={{ color: "var(--text2)" }}>{s.count} عملاء</span>
              </div>
            ))}
            {serviceUsage.length === 0 && <div style={{ color: "var(--text3)", fontSize: 13, textAlign: "center", padding: 20 }}>لا توجد بيانات بعد</div>}
          </div>
        </div>
      </div>

      {lateClients.length > 0 && (
        <div className="card">
          <div className="card-header"><div className="card-title">⚠️ العملاء المتأخرون في الدفع</div></div>
          <div className="table-wrap">
            <table>
              <thead><tr><th>العميل</th><th>القيمة الشهرية</th><th>المدفوع</th><th>المتأخر</th></tr></thead>
              <tbody>
                {lateClients.map(c => {
                  const months = Math.max(1, Math.floor((Date.now() - new Date(c.startDate)) / (1000*60*60*24*30)));
                  const late = months * c.monthlyValue - c.paidAmount;
                  return (
                    <tr key={c.id}>
                      <td><b>{c.name}</b></td>
                      <td>{fmt(c.monthlyValue)}</td>
                      <td style={{ color: "var(--green)" }}>{fmt(c.paidAmount)}</td>
                      <td><span className="badge badge-red">{fmt(late)}</span></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

// ==================== EMPLOYEES ====================
function Employees({ employees, setEmployees, services, showToast, userRole }) {
  const [modal, setModal] = useState(null);
  const [salaryModal, setSalaryModal] = useState(null);
  const [form, setForm] = useState({});
  const [search, setSearch] = useState("");
  const [saving, setSaving] = useState(false);
  const canEdit = userRole === "admin" || userRole === "accountant";

  const openAdd = () => { setForm({ name: "", role: "", department: DEPARTMENTS[0], salary: "", advances: 0, absenceDays: 0, lateDays: 0, bonus: 0, joinDate: new Date().toISOString().split("T")[0], status: "active" }); setModal("add"); };
  const openEdit = (emp) => { setForm({ ...emp }); setModal("edit"); };

  const save = async () => {
    if (!form.name || !form.salary) return;
    setSaving(true);
    try {
      const payload = { name: form.name, role: form.role, department: form.department, salary: +form.salary, bonus: +form.bonus || 0, advances: +form.advances || 0, absence_days: +form.absenceDays || 0, late_days: +form.lateDays || 0, join_date: form.joinDate || null, status: form.status || "active" };
      if (modal === "add") {
        const [res] = await api.post("employees", payload);
        setEmployees(prev => [...prev, toCamel(res)]);
        showToast("✅ تم إضافة الموظف");
      } else {
        await api.patch("employees", form.id, payload);
        setEmployees(prev => prev.map(e => e.id === form.id ? { ...e, ...toCamel(payload), id: form.id } : e));
        showToast("✅ تم تحديث بيانات الموظف");
      }
      setModal(null);
    } catch (e) { showToast("❌ حدث خطأ: " + e.message, "var(--red)"); }
    setSaving(false);
  };

  const del = async (id) => {
    if (!confirm("هل أنت متأكد من حذف الموظف؟")) return;
    try {
      await api.delete("employees", id);
      setEmployees(prev => prev.filter(e => e.id !== id));
      showToast("🗑️ تم حذف الموظف");
    } catch (e) { showToast("❌ خطأ في الحذف", "var(--red)"); }
  };

  const filtered = employees.filter(e => (e.name || "").includes(search) || (e.role || "").includes(search));
  const totalNet = filtered.reduce((s, e) => s + calcSalary(e).net, 0);

  return (
    <div>
      <div className="stats-grid" style={{ gridTemplateColumns: "repeat(4,1fr)" }}>
        <StatCard icon="👨‍💼" label="إجمالي الموظفين" value={fmtN(employees.length)} color="blue" />
        <StatCard icon="💰" label="إجمالي الرواتب" value={fmt(totalNet)} color="purple" />
        <StatCard icon="🎁" label="إجمالي المكافآت" value={fmt(employees.reduce((s, e) => s + (e.bonus || 0), 0))} color="gold" />
        <StatCard icon="💸" label="إجمالي السلف" value={fmt(employees.reduce((s, e) => s + (e.advances || 0), 0))} color="red" />
      </div>
      <div className="card">
        <div className="card-header">
          <div className="card-title">👨‍💼 إدارة الموظفين</div>
          <div style={{ display: "flex", gap: 10 }}>
            <div className="search-bar"><span className="search-icon">🔍</span><input className="form-input search-input" placeholder="بحث..." value={search} onChange={e => setSearch(e.target.value)} style={{ width: 180 }} /></div>
            {canEdit && <button className="btn btn-primary" onClick={openAdd}>+ إضافة موظف</button>}
          </div>
        </div>
        <div className="table-wrap">
          <table>
            <thead><tr><th>#</th><th>الاسم</th><th>الوظيفة</th><th>القسم</th><th>الراتب الأساسي</th><th>صافي الراتب</th><th>الحالة</th><th>إجراءات</th></tr></thead>
            <tbody>
              {filtered.map((emp, i) => {
                const s = calcSalary(emp);
                return (
                  <tr key={emp.id}>
                    <td style={{ color: "var(--text3)" }}>{i + 1}</td>
                    <td><b>{emp.name}</b><br /><span style={{ fontSize: 11, color: "var(--text3)" }}>{emp.joinDate}</span></td>
                    <td>{emp.role}</td>
                    <td><span className="badge badge-blue">{emp.department}</span></td>
                    <td>{fmt(emp.salary)}</td>
                    <td style={{ color: "var(--green)", fontWeight: 700 }}>{fmt(s.net)}</td>
                    <td><span className={`badge ${emp.status === "active" ? "badge-green" : "badge-gray"}`}>{emp.status === "active" ? "نشط" : "غير نشط"}</span></td>
                    <td><div className="td-actions">
                      <button className="btn btn-ghost btn-sm" onClick={() => setSalaryModal(emp)}>📋</button>
                      {canEdit && <><button className="btn btn-ghost btn-sm" onClick={() => openEdit(emp)}>✏️</button><button className="btn btn-danger btn-sm" onClick={() => del(emp.id)}>🗑️</button></>}
                    </div></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {filtered.length === 0 && <div className="empty-state"><div className="empty-icon">👨‍💼</div><div className="empty-text">لا يوجد موظفون</div></div>}
        </div>
      </div>

      {modal && (
        <Modal title={modal === "add" ? "➕ إضافة موظف جديد" : "✏️ تعديل بيانات الموظف"} onClose={() => setModal(null)}>
          <div className="form-grid">
            <div className="form-group full"><div className="form-label">الاسم الكامل *</div><input className="form-input" value={form.name || ""} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} /></div>
            <div className="form-group"><div className="form-label">المسمى الوظيفي</div><input className="form-input" value={form.role || ""} onChange={e => setForm(f => ({ ...f, role: e.target.value }))} /></div>
            <div className="form-group"><div className="form-label">القسم</div><select className="form-select" value={form.department || ""} onChange={e => setForm(f => ({ ...f, department: e.target.value }))}>{DEPARTMENTS.map(d => <option key={d}>{d}</option>)}</select></div>
            <div className="form-group"><div className="form-label">الراتب الأساسي *</div><input className="form-input" type="number" value={form.salary || ""} onChange={e => setForm(f => ({ ...f, salary: e.target.value }))} /></div>
            <div className="form-group"><div className="form-label">تاريخ الالتحاق</div><input className="form-input" type="date" value={form.joinDate || ""} onChange={e => setForm(f => ({ ...f, joinDate: e.target.value }))} /></div>
            <div className="form-group"><div className="form-label">المكافأة هذا الشهر</div><input className="form-input" type="number" value={form.bonus || 0} onChange={e => setForm(f => ({ ...f, bonus: e.target.value }))} /></div>
            <div className="form-group"><div className="form-label">السلف</div><input className="form-input" type="number" value={form.advances || 0} onChange={e => setForm(f => ({ ...f, advances: e.target.value }))} /></div>
            <div className="form-group"><div className="form-label">أيام الغياب</div><input className="form-input" type="number" value={form.absenceDays || 0} onChange={e => setForm(f => ({ ...f, absenceDays: e.target.value }))} /></div>
            <div className="form-group"><div className="form-label">أيام التأخير</div><input className="form-input" type="number" value={form.lateDays || 0} onChange={e => setForm(f => ({ ...f, lateDays: e.target.value }))} /></div>
            <div className="form-group"><div className="form-label">الحالة</div><select className="form-select" value={form.status || "active"} onChange={e => setForm(f => ({ ...f, status: e.target.value }))}><option value="active">نشط</option><option value="inactive">غير نشط</option></select></div>
          </div>
          <div className="modal-actions"><button className="btn btn-ghost" onClick={() => setModal(null)}>إلغاء</button><button className="btn btn-primary" onClick={save} disabled={saving}>{saving ? "جاري الحفظ..." : "حفظ"}</button></div>
        </Modal>
      )}

      {salaryModal && (() => {
        const s = calcSalary(salaryModal);
        return (
          <Modal title={`📋 تقرير راتب: ${salaryModal.name}`} onClose={() => setSalaryModal(null)}>
            <div className="salary-card">
              <div className="salary-row"><span>الراتب الأساسي</span><span className="salary-plus">{fmt(s.gross)}</span></div>
              <div className="salary-row"><span>🎁 المكافآت</span><span className="salary-plus">+ {fmt(s.bonus)}</span></div>
              <div className="salary-row"><span>❌ خصم الغياب ({salaryModal.absenceDays} يوم)</span><span className="salary-minus">- {fmt(s.absenceDeduct)}</span></div>
              <div className="salary-row"><span>⏰ خصم التأخير ({salaryModal.lateDays} يوم)</span><span className="salary-minus">- {fmt(s.lateDeduct)}</span></div>
              <div className="salary-row"><span>💸 السلف</span><span className="salary-minus">- {fmt(s.advances)}</span></div>
              <div className="divider" />
              <div className="salary-row" style={{ fontSize: 17 }}><span>💵 صافي الراتب</span><span style={{ color: "var(--green)", fontWeight: 800 }}>{fmt(s.net)}</span></div>
            </div>
            <div className="modal-actions"><button className="btn btn-ghost" onClick={() => setSalaryModal(null)}>إغلاق</button><button className="btn btn-primary" onClick={() => window.print()}>🖨️ طباعة</button></div>
          </Modal>
        );
      })()}
    </div>
  );
}

// ==================== CLIENTS ====================
function Clients({ clients, setClients, services, showToast, userRole }) {
  const [modal, setModal] = useState(null);
  const [form, setForm] = useState({});
  const [search, setSearch] = useState("");
  const [viewClient, setViewClient] = useState(null);
  const [saving, setSaving] = useState(false);
  const canEdit = userRole === "admin" || userRole === "accountant";

  const autoCalc = (svs) => (svs || []).reduce((s, id) => s + (services.find(sv => sv.id === id)?.price || 0), 0);
  const toggleSvc = (id) => setForm(f => ({ ...f, services: (f.services || []).includes(id) ? f.services.filter(s => s !== id) : [...(f.services || []), id] }));

  const save = async () => {
    if (!form.name) return;
    setSaving(true);
    try {
      const monthly = (form.services || []).length > 0 ? autoCalc(form.services) : +form.monthlyValue || 0;
      const payload = { name: form.name, contact: form.contact || "", email: form.email || "", services: form.services || [], start_date: form.startDate || null, end_date: form.endDate || null, monthly_value: monthly, paid_amount: +form.paidAmount || 0, commission_rate: +form.commissionRate || 0, status: form.status || "active" };
      if (modal === "add") {
        const [res] = await api.post("clients", payload);
        setClients(prev => [...prev, toCamel(res)]);
        showToast("✅ تم إضافة العميل");
      } else {
        await api.patch("clients", form.id, payload);
        setClients(prev => prev.map(c => c.id === form.id ? { ...toCamel(payload), id: form.id } : c));
        showToast("✅ تم تحديث بيانات العميل");
      }
      setModal(null);
    } catch (e) { showToast("❌ خطأ: " + e.message, "var(--red)"); }
    setSaving(false);
  };

  const del = async (id) => {
    if (!confirm("حذف العميل؟")) return;
    try { await api.delete("clients", id); setClients(prev => prev.filter(c => c.id !== id)); showToast("🗑️ تم حذف العميل"); }
    catch (e) { showToast("❌ خطأ في الحذف", "var(--red)"); }
  };

  const filtered = clients.filter(c => (c.name || "").includes(search) || (c.email || "").includes(search));

  return (
    <div>
      <div className="stats-grid" style={{ gridTemplateColumns: "repeat(4,1fr)" }}>
        <StatCard icon="🏢" label="إجمالي العملاء" value={fmtN(clients.length)} color="blue" />
        <StatCard icon="✅" label="نشطون" value={fmtN(clients.filter(c => c.status === "active").length)} color="green" />
        <StatCard icon="💰" label="المدفوع" value={fmt(clients.reduce((s, c) => s + (c.paidAmount || 0), 0))} color="cyan" />
        <StatCard icon="📅" label="إيرادات متوقعة" value={fmt(clients.reduce((s, c) => s + (c.monthlyValue || 0), 0))} sub="شهرياً" color="purple" />
      </div>
      <div className="card">
        <div className="card-header">
          <div className="card-title">🏢 إدارة العملاء</div>
          <div style={{ display: "flex", gap: 10 }}>
            <div className="search-bar"><span className="search-icon">🔍</span><input className="form-input search-input" placeholder="بحث..." value={search} onChange={e => setSearch(e.target.value)} style={{ width: 180 }} /></div>
            {canEdit && <button className="btn btn-primary" onClick={() => { setForm({ name: "", contact: "", email: "", services: [], startDate: "", endDate: "", monthlyValue: "", paidAmount: 0, commissionRate: 0, status: "active" }); setModal("add"); }}>+ إضافة عميل</button>}
          </div>
        </div>
        <div className="table-wrap">
          <table>
            <thead><tr><th>العميل</th><th>الخدمات</th><th>القيمة الشهرية</th><th>المدفوع</th><th>حالة الدفع</th><th>الحالة</th><th>إجراءات</th></tr></thead>
            <tbody>
              {filtered.map(c => {
                const months = c.startDate ? Math.max(1, Math.floor((Date.now() - new Date(c.startDate)) / (1000*60*60*24*30))) : 0;
                const late = months * (c.monthlyValue || 0) - (c.paidAmount || 0);
                return (
                  <tr key={c.id}>
                    <td><b>{c.name}</b><br /><span style={{ fontSize: 11, color: "var(--text3)" }}>{c.email}</span></td>
                    <td style={{ maxWidth: 180 }}>{(c.services || []).map(id => { const sv = services.find(s => s.id === id); return sv ? <span key={id} className="service-tag">{sv.icon}</span> : null; })}</td>
                    <td style={{ fontWeight: 700 }}>{fmt(c.monthlyValue)}</td>
                    <td style={{ color: "var(--green)" }}>{fmt(c.paidAmount)}</td>
                    <td>{late > 0 ? <span className="badge badge-red">متأخر {fmt(late)}</span> : <span className="badge badge-green">محدّث</span>}</td>
                    <td><span className={`badge ${c.status === "active" ? "badge-green" : "badge-gray"}`}>{c.status === "active" ? "نشط" : "منتهي"}</span></td>
                    <td><div className="td-actions">
                      <button className="btn btn-ghost btn-sm" onClick={() => setViewClient(c)}>👁️</button>
                      {canEdit && <><button className="btn btn-ghost btn-sm" onClick={() => { setForm({ ...c }); setModal("edit"); }}>✏️</button><button className="btn btn-danger btn-sm" onClick={() => del(c.id)}>🗑️</button></>}
                    </div></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {filtered.length === 0 && <div className="empty-state"><div className="empty-icon">🏢</div><div className="empty-text">لا يوجد عملاء</div></div>}
        </div>
      </div>

      {modal && (
        <Modal title={modal === "add" ? "➕ إضافة عميل" : "✏️ تعديل بيانات العميل"} onClose={() => setModal(null)} wide>
          <div className="form-grid">
            <div className="form-group full"><div className="form-label">اسم العميل / الشركة *</div><input className="form-input" value={form.name || ""} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} /></div>
            <div className="form-group"><div className="form-label">رقم التواصل</div><input className="form-input" value={form.contact || ""} onChange={e => setForm(f => ({ ...f, contact: e.target.value }))} /></div>
            <div className="form-group"><div className="form-label">البريد الإلكتروني</div><input className="form-input" value={form.email || ""} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} /></div>
            <div className="form-group"><div className="form-label">تاريخ بداية التعاقد</div><input className="form-input" type="date" value={form.startDate || ""} onChange={e => setForm(f => ({ ...f, startDate: e.target.value }))} /></div>
            <div className="form-group"><div className="form-label">تاريخ نهاية التعاقد</div><input className="form-input" type="date" value={form.endDate || ""} onChange={e => setForm(f => ({ ...f, endDate: e.target.value }))} /></div>
            <div className="form-group full">
              <div className="form-label">الخدمات المشتركة</div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 7, marginTop: 6 }}>
                {services.map(s => {
                  const active = (form.services || []).includes(s.id);
                  return <button key={s.id} onClick={() => toggleSvc(s.id)} className="btn btn-sm" style={{ background: active ? "var(--gradient)" : "var(--surface2)", color: active ? "white" : "var(--text2)", border: `1px solid ${active ? "transparent" : "var(--border2)"}` }}>{s.icon} {s.nameAr || s.name_ar}</button>;
                })}
              </div>
              {(form.services || []).length > 0 && <div style={{ marginTop: 10, padding: "9px 13px", background: "var(--surface2)", borderRadius: 8, fontSize: 13 }}>إجمالي الخدمات: <b style={{ color: "var(--green)" }}>{fmt(autoCalc(form.services))}</b></div>}
            </div>
            <div className="form-group"><div className="form-label">القيمة الشهرية يدوياً</div><input className="form-input" type="number" value={form.monthlyValue || ""} onChange={e => setForm(f => ({ ...f, monthlyValue: e.target.value }))} placeholder="أو يُحسب تلقائياً" /></div>
            <div className="form-group"><div className="form-label">المبلغ المدفوع حتى الآن</div><input className="form-input" type="number" value={form.paidAmount || 0} onChange={e => setForm(f => ({ ...f, paidAmount: e.target.value }))} /></div>
            <div className="form-group"><div className="form-label">نسبة عمولة الشركة (%)</div><input className="form-input" type="number" value={form.commissionRate || 0} onChange={e => setForm(f => ({ ...f, commissionRate: e.target.value }))} /></div>
            <div className="form-group"><div className="form-label">الحالة</div><select className="form-select" value={form.status || "active"} onChange={e => setForm(f => ({ ...f, status: e.target.value }))}><option value="active">نشط</option><option value="inactive">منتهي</option></select></div>
          </div>
          <div className="modal-actions"><button className="btn btn-ghost" onClick={() => setModal(null)}>إلغاء</button><button className="btn btn-primary" onClick={save} disabled={saving}>{saving ? "جاري الحفظ..." : "حفظ"}</button></div>
        </Modal>
      )}

      {viewClient && (
        <Modal title={`👁️ ملف العميل: ${viewClient.name}`} onClose={() => setViewClient(null)} wide>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
            <div className="salary-card">
              {[["📞 التواصل", viewClient.contact],["📧 البريد", viewClient.email],["📅 البداية", viewClient.startDate],["📅 النهاية", viewClient.endDate],["💰 القيمة الشهرية", fmt(viewClient.monthlyValue)],["✅ المدفوع", fmt(viewClient.paidAmount)],["📊 العمولة", `${viewClient.commissionRate}%`]].map(([k,v]) => <div key={k} className="salary-row"><span>{k}</span><span>{v}</span></div>)}
            </div>
            <div>
              <div className="form-label" style={{ marginBottom: 10 }}>الخدمات المشتركة:</div>
              {(viewClient.services || []).map(id => { const s = services.find(sv => sv.id === id); return s ? <div key={id} style={{ display: "flex", justifyContent: "space-between", padding: "8px 12px", background: "var(--surface2)", borderRadius: 8, marginBottom: 6, fontSize: 13 }}><span>{s.icon} {s.nameAr || s.name_ar}</span><span style={{ color: "var(--accent)" }}>{fmt(s.price)}</span></div> : null; })}
            </div>
          </div>
          <div className="modal-actions"><button className="btn btn-ghost" onClick={() => setViewClient(null)}>إغلاق</button></div>
        </Modal>
      )}
    </div>
  );
}

// ==================== SERVICES ====================
function ServicesPage({ services, setServices, clients, showToast, userRole }) {
  const [modal, setModal] = useState(false);
  const [form, setForm] = useState({});
  const [saving, setSaving] = useState(false);
  const canEdit = userRole === "admin";

  const save = async () => {
    if (!form.nameAr) return;
    setSaving(true);
    try {
      const payload = { name: form.name || "", name_ar: form.nameAr || "", price: +form.price || 0, icon: form.icon || "⭐" };
      if (form.id) {
        await api.patch("services", form.id, payload);
        setServices(prev => prev.map(s => s.id === form.id ? { ...toCamel(payload), id: form.id } : s));
        showToast("✅ تم تحديث الخدمة");
      } else {
        const [res] = await api.post("services", payload);
        setServices(prev => [...prev, toCamel(res)]);
        showToast("✅ تم إضافة الخدمة");
      }
      setModal(false);
    } catch (e) { showToast("❌ خطأ: " + e.message, "var(--red)"); }
    setSaving(false);
  };

  const del = async (id) => {
    if (!confirm("حذف الخدمة؟")) return;
    try { await api.delete("services", id); setServices(prev => prev.filter(s => s.id !== id)); showToast("🗑️ تم حذف الخدمة"); }
    catch (e) { showToast("❌ خطأ في الحذف", "var(--red)"); }
  };

  return (
    <div className="card">
      <div className="card-header">
        <div className="card-title">🎯 الخدمات المقدمة</div>
        {canEdit && <button className="btn btn-primary" onClick={() => { setForm({ name: "", nameAr: "", price: "", icon: "⭐" }); setModal(true); }}>+ إضافة خدمة</button>}
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(270px,1fr))", gap: 14 }}>
        {services.map(s => {
          const count = clients.filter(c => (c.services || []).includes(s.id)).length;
          return (
            <div key={s.id} className="card" style={{ padding: 18, margin: 0 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 10 }}>
                <span style={{ fontSize: 30 }}>{s.icon}</span>
                {canEdit && <div style={{ display: "flex", gap: 6 }}><button className="btn btn-ghost btn-sm" onClick={() => { setForm({ ...s, nameAr: s.nameAr || s.name_ar }); setModal(true); }}>✏️</button><button className="btn btn-danger btn-sm" onClick={() => del(s.id)}>🗑️</button></div>}
              </div>
              <div style={{ fontWeight: 700, fontSize: 14, marginBottom: 2 }}>{s.nameAr || s.name_ar}</div>
              <div style={{ fontSize: 11, color: "var(--text3)", marginBottom: 8 }}>{s.name}</div>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <span style={{ color: "var(--green)", fontWeight: 800, fontSize: 16 }}>{fmt(s.price)}</span>
                <span className="badge badge-blue">{count} عملاء</span>
              </div>
            </div>
          );
        })}
      </div>
      {modal && (
        <Modal title={form.id ? "✏️ تعديل الخدمة" : "➕ إضافة خدمة"} onClose={() => setModal(false)}>
          <div className="form-grid">
            <div className="form-group"><div className="form-label">الأيقونة</div><input className="form-input" value={form.icon || ""} onChange={e => setForm(f => ({ ...f, icon: e.target.value }))} /></div>
            <div className="form-group"><div className="form-label">الاسم بالعربية *</div><input className="form-input" value={form.nameAr || ""} onChange={e => setForm(f => ({ ...f, nameAr: e.target.value }))} /></div>
            <div className="form-group"><div className="form-label">الاسم بالإنجليزية</div><input className="form-input" value={form.name || ""} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} /></div>
            <div className="form-group"><div className="form-label">السعر (ج.م)</div><input className="form-input" type="number" value={form.price || ""} onChange={e => setForm(f => ({ ...f, price: e.target.value }))} /></div>
          </div>
          <div className="modal-actions"><button className="btn btn-ghost" onClick={() => setModal(false)}>إلغاء</button><button className="btn btn-primary" onClick={save} disabled={saving}>{saving ? "..." : "حفظ"}</button></div>
        </Modal>
      )}
    </div>
  );
}

// ==================== EXPENSES ====================
function Expenses({ expenses, setExpenses, showToast, userRole }) {
  const [modal, setModal] = useState(false);
  const [form, setForm] = useState({});
  const [saving, setSaving] = useState(false);
  const canEdit = userRole === "admin" || userRole === "accountant";

  const save = async () => {
    if (!form.description || !form.amount) return;
    setSaving(true);
    try {
      const d = new Date(form.date || new Date());
      const payload = { description: form.description, category: form.category || EXPENSE_CATEGORIES[0], amount: +form.amount, date: form.date || new Date().toISOString().split("T")[0], month: d.getMonth() + 1, year: d.getFullYear() };
      const [res] = await api.post("expenses", payload);
      setExpenses(prev => [...prev, toCamel(res)]);
      showToast("✅ تم إضافة المصروف");
      setModal(false);
    } catch (e) { showToast("❌ خطأ: " + e.message, "var(--red)"); }
    setSaving(false);
  };

  const del = async (id) => {
    if (!confirm("حذف المصروف؟")) return;
    try { await api.delete("expenses", id); setExpenses(prev => prev.filter(e => e.id !== id)); showToast("🗑️ تم الحذف"); }
    catch (e) { showToast("❌ خطأ في الحذف", "var(--red)"); }
  };

  const byCategory = EXPENSE_CATEGORIES.map(cat => ({ cat, total: expenses.filter(e => e.category === cat).reduce((s, e) => s + (e.amount || 0), 0) })).filter(c => c.total > 0);
  const maxCat = Math.max(...byCategory.map(c => c.total), 1);
  const total = expenses.reduce((s, e) => s + (e.amount || 0), 0);

  return (
    <div>
      <div className="stats-grid" style={{ gridTemplateColumns: "repeat(3,1fr)" }}>
        <StatCard icon="💸" label="إجمالي المصروفات" value={fmt(total)} color="red" />
        <StatCard icon="📋" label="عدد العمليات" value={fmtN(expenses.length)} color="blue" />
        <StatCard icon="📅" label="متوسط شهري" value={fmt(total / 6)} color="gold" />
      </div>
      <div className="grid-2">
        <div className="card">
          <div className="card-header"><div className="card-title">💸 سجل المصروفات</div>{canEdit && <button className="btn btn-primary" onClick={() => { setForm({ description: "", category: EXPENSE_CATEGORIES[0], amount: "", date: new Date().toISOString().split("T")[0] }); setModal(true); }}>+ إضافة</button>}</div>
          <div className="table-wrap">
            <table>
              <thead><tr><th>الوصف</th><th>التصنيف</th><th>المبلغ</th><th>التاريخ</th>{canEdit && <th>حذف</th>}</tr></thead>
              <tbody>
                {expenses.map(e => (
                  <tr key={e.id}>
                    <td>{e.description}</td>
                    <td><span className="badge badge-blue">{e.category}</span></td>
                    <td style={{ color: "var(--red)", fontWeight: 700 }}>{fmt(e.amount)}</td>
                    <td style={{ color: "var(--text3)", fontSize: 12 }}>{e.date}</td>
                    {canEdit && <td><button className="btn btn-danger btn-sm" onClick={() => del(e.id)}>🗑️</button></td>}
                  </tr>
                ))}
              </tbody>
            </table>
            {expenses.length === 0 && <div className="empty-state"><div className="empty-icon">💸</div><div className="empty-text">لا توجد مصروفات</div></div>}
          </div>
        </div>
        <div className="card">
          <div className="card-header"><div className="card-title">📊 حسب التصنيف</div></div>
          <div className="chart-bar-wrap">
            {byCategory.map(c => (
              <div key={c.cat} className="chart-bar-row">
                <span className="chart-bar-label">{c.cat}</span>
                <div className="chart-bar-track"><div className="chart-bar-fill" style={{ width: `${(c.total / maxCat) * 100}%`, background: "var(--red)" }} /></div>
                <span className="chart-bar-value" style={{ color: "var(--red)" }}>{fmt(c.total)}</span>
              </div>
            ))}
            {byCategory.length === 0 && <div style={{ color: "var(--text3)", textAlign: "center", padding: 20, fontSize: 13 }}>لا توجد بيانات</div>}
          </div>
        </div>
      </div>
      {modal && (
        <Modal title="➕ إضافة مصروف" onClose={() => setModal(false)}>
          <div className="form-grid">
            <div className="form-group full"><div className="form-label">الوصف *</div><input className="form-input" value={form.description || ""} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} /></div>
            <div className="form-group"><div className="form-label">التصنيف</div><select className="form-select" value={form.category || ""} onChange={e => setForm(f => ({ ...f, category: e.target.value }))}>{EXPENSE_CATEGORIES.map(c => <option key={c}>{c}</option>)}</select></div>
            <div className="form-group"><div className="form-label">المبلغ (ج.م) *</div><input className="form-input" type="number" value={form.amount || ""} onChange={e => setForm(f => ({ ...f, amount: e.target.value }))} /></div>
            <div className="form-group"><div className="form-label">التاريخ</div><input className="form-input" type="date" value={form.date || ""} onChange={e => setForm(f => ({ ...f, date: e.target.value }))} /></div>
          </div>
          <div className="modal-actions"><button className="btn btn-ghost" onClick={() => setModal(false)}>إلغاء</button><button className="btn btn-primary" onClick={save} disabled={saving}>{saving ? "..." : "حفظ"}</button></div>
        </Modal>
      )}
    </div>
  );
}

// ==================== REVENUES ====================
function Revenues({ revenues, setRevenues, clients, showToast, userRole }) {
  const [modal, setModal] = useState(false);
  const [form, setForm] = useState({});
  const [saving, setSaving] = useState(false);
  const canEdit = userRole === "admin" || userRole === "accountant";

  const save = async () => {
    if (!form.description || !form.amount) return;
    setSaving(true);
    try {
      const d = new Date(form.date || new Date());
      const payload = { description: form.description, client_id: +form.clientId || null, amount: +form.amount, date: form.date || new Date().toISOString().split("T")[0], month: d.getMonth() + 1, year: d.getFullYear() };
      const [res] = await api.post("revenues", payload);
      setRevenues(prev => [...prev, toCamel(res)]);
      showToast("✅ تم إضافة الإيراد");
      setModal(false);
    } catch (e) { showToast("❌ خطأ: " + e.message, "var(--red)"); }
    setSaving(false);
  };

  const del = async (id) => {
    if (!confirm("حذف الإيراد؟")) return;
    try { await api.delete("revenues", id); setRevenues(prev => prev.filter(r => r.id !== id)); showToast("🗑️ تم الحذف"); }
    catch (e) { showToast("❌ خطأ", "var(--red)"); }
  };

  const total = revenues.reduce((s, r) => s + (r.amount || 0), 0);

  return (
    <div>
      <div className="stats-grid" style={{ gridTemplateColumns: "repeat(3,1fr)" }}>
        <StatCard icon="💰" label="إجمالي الإيرادات" value={fmt(total)} color="green" />
        <StatCard icon="📋" label="عدد العمليات" value={fmtN(revenues.length)} color="blue" />
        <StatCard icon="📅" label="متوسط شهري" value={fmt(total / 6)} color="cyan" />
      </div>
      <div className="card">
        <div className="card-header"><div className="card-title">💰 سجل الإيرادات</div>{canEdit && <button className="btn btn-primary" onClick={() => { setForm({ description: "", clientId: "", amount: "", date: new Date().toISOString().split("T")[0] }); setModal(true); }}>+ إضافة</button>}</div>
        <div className="table-wrap">
          <table>
            <thead><tr><th>الوصف</th><th>العميل</th><th>المبلغ</th><th>الشهر</th><th>التاريخ</th>{canEdit && <th>حذف</th>}</tr></thead>
            <tbody>
              {revenues.map(r => {
                const client = clients.find(c => c.id === r.clientId);
                return (
                  <tr key={r.id}>
                    <td>{r.description}</td>
                    <td>{client ? <span className="badge badge-blue">{client.name}</span> : "—"}</td>
                    <td style={{ color: "var(--green)", fontWeight: 700 }}>{fmt(r.amount)}</td>
                    <td style={{ color: "var(--text3)" }}>{MONTHS[(r.month || 1) - 1]}</td>
                    <td style={{ color: "var(--text3)", fontSize: 12 }}>{r.date}</td>
                    {canEdit && <td><button className="btn btn-danger btn-sm" onClick={() => del(r.id)}>🗑️</button></td>}
                  </tr>
                );
              })}
            </tbody>
          </table>
          {revenues.length === 0 && <div className="empty-state"><div className="empty-icon">💰</div><div className="empty-text">لا توجد إيرادات</div></div>}
        </div>
      </div>
      {modal && (
        <Modal title="➕ إضافة إيراد" onClose={() => setModal(false)}>
          <div className="form-grid">
            <div className="form-group full"><div className="form-label">الوصف *</div><input className="form-input" value={form.description || ""} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} /></div>
            <div className="form-group"><div className="form-label">العميل</div><select className="form-select" value={form.clientId || ""} onChange={e => setForm(f => ({ ...f, clientId: e.target.value }))}><option value="">اختر عميلاً</option>{clients.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select></div>
            <div className="form-group"><div className="form-label">المبلغ (ج.م) *</div><input className="form-input" type="number" value={form.amount || ""} onChange={e => setForm(f => ({ ...f, amount: e.target.value }))} /></div>
            <div className="form-group"><div className="form-label">التاريخ</div><input className="form-input" type="date" value={form.date || ""} onChange={e => setForm(f => ({ ...f, date: e.target.value }))} /></div>
          </div>
          <div className="modal-actions"><button className="btn btn-ghost" onClick={() => setModal(false)}>إلغاء</button><button className="btn btn-primary" onClick={save} disabled={saving}>{saving ? "..." : "حفظ"}</button></div>
        </Modal>
      )}
    </div>
  );
}

// ==================== INVOICES ====================
function Invoices({ invoices, setInvoices, clients, services, showToast, userRole }) {
  const [modal, setModal] = useState(false);
  const [form, setForm] = useState({});
  const [viewInv, setViewInv] = useState(null);
  const [saving, setSaving] = useState(false);
  const canEdit = userRole === "admin" || userRole === "accountant";

  const toggleSvc = (id) => setForm(f => ({ ...f, services: (f.services || []).includes(id) ? f.services.filter(s => s !== id) : [...(f.services || []), id] }));
  const calcTotal = (svs) => (svs || []).reduce((s, id) => s + (services.find(sv => sv.id === id)?.price || 0), 0);

  const save = async () => {
    if (!form.clientId) return;
    setSaving(true);
    try {
      const payload = { client_id: +form.clientId, services: form.services || [], amount: (form.services || []).length > 0 ? calcTotal(form.services) : +form.amount || 0, date: form.date || new Date().toISOString().split("T")[0], due_date: form.dueDate || null, status: "unpaid", notes: form.notes || "" };
      const [res] = await api.post("invoices", payload);
      setInvoices(prev => [...prev, toCamel(res)]);
      showToast("✅ تم إنشاء الفاتورة");
      setModal(false);
    } catch (e) { showToast("❌ خطأ: " + e.message, "var(--red)"); }
    setSaving(false);
  };

  const updateStatus = async (id, status) => {
    try {
      await api.patch("invoices", id, { status });
      setInvoices(prev => prev.map(inv => inv.id === id ? { ...inv, status } : inv));
      showToast("✅ تم تحديث حالة الفاتورة");
    } catch (e) { showToast("❌ خطأ", "var(--red)"); }
  };

  const del = async (id) => {
    if (!confirm("حذف الفاتورة؟")) return;
    try { await api.delete("invoices", id); setInvoices(prev => prev.filter(inv => inv.id !== id)); showToast("🗑️ تم الحذف"); }
    catch (e) { showToast("❌ خطأ", "var(--red)"); }
  };

  const statusBadge = (s) => s === "paid" ? <span className="badge badge-green">مدفوعة ✅</span> : s === "partial" ? <span className="badge badge-gold">جزئي 🔄</span> : <span className="badge badge-red">غير مدفوعة ❌</span>;

  return (
    <div>
      <div className="stats-grid" style={{ gridTemplateColumns: "repeat(3,1fr)" }}>
        <StatCard icon="✅" label="مدفوعة" value={fmtN(invoices.filter(i => i.status === "paid").length)} color="green" />
        <StatCard icon="🔄" label="جزئية" value={fmtN(invoices.filter(i => i.status === "partial").length)} color="gold" />
        <StatCard icon="❌" label="غير مدفوعة" value={fmtN(invoices.filter(i => i.status === "unpaid").length)} color="red" />
      </div>
      <div className="card">
        <div className="card-header"><div className="card-title">🧾 الفواتير</div>{canEdit && <button className="btn btn-primary" onClick={() => { setForm({ clientId: "", services: [], date: new Date().toISOString().split("T")[0], notes: "" }); setModal(true); }}>+ فاتورة جديدة</button>}</div>
        <div className="table-wrap">
          <table>
            <thead><tr><th>#</th><th>العميل</th><th>المبلغ</th><th>تاريخ الإصدار</th><th>الاستحقاق</th><th>الحالة</th><th>إجراءات</th></tr></thead>
            <tbody>
              {invoices.map((inv, i) => {
                const client = clients.find(c => c.id === inv.clientId);
                return (
                  <tr key={inv.id}>
                    <td style={{ color: "var(--text3)", fontSize: 12 }}>INV-{String(i + 1).padStart(3, "0")}</td>
                    <td><b>{client?.name || "—"}</b></td>
                    <td style={{ fontWeight: 700, color: "var(--accent)" }}>{fmt(inv.amount)}</td>
                    <td style={{ fontSize: 12, color: "var(--text3)" }}>{inv.date}</td>
                    <td style={{ fontSize: 12, color: "var(--text3)" }}>{inv.dueDate || "—"}</td>
                    <td>{statusBadge(inv.status)}</td>
                    <td><div className="td-actions">
                      <button className="btn btn-ghost btn-sm" onClick={() => setViewInv({ ...inv, client })}>👁️</button>
                      {canEdit && <>{inv.status !== "paid" && <button className="btn btn-success btn-sm" onClick={() => updateStatus(inv.id, "paid")}>✅</button>}<button className="btn btn-danger btn-sm" onClick={() => del(inv.id)}>🗑️</button></>}
                    </div></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {invoices.length === 0 && <div className="empty-state"><div className="empty-icon">🧾</div><div className="empty-text">لا توجد فواتير</div></div>}
        </div>
      </div>

      {modal && (
        <Modal title="🧾 فاتورة جديدة" onClose={() => setModal(false)} wide>
          <div className="form-grid">
            <div className="form-group full"><div className="form-label">العميل *</div><select className="form-select" value={form.clientId || ""} onChange={e => setForm(f => ({ ...f, clientId: e.target.value }))}><option value="">اختر عميلاً</option>{clients.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select></div>
            <div className="form-group full">
              <div className="form-label">الخدمات</div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 7, marginTop: 6 }}>
                {services.map(s => { const a = (form.services || []).includes(s.id); return <button key={s.id} onClick={() => toggleSvc(s.id)} className="btn btn-sm" style={{ background: a ? "var(--gradient)" : "var(--surface2)", color: a ? "white" : "var(--text2)", border: `1px solid ${a ? "transparent" : "var(--border2)"}` }}>{s.icon} {s.nameAr || s.name_ar}</button>; })}
              </div>
              {(form.services || []).length > 0 && <div style={{ marginTop: 10, padding: "9px 13px", background: "var(--surface2)", borderRadius: 8, fontSize: 13 }}>الإجمالي: <b style={{ color: "var(--green)" }}>{fmt(calcTotal(form.services))}</b></div>}
            </div>
            <div className="form-group"><div className="form-label">تاريخ الإصدار</div><input className="form-input" type="date" value={form.date || ""} onChange={e => setForm(f => ({ ...f, date: e.target.value }))} /></div>
            <div className="form-group"><div className="form-label">تاريخ الاستحقاق</div><input className="form-input" type="date" value={form.dueDate || ""} onChange={e => setForm(f => ({ ...f, dueDate: e.target.value }))} /></div>
            <div className="form-group full"><div className="form-label">ملاحظات</div><textarea className="form-textarea" value={form.notes || ""} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} /></div>
          </div>
          <div className="modal-actions"><button className="btn btn-ghost" onClick={() => setModal(false)}>إلغاء</button><button className="btn btn-primary" onClick={save} disabled={saving}>{saving ? "..." : "إنشاء الفاتورة"}</button></div>
        </Modal>
      )}

      {viewInv && (
        <Modal title="🧾 تفاصيل الفاتورة" onClose={() => setViewInv(null)} wide>
          <div style={{ background: "white", color: "#111", padding: 28, borderRadius: 10, fontFamily: "Cairo,sans-serif" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 28, borderBottom: "3px solid #5b6ef5", paddingBottom: 20 }}>
              <div><div style={{ fontSize: 26, fontWeight: 900, color: "#5b6ef5" }}>Flow X</div><div style={{ fontSize: 11, color: "#666" }}>وكالة التسويق الرقمي</div></div>
              <div style={{ textAlign: "left" }}><div style={{ fontSize: 20, fontWeight: 800 }}>فاتورة</div><div style={{ fontSize: 11, color: "#666", marginTop: 4 }}>التاريخ: {viewInv.date}</div>{viewInv.dueDate && <div style={{ fontSize: 11, color: "#666" }}>الاستحقاق: {viewInv.dueDate}</div>}</div>
            </div>
            <div style={{ marginBottom: 22 }}><div style={{ fontWeight: 700, fontSize: 15, marginBottom: 6 }}>فاتورة إلى:</div><div style={{ fontSize: 17, fontWeight: 800 }}>{viewInv.client?.name}</div><div style={{ fontSize: 12, color: "#666" }}>{viewInv.client?.email}</div></div>
            <table style={{ width: "100%", borderCollapse: "collapse", marginBottom: 20 }}>
              <thead><tr style={{ background: "#f8f9ff" }}><th style={{ padding: "9px 12px", textAlign: "right", borderBottom: "2px solid #e5e7eb", fontSize: 12 }}>الخدمة</th><th style={{ padding: "9px 12px", textAlign: "left", borderBottom: "2px solid #e5e7eb", fontSize: 12 }}>السعر</th></tr></thead>
              <tbody>{(viewInv.services || []).map(id => { const s = services.find(sv => sv.id === id); return s ? <tr key={id}><td style={{ padding: "9px 12px", borderBottom: "1px solid #f3f4f6", fontSize: 13 }}>{s.icon} {s.nameAr || s.name_ar}</td><td style={{ padding: "9px 12px", borderBottom: "1px solid #f3f4f6", fontSize: 13, textAlign: "left", fontWeight: 700 }}>{fmt(s.price)}</td></tr> : null; })}</tbody>
            </table>
            <div style={{ textAlign: "left", borderTop: "2px solid #5b6ef5", paddingTop: 14 }}><div style={{ fontSize: 20, fontWeight: 900, color: "#5b6ef5" }}>الإجمالي: {fmt(viewInv.amount)}</div></div>
            {viewInv.notes && <div style={{ marginTop: 20, padding: "10px 14px", background: "#f8f9ff", borderRadius: 8, fontSize: 12, color: "#555" }}>ملاحظات: {viewInv.notes}</div>}
          </div>
          <div className="modal-actions"><button className="btn btn-ghost" onClick={() => setViewInv(null)}>إغلاق</button><button className="btn btn-primary" onClick={() => window.print()}>🖨️ طباعة / PDF</button></div>
        </Modal>
      )}
    </div>
  );
}

// ==================== USERS ====================
function Users({ users, setUsers, showToast }) {
  const [modal, setModal] = useState(false);
  const [form, setForm] = useState({});
  const [saving, setSaving] = useState(false);

  const save = async () => {
    if (!form.name || !form.email) return;
    setSaving(true);
    try {
      const payload = { name: form.name, email: form.email, password: form.password || "", role: form.role || "employee" };
      if (form.id) {
        await api.patch("users", form.id, payload);
        setUsers(prev => prev.map(u => u.id === form.id ? { ...u, ...payload } : u));
        showToast("✅ تم التحديث");
      } else {
        const [res] = await api.post("users", payload);
        setUsers(prev => [...prev, res]);
        showToast("✅ تم إضافة المستخدم");
      }
      setModal(false);
    } catch (e) { showToast("❌ خطأ: " + e.message, "var(--red)"); }
    setSaving(false);
  };

  const del = async (id) => {
    if (!confirm("حذف المستخدم؟")) return;
    try { await api.delete("users", id); setUsers(prev => prev.filter(u => u.id !== id)); showToast("🗑️ تم الحذف"); }
    catch (e) { showToast("❌ خطأ", "var(--red)"); }
  };

  return (
    <div className="card">
      <div className="card-header"><div className="card-title">👤 إدارة المستخدمين والصلاحيات</div><button className="btn btn-primary" onClick={() => { setForm({ name: "", email: "", role: "employee", password: "" }); setModal(true); }}>+ إضافة مستخدم</button></div>
      <div className="table-wrap">
        <table>
          <thead><tr><th>الاسم</th><th>البريد الإلكتروني</th><th>الدور</th><th>الصلاحيات</th><th>إجراءات</th></tr></thead>
          <tbody>
            {users.map(u => (
              <tr key={u.id}>
                <td><div style={{ display: "flex", alignItems: "center", gap: 10 }}><div className="user-avatar" style={{ width: 30, height: 30, fontSize: 12 }}>{(u.name || "?")[0]}</div><b>{u.name}</b></div></td>
                <td style={{ color: "var(--text3)" }}>{u.email}</td>
                <td><span className={`badge ${u.role === "admin" ? "badge-red" : u.role === "accountant" ? "badge-gold" : "badge-blue"}`}>{ROLES_AR[u.role] || u.role}</span></td>
                <td style={{ fontSize: 12, color: "var(--text3)" }}>{u.role === "admin" ? "كامل الصلاحيات" : u.role === "accountant" ? "عرض + تعديل الحسابات" : "عرض فقط"}</td>
                <td><div className="td-actions"><button className="btn btn-ghost btn-sm" onClick={() => { setForm(u); setModal(true); }}>✏️</button><button className="btn btn-danger btn-sm" onClick={() => del(u.id)}>🗑️</button></div></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {modal && (
        <Modal title={form.id ? "✏️ تعديل المستخدم" : "➕ مستخدم جديد"} onClose={() => setModal(false)}>
          <div className="form-grid">
            <div className="form-group full"><div className="form-label">الاسم الكامل *</div><input className="form-input" value={form.name || ""} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} /></div>
            <div className="form-group"><div className="form-label">البريد الإلكتروني *</div><input className="form-input" value={form.email || ""} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} /></div>
            <div className="form-group"><div className="form-label">كلمة المرور</div><input className="form-input" type="password" value={form.password || ""} onChange={e => setForm(f => ({ ...f, password: e.target.value }))} /></div>
            <div className="form-group full"><div className="form-label">الدور</div><select className="form-select" value={form.role || "employee"} onChange={e => setForm(f => ({ ...f, role: e.target.value }))}><option value="admin">مدير النظام</option><option value="accountant">مدير حسابات</option><option value="employee">موظف</option></select></div>
          </div>
          <div className="modal-actions"><button className="btn btn-ghost" onClick={() => setModal(false)}>إلغاء</button><button className="btn btn-primary" onClick={save} disabled={saving}>{saving ? "..." : "حفظ"}</button></div>
        </Modal>
      )}
    </div>
  );
}

// ==================== NAV CONFIG ====================
const NAV_ITEMS = [
  { id: "dashboard", icon: "📊", label: "لوحة التحكم", section: "رئيسي" },
  { id: "employees", icon: "👨‍💼", label: "الموظفون", section: "إدارة" },
  { id: "clients", icon: "🏢", label: "العملاء", section: "إدارة" },
  { id: "services", icon: "🎯", label: "الخدمات", section: "إدارة" },
  { id: "invoices", icon: "🧾", label: "الفواتير", section: "مالي" },
  { id: "revenues", icon: "💰", label: "الإيرادات", section: "مالي" },
  { id: "expenses", icon: "💸", label: "المصروفات", section: "مالي" },
  { id: "users", icon: "👤", label: "المستخدمون", section: "نظام", adminOnly: true },
];
const PAGE_TITLES = { dashboard: ["لوحة التحكم","نظرة شاملة على أداء Flow X"], employees: ["الموظفون","إدارة الفريق والرواتب"], clients: ["العملاء","التعاقدات والمتابعة"], services: ["الخدمات","قائمة الخدمات والأسعار"], invoices: ["الفواتير","إنشاء ومتابعة الفواتير"], revenues: ["الإيرادات","سجل الإيرادات والأرباح"], expenses: ["المصروفات","سجل وتصنيف المصروفات"], users: ["المستخدمون","الصلاحيات وإدارة الوصول"] };

// ==================== MAIN APP ====================
export default function App() {
  const [page, setPage] = useState("dashboard");
  const [currentUser, setCurrentUser] = useState(() => { try { const s = sessionStorage.getItem(SESSION_KEY); return s ? JSON.parse(s) : null; } catch { return null; } });
  const [loginForm, setLoginForm] = useState({ email: "", password: "" });
  const [loginError, setLoginError] = useState("");
  const [loginLoading, setLoginLoading] = useState(false);
  const [toast, setToast] = useState(null);

  // Data states
  const [employees, setEmployees] = useState([]);
  const [clients, setClients] = useState([]);
  const [services, setServices] = useState([]);
  const [expenses, setExpenses] = useState([]);
  const [revenues, setRevenues] = useState([]);
  const [invoices, setInvoices] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [dbError, setDbError] = useState(null);

  const showToast = useCallback((msg, color = "var(--green)") => {
    setToast({ msg, color });
    setTimeout(() => setToast(null), 2500);
  }, []);

  // Load all data from Supabase
  const loadAll = useCallback(async () => {
    setLoading(true);
    setDbError(null);
    try {
      const [emp, cli, svc, exp, rev, inv, usr] = await Promise.all([
        api.get("employees"), api.get("clients"), api.get("services"),
        api.get("expenses"), api.get("revenues"), api.get("invoices"), api.get("users"),
      ]);
      setEmployees(emp.map(toCamel));
      setClients(cli.map(toCamel));
      setServices(svc.map(toCamel));
      setExpenses(exp.map(toCamel));
      setRevenues(rev.map(toCamel));
      setInvoices(inv.map(toCamel));
      setUsers(usr);
    } catch (e) {
      setDbError("تعذر الاتصال بقاعدة البيانات: " + e.message);
    }
    setLoading(false);
  }, []);

  useEffect(() => { if (currentUser) loadAll(); }, [currentUser]);

  const handleLogin = async () => {
    if (!loginForm.email || !loginForm.password) return;
    setLoginLoading(true);
    setLoginError("");
    try {
      const users = await api.get("users", `email=eq.${encodeURIComponent(loginForm.email)}`);
      const user = users.find(u => u.password === loginForm.password);
      if (user) {
        setCurrentUser(user);
        sessionStorage.setItem(SESSION_KEY, JSON.stringify(user));
      } else {
        setLoginError("البريد الإلكتروني أو كلمة المرور غير صحيحة");
      }
    } catch (e) {
      setLoginError("خطأ في الاتصال بالسيرفر: " + e.message);
    }
    setLoginLoading(false);
  };

  const handleLogout = () => {
    sessionStorage.removeItem(SESSION_KEY);
    setCurrentUser(null);
    setEmployees([]); setClients([]); setServices([]);
    setExpenses([]); setRevenues([]); setInvoices([]); setUsers([]);
  };

  // LOGIN SCREEN
  if (!currentUser) {
    return (
      <>
        <style>{css}</style>
        <div className="login-page">
          <div className="login-bg" />
          <div className="login-card">
            <div className="login-logo">
              <div className="login-logo-icon">FX</div>
              <div className="login-title">Flow X</div>
              <div className="login-sub">نظام إدارة الأعمال المتكامل</div>
            </div>
            <div className="login-form">
              <div className="form-group"><div className="form-label">البريد الإلكتروني</div><input className="form-input" type="email" value={loginForm.email} onChange={e => setLoginForm(f => ({ ...f, email: e.target.value }))} placeholder="email@flowx.com" onKeyDown={e => e.key === "Enter" && handleLogin()} autoFocus /></div>
              <div className="form-group"><div className="form-label">كلمة المرور</div><input className="form-input" type="password" value={loginForm.password} onChange={e => setLoginForm(f => ({ ...f, password: e.target.value }))} placeholder="••••••••" onKeyDown={e => e.key === "Enter" && handleLogin()} /></div>
              {loginError && <div className="login-error">{loginError}</div>}
              <button className="btn btn-primary" style={{ width: "100%", justifyContent: "center", padding: "13px 20px", fontSize: 15 }} onClick={handleLogin} disabled={loginLoading}>{loginLoading ? "جاري تسجيل الدخول..." : "تسجيل الدخول →"}</button>
            </div>
            <div style={{ marginTop: 20, fontSize: 12, color: "var(--text3)", textAlign: "center", lineHeight: 2 }}>
              <b>للدخول كمدير:</b> admin@flowx.com / admin123
            </div>
          </div>
        </div>
      </>
    );
  }

  // LOADING
  if (loading) {
    return (
      <>
        <style>{css}</style>
        <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", background: "var(--bg)", flexDirection: "column", gap: 16 }}>
          <div className="spinner" />
          <div style={{ color: "var(--text3)", fontSize: 14 }}>جاري تحميل البيانات من Supabase...</div>
        </div>
      </>
    );
  }

  // DB ERROR
  if (dbError) {
    return (
      <>
        <style>{css}</style>
        <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", background: "var(--bg)", flexDirection: "column", gap: 16, padding: 20 }}>
          <div style={{ fontSize: 48 }}>⚠️</div>
          <div style={{ color: "var(--red)", fontSize: 16, fontWeight: 700 }}>{dbError}</div>
          <button className="btn btn-primary" onClick={loadAll}>إعادة المحاولة</button>
          <button className="btn btn-ghost" onClick={handleLogout}>تسجيل الخروج</button>
        </div>
      </>
    );
  }

  const sections = [...new Set(NAV_ITEMS.map(i => i.section))];
  const [pageTitle, pageSub] = PAGE_TITLES[page] || ["", ""];
  const visibleNav = NAV_ITEMS.filter(i => !i.adminOnly || currentUser.role === "admin");

  return (
    <>
      <style>{css}</style>
      {toast && <Toast msg={toast.msg} color={toast.color} />}
      <div className="app">
        <aside className="sidebar">
          <div className="logo">
            <div className="logo-inner">
              <div className="logo-icon">FX</div>
              <div><div className="logo-text">Flow X</div><div className="logo-sub">إدارة الأعمال</div></div>
            </div>
          </div>
          <nav className="nav">
            {sections.map(sec => {
              const items = visibleNav.filter(i => i.section === sec);
              if (!items.length) return null;
              return (
                <div key={sec} className="nav-section">
                  <div className="nav-label">{sec}</div>
                  {items.map(item => (
                    <div key={item.id} className={`nav-item ${page === item.id ? "active" : ""}`} onClick={() => setPage(item.id)}>
                      <span className="nav-icon">{item.icon}</span><span>{item.label}</span>
                    </div>
                  ))}
                </div>
              );
            })}
          </nav>
          <div className="user-bar">
            <div className="user-info">
              <div className="user-avatar">{(currentUser.name || "?")[0]}</div>
              <div style={{ flex: 1, minWidth: 0 }}><div className="user-name" style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{currentUser.name}</div><div className="user-role">{ROLES_AR[currentUser.role]}</div></div>
              <button className="btn btn-ghost btn-sm" style={{ padding: "6px 9px", flexShrink: 0 }} onClick={handleLogout} title="تسجيل الخروج">↩️</button>
            </div>
          </div>
        </aside>

        <main className="main">
          <div className="header">
            <div><div className="page-title">{pageTitle}</div><div className="page-sub">{pageSub}</div></div>
            <div className="header-actions">
              <button className="btn btn-ghost btn-sm" onClick={loadAll} title="تحديث البيانات">🔄 تحديث</button>
              <div style={{ fontSize: 12, color: "var(--text3)" }}>{new Date().toLocaleDateString("ar-EG", { weekday: "long", year: "numeric", month: "long", day: "numeric" })}</div>
            </div>
          </div>
          <div className="content">
            {page === "dashboard" && <Dashboard employees={employees} clients={clients} expenses={expenses} revenues={revenues} services={services} />}
            {page === "employees" && <Employees employees={employees} setEmployees={setEmployees} services={services} showToast={showToast} userRole={currentUser.role} />}
            {page === "clients" && <Clients clients={clients} setClients={setClients} services={services} showToast={showToast} userRole={currentUser.role} />}
            {page === "services" && <ServicesPage services={services} setServices={setServices} clients={clients} showToast={showToast} userRole={currentUser.role} />}
            {page === "invoices" && <Invoices invoices={invoices} setInvoices={setInvoices} clients={clients} services={services} showToast={showToast} userRole={currentUser.role} />}
            {page === "revenues" && <Revenues revenues={revenues} setRevenues={setRevenues} clients={clients} showToast={showToast} userRole={currentUser.role} />}
            {page === "expenses" && <Expenses expenses={expenses} setExpenses={setExpenses} showToast={showToast} userRole={currentUser.role} />}
            {page === "users" && <Users users={users} setUsers={setUsers} showToast={showToast} />}
          </div>
        </main>
      </div>
    </>
  );
}