/* ===========================
   Verbose JavaScript — Full single-file app
   =========================== */

/* STORAGE KEY (shared across all sections)
   We persist `state` as JSON in localStorage so all sections read same data.
*/
const STORAGE_KEY = 'smartbank_demo_v3_verbose';

/* ---------------------------
   Application state structure:
   state = {
     name, account, balance, creditPoints, deposits, withdrawals, tx: [{time,type,amount,desc}], notifications: []
   }
   --------------------------- */
let state = {
  name: 'Guest User',
  account: '0001',
  balance: 0,
  creditPoints: 0,
  deposits: 0,
  withdrawals: 0,
  tx: [],             // transactions: {time, type, amount, desc}
  notifications: []   // simple array of strings, demo only
};

/* Utility functions for storage */
function loadState(){
  const raw = localStorage.getItem(STORAGE_KEY);
  if(!raw) return;
  try{
    const parsed = JSON.parse(raw);
    // Merge safely to keep default structure if missing keys
    state = Object.assign({}, state, parsed);
  }catch(e){
    console.warn('Failed to parse state from localStorage', e);
  }
}

function saveState(){
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

/* small helper */
function rupee(v){ return '₹' + Number(v).toLocaleString('en-IN'); }
function nowStr(){ return new Date().toLocaleString(); }

/* ---------------------------
   Credit score logic (demo)
   base score 300
   - balance band contributes (higher balance -> higher band)
   - creditPoints adds fine-grained boost
   final clamped 300..900
   --------------------------- */
function computeCreditScore(){
  const b = state.balance;
  let bandScore = 0;
  if(b >= 200000) bandScore = 500;
  else if(b >= 100000) bandScore = 400;
  else if(b >= 50000) bandScore = 300;
  else if(b >= 20000) bandScore = 200;
  else if(b >= 5000) bandScore = 100;
  else bandScore = 20;

  const cp = Math.min(400, Math.floor(state.creditPoints)); // cap
  let score = 300 + Math.floor(bandScore * 0.6) + Math.floor(cp * 0.8);
  score = Math.max(300, Math.min(900, score));
  return score;
}

/* ---------------------------
   Rendering helpers (many DOM updates — verbose for clarity)
   --------------------------- */
function renderProfile(){
  const avatarEl = document.getElementById('avatar');
  const name = state.name || 'Guest User';
  avatarEl.innerText = name.split(' ').map(s => s[0] || '').slice(0,2).join('').toUpperCase();
  document.getElementById('userName').innerText = name;
  document.getElementById('accountId').innerText = 'Account: #' + (state.account || '0001');
  document.getElementById('sidebarUser').innerText = name;
  document.getElementById('welcomeName').innerText = name;
}

function renderBalanceKpis(){
  document.getElementById('balanceDisplay').innerText = rupee(state.balance);
  document.getElementById('totalDeposits').innerText = rupee(state.deposits);
  document.getElementById('totalWithdrawals').innerText = rupee(state.withdrawals);
  document.getElementById('txCount').innerText = state.tx.length;
}

/* update credit score display */
function renderCreditScore(){
  const score = computeCreditScore();
  document.getElementById('scoreVal').innerText = score;
  const pct = Math.round(((score - 300) / (900 - 300)) * 100);
  document.getElementById('meterFill').style.width = pct + '%';
}

/* render transaction history table */
function renderTransactions(){
  const box = document.getElementById('txBox');
  if(!state.tx || state.tx.length === 0){
    box.innerHTML = '<div class="muted">No transactions yet.</div>';
    return;
  }
  let html = '<table><thead><tr><th>When</th><th>Type</th><th>Amount</th><th>Desc</th></tr></thead><tbody>';
  // show latest first
  for(const t of state.tx.slice().reverse()){
    html += `<tr><td>${t.time}</td><td>${t.type}</td><td>${rupee(t.amount)}</td><td>${t.desc || ''}</td></tr>`;
  }
  html += '</tbody></table>';
  box.innerHTML = html;
}

/* render notifications list */
function renderNotifications(){
  const list = document.getElementById('notifyList');
  list.innerHTML = '';
  if(!state.notifications || state.notifications.length === 0){
    list.innerHTML = '<li class="muted">No notifications.</li>';
    return;
  }
  for(const n of state.notifications.slice().reverse()){
    const li = document.createElement('li');
    li.innerText = n;
    list.appendChild(li);
  }
}

/* master render function to refresh all visible pieces */
function renderAll(){
  renderProfile();
  renderBalanceKpis();
  renderCreditScore();
  renderTransactions();
  renderNotifications();
}

/* ---------------------------
   Transaction helpers
   --------------------------- */
function addTransaction(type, amount, desc){
  const entry = { time: nowStr(), type, amount: Number(amount), desc: desc || '' };
  state.tx.push(entry);
  // keep only last 500 for demo
  if(state.tx.length > 500) state.tx = state.tx.slice(-500);
}

/* Deposit action */
function depositAction(amount){
  if(!amount || amount <= 0) {
    document.getElementById('transMessage').innerText = 'Invalid deposit amount.';
    return;
  }
  state.balance += amount;
  state.deposits += amount;
  // rule: creditPoints gain 5% of deposit amount
  state.creditPoints += amount * 0.05;
  addTransaction('Deposit', amount, 'Self deposit');
  saveState();
  renderAll();
  document.getElementById('transMessage').innerText = 'Deposited ' + rupee(amount) + ' successfully.';
}

/* Withdraw action */
function withdrawAction(amount){
  if(!amount || amount <= 0){
    document.getElementById('transMessage').innerText = 'Invalid withdraw amount.';
    return;
  }
  if(amount > state.balance){
    document.getElementById('transMessage').innerText = 'Insufficient balance.';
    return;
  }
  state.balance -= amount;
  state.withdrawals += amount;
  // withdraw reduces creditPoints slightly (2% of amount)
  state.creditPoints = Math.max(0, state.creditPoints - amount * 0.02);
  addTransaction('Withdraw', amount, 'Cash out');
  saveState();
  renderAll();
  document.getElementById('transMessage').innerText = 'Withdrawn ' + rupee(amount) + ' successfully.';
}

/* Transfer action (demo only) */
function transferAction(toAcc, amount){
  if(!toAcc || toAcc.trim().length === 0){
    document.getElementById('transMessage').innerText = 'Enter recipient account id.';
    return;
  }
  if(!amount || amount <= 0){
    document.getElementById('transMessage').innerText = 'Invalid transfer amount.';
    return;
  }
  if(amount > state.balance){
    document.getElementById('transMessage').innerText = 'Insufficient balance.';
    return;
  }
  state.balance -= amount;
  // transfer reduces creditPoints a bit (1%)
  state.creditPoints = Math.max(0, state.creditPoints - amount * 0.01);
  addTransaction('Transfer', amount, 'To: ' + toAcc);
  saveState();
  renderAll();
  document.getElementById('transMessage').innerText = 'Transferred ' + rupee(amount) + ' to ' + toAcc + '.';
}

/* ---------------------------
   Loan EMI calculator (simple)
   EMI formula: E = P * r * (1+r)^n / ((1+r)^n - 1)
   where r = monthly interest rate (decimal), n = months
   --------------------------- */
function calculateEMI(P, annualRate, months){
  if(!P || P <= 0 || !months || months <= 0) return null;
  const r = (Number(annualRate) || 0) / 100 / 12; // monthly rate decimal
  if(r === 0){
    return P / months;
  } else {
    const num = P * r * Math.pow(1 + r, months);
    const den = Math.pow(1 + r, months) - 1;
    return num / den;
  }
}

/* ---------------------------
   CSV Export helper
   --------------------------- */
function exportTransactionsCSV(){
  if(!state.tx || state.tx.length === 0){ alert('No transactions to export'); return; }
  const rows = [['Time','Type','Amount','Description']];
  for(const t of state.tx) rows.push([t.time, t.type, t.amount, t.desc || '']);
  const csv = rows.map(r => r.map(c => `"${String(c).replace(/"/g,'""')}"`).join(',')).join('\n');
  const blob = new Blob([csv], { type: 'text/csv' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = 'transactions.csv'; a.click();
  URL.revokeObjectURL(url);
}

/* ---------------------------
   Notifications (demo)
   --------------------------- */
function addNotification(text){
  if(!text || text.trim().length === 0) return;
  state.notifications.push(text.trim());
  saveState();
  renderNotifications();
}

/* ---------------------------
   Auth & UI helpers (Login / Demo / Logout)
   --------------------------- */
const DEMO_USER = 'admin';
const DEMO_PASS = '1234';

function showLoginIfNeeded(){
  const logged = localStorage.getItem('sb_logged_in');
  if(!logged){
    // show login card and hide main sections
    document.getElementById('loginCard').style.display = 'block';
    // hide all sections until login
    document.querySelectorAll('[data-section]').forEach(s => s.style.display = 'none');
    return;
  }
  // otherwise show default view (overview)
  document.getElementById('loginCard').style.display = 'none';
  document.querySelectorAll('[data-section]').forEach(s => s.style.display = 'block');
}

/* perform login */
function performLogin(user, pass){
  // demo behavior: if user matches demo or any non-empty username, login
  if((user === DEMO_USER && pass === DEMO_PASS) || user.trim().length > 0){
    localStorage.setItem('sb_logged_in', '1');
    // update state name
    state.name = user || 'Guest User';
    saveState();
    showLoginIfNeeded();
    // after login, show overview by activating nav
    activateView('overview');
    renderAll();
    return true;
  } else {
    alert('Invalid credentials (demo expects admin/1234 or any username).');
    return false;
  }
}

/* logout */
function performLogout(){
  localStorage.removeItem('sb_logged_in');
  // optional: keep data but reload to show login
  window.location.reload();
}

/* reset demo data */
function resetDemoData(){
  if(!confirm('Reset demo data to defaults?')) return;
  state = { name:'Guest User', account:'0001', balance:0, creditPoints:0, deposits:0, withdrawals:0, tx:[], notifications:[] };
  saveState();
  renderAll();
  alert('Demo data reset.');
}

/* ---------------------------
   View navigation (sidebar)
   --------------------------- */
function activateView(viewName){
  // remove active from all nav buttons
  document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
  // add active where data-view === viewName
  const btn = Array.from(document.querySelectorAll('.nav-btn')).find(x => x.getAttribute('data-view') === viewName);
  if(btn) btn.classList.add('active');

  // hide all sections, show the one with id === viewName
  document.querySelectorAll('[data-section]').forEach(sec => sec.style.display = 'none');
  const target = document.getElementById(viewName);
  if(target) target.style.display = 'block';
}

/* ---------------------------
   Event wiring (DOM)
   --------------------------- */
function wireEvents(){
  // theme toggle
  document.getElementById('themeToggle').addEventListener('click', ()=>{
    document.body.classList.toggle('light');
    document.body.classList.toggle('dark');
  });

  // reset demo
  document.getElementById('resetBtn').addEventListener('click', resetDemoData);

  // NAV buttons
  document.querySelectorAll('.nav-btn').forEach(btn=>{
    btn.addEventListener('click', ()=>{
      const view = btn.getAttribute('data-view');
      activateView(view);
    });
  });

  // login / demo
  document.getElementById('loginBtn').addEventListener('click', ()=>{
    const u = document.getElementById('loginUser').value || '';
    const p = document.getElementById('loginPass').value || '';
    performLogin(u.trim(), p.trim());
  });
  document.getElementById('demoBtn').addEventListener('click', ()=>{
    // seed a quick demo account and login
    seedDemo();
    localStorage.setItem('sb_logged_in', '1');
    showLoginIfNeeded();
    activateView('overview');
  });

  // deposit / withdraw / transfer
  document.getElementById('depBtn').addEventListener('click', ()=>{
    const v = Number(document.getElementById('depAmt').value);
    depositAction(v);
    document.getElementById('depAmt').value = '';
  });
  document.getElementById('withBtn').addEventListener('click', ()=>{
    const v = Number(document.getElementById('withAmt').value);
    withdrawAction(v);
    document.getElementById('withAmt').value = '';
  });
  document.getElementById('trBtn').addEventListener('click', ()=>{
    const to = document.getElementById('toAcc').value;
    const v = Number(document.getElementById('trAmt').value);
    transferAction(to, v);
    document.getElementById('toAcc').value = '';
    document.getElementById('trAmt').value = '';
  });

  // export CSV & clear
  document.getElementById('exportBtn').addEventListener('click', exportTransactionsCSV);
  document.getElementById('clearBtn').addEventListener('click', ()=>{
    if(!confirm('Clear transaction history?')) return;
    state.tx = [];
    saveState();
    renderTransactions();
  });

  // loan calculator
  document.getElementById('loanCalc').addEventListener('click', ()=>{
    const P = Number(document.getElementById('loanAmt').value);
    const rate = Number(document.getElementById('loanRate').value);
    const months = Number(document.getElementById('loanMonths').value);
    if(!P || P<=0 || !months || months<=0){ document.getElementById('loanResult').innerText = 'Enter valid loan amount and tenure.'; return; }
    const emi = calculateEMI(P, rate, months);
    document.getElementById('loanResult').innerText = 'EMI ≈ ' + rupee(Math.round(emi)) + ' per month for ' + months + ' months.';
  });

  // save profile
  document.getElementById('saveProfile').addEventListener('click', ()=>{
    const n = document.getElementById('setName').value.trim() || 'Guest User';
    const a = document.getElementById('setAcc').value.trim() || '0001';
    state.name = n; state.account = a;
    saveState();
    renderProfile();
    alert('Profile saved.');
  });

  // reset demo button in settings
  document.getElementById('resetDemo').addEventListener('click', resetDemoData);

  // logout
  document.getElementById('logoutBtn').addEventListener('click', performLogout);

  // notifications add
  document.getElementById('addNotify').addEventListener('click', ()=>{
    const txt = document.getElementById('notifyTxt').value;
    if(!txt || txt.trim().length===0) return;
    addNotification(txt);
    document.getElementById('notifyTxt').value = '';
  });
}

/* ---------------------------
   Seed demo account (on first run or on Demo click)
   --------------------------- */
function seedDemo(){
  state.name = 'Demo User';
  state.account = '0001';
  state.balance = 1500;
  state.deposits = 1500;
  state.withdrawals = 0;
  state.creditPoints = 1500 * 0.05;
  state.tx = [{ time: nowStr(), type: 'Deposit', amount: 1500, desc: 'Welcome gift' }];
  state.notifications = ['Welcome to Smart Bank demo!', 'Try Deposit or Withdraw to see changes'];
  saveState();
  renderAll();
}

/* ---------------------------
   Initial boot: load state, wire events, show login or sections
   --------------------------- */
(function init(){
  // prefer dark theme by default
  document.body.classList.add('dark');

  // load existing data
  loadState();

  // wire all DOM events (after DOM exists)
  wireEvents();

  // show login or sections
  const logged = localStorage.getItem('sb_logged_in');
  if(!logged){
    // show login card only, hide sections
    document.getElementById('loginCard').style.display = 'block';
    document.querySelectorAll('[data-section]').forEach(s => s.style.display = 'none');
  } else {
    // show main, default to overview
    document.getElementById('loginCard').style.display = 'none';
    document.querySelectorAll('[data-section]').forEach(s => s.style.display = 'block');
    activateView('overview');
  }

  // render UI once
  renderAll();

  // defensive: if no transactions and balance zero, seed a tiny welcome to make UI look good
  if(!state.tx || state.tx.length === 0){
    // but only seed if first time and not already demo
    if(state.balance === 0 && state.name === 'Guest User'){
      // keep as empty — don't auto seed; user can click Demo
    }
  }
}
)
();