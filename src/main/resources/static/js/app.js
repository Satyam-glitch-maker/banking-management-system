const API_BASE = ""; // Same-origin: Spring Boot serves this UI and the /api endpoints.
let accounts = [];
let selectedAccount = "";
let transactions = [];
let modal;
const money = value => new Intl.NumberFormat("en-IN",{style:"currency",currency:"INR"}).format(Number(value || 0));
const el = id => document.getElementById(id);

async function api(path, options={}) {
  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {"Content-Type":"application/json", ...(options.headers || {})}
  });
  const raw = await response.text();
  let data = null;
  try { data = raw ? JSON.parse(raw) : null; } catch { data = raw; }
  if (!response.ok) {
    const message = (data && (data.message || data.detail || data.error)) || (typeof data === "string" && data) || `Request failed (${response.status})`;
    throw new Error(message);
  }
  return data;
}
function toast(message) {
  const node = el("app-toast");
  node.querySelector(".toast-body").textContent = message;
  bootstrap.Toast.getOrCreateInstance(node).show();
}
function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
}
function setApiStatus(online) {
  el("api-status").classList.toggle("online", online);
  el("api-status").innerHTML = `<i></i> ${online ? "API connected" : "API unavailable"}`;
}
async function loadAccounts() {
  try {
    accounts = await api("/api/accounts");
    setApiStatus(true);
    if (!selectedAccount && accounts.length) selectedAccount = accounts[0].accountNumber;
    if (selectedAccount && !accounts.some(a=>a.accountNumber===selectedAccount)) selectedAccount = accounts[0]?.accountNumber || "";
    renderAccounts();
    renderStats();
    renderAccountOptions();
    if (selectedAccount) await loadTransactions(selectedAccount);
    else renderTransactions([]);
  } catch (error) {
    setApiStatus(false);
    el("account-preview").innerHTML = `<div class="empty-state">Could not load accounts: ${escapeHtml(error.message)}. Check that Spring Boot is running.</div>`;
    el("accounts-table").innerHTML = `<div class="empty-state">${escapeHtml(error.message)}</div>`;
  }
}
function renderStats() {
  const total = accounts.reduce((sum,a)=>sum+Number(a.balance||0),0);
  el("total-balance").textContent = money(total);
  el("total-accounts").textContent = accounts.length;
  el("transaction-count").textContent = transactions.length;
}
function renderAccounts() {
  const preview = el("account-preview");
  if (!accounts.length) preview.innerHTML = '<div class="empty-state">No accounts yet. Create your first account.</div>';
  else preview.innerHTML = accounts.slice(0,4).map(a=>`<div class="account-row" data-account="${escapeHtml(a.accountNumber)}"><div><div class="account-name">${escapeHtml(a.holderName)}</div><div class="account-number">${escapeHtml(a.accountNumber)}</div></div><div class="account-balance">${money(a.balance)}</div></div>`).join("");
  el("accounts-table").innerHTML = accounts.length ? `<div class="table-responsive"><table class="table"><thead><tr><th>ACCOUNT HOLDER</th><th>ACCOUNT NUMBER</th><th>EMAIL</th><th>BALANCE</th><th></th></tr></thead><tbody>${accounts.map(a=>`<tr><td><b>${escapeHtml(a.holderName)}</b></td><td>${escapeHtml(a.accountNumber)}</td><td>${escapeHtml(a.email)}</td><td><b>${money(a.balance)}</b></td><td><button class="text-button choose-account" data-account="${escapeHtml(a.accountNumber)}">Select</button></td></tr>`).join("")}</tbody></table></div>` : '<div class="empty-state">No accounts found.</div>';
}
function renderAccountOptions() {
  const select = el("transaction-account");
  select.innerHTML = '<option value="">Select account</option>' + accounts.map(a=>`<option value="${escapeHtml(a.accountNumber)}">${escapeHtml(a.holderName)} · ${escapeHtml(a.accountNumber)}</option>`).join("");
  select.value = selectedAccount || "";
}
async function loadTransactions(accountNumber) {
  if (!accountNumber) { transactions=[]; renderTransactions([]); return; }
  try {
    transactions = await api(`/api/accounts/${encodeURIComponent(accountNumber)}/transactions`);
    renderTransactions(transactions);
    renderStats();
  } catch(error) {
    transactions=[];
    renderTransactions([]);
    toast(`Could not load transactions: ${error.message}`);
  }
}
function renderTransactions(rows) {
  const target = el("transactions-table");
  const recent = el("recent-transactions");
  const markup = rows.length ? `<div class="table-responsive"><table class="table"><thead><tr><th>TYPE</th><th>AMOUNT</th><th>SOURCE</th><th>DESTINATION</th><th>DATE</th></tr></thead><tbody>${rows.map(t=>`<tr><td><span class="status-pill">${escapeHtml(t.type)}</span></td><td class="${t.type==='DEPOSIT'?'amount-positive':t.type==='WITHDRAWAL'?'amount-negative':''}">${money(t.amount)}</td><td>${escapeHtml(t.sourceAccount || "—")}</td><td>${escapeHtml(t.destinationAccount || "—")}</td><td>${escapeHtml(formatDate(t.createdAt))}</td></tr>`).join("")}</tbody></table></div>` : '<div class="empty-state">No transactions found for this account.</div>';
  target.innerHTML = markup;
  recent.innerHTML = rows.length ? `<div class="table-responsive"><table class="table"><thead><tr><th>TYPE</th><th>AMOUNT</th><th>DATE</th></tr></thead><tbody>${rows.slice(0,5).map(t=>`<tr><td>${escapeHtml(t.type)}</td><td class="${t.type==='DEPOSIT'?'amount-positive':t.type==='WITHDRAWAL'?'amount-negative':''}">${money(t.amount)}</td><td>${escapeHtml(formatDate(t.createdAt))}</td></tr>`).join("")}</tbody></table></div>` : '<div class="empty-state">No recent transactions for this account.</div>';
}
function formatDate(value) {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleString("en-IN",{dateStyle:"medium",timeStyle:"short"});
}
function showSection(name) {
  document.querySelectorAll(".page-section").forEach(s=>s.classList.add("d-none"));
  el(`${name}-section`).classList.remove("d-none");
  document.querySelectorAll(".nav-link").forEach(b=>b.classList.toggle("active",b.dataset.section===name));
  el("page-title").textContent = name==="overview" ? "Overview" : name==="accounts" ? "Accounts" : "Transactions";
}
function field(label,name,type="text",placeholder="",required=true) {
  return `<div class="mb-3"><label class="form-label" for="field-${name}">${label}</label><input class="form-control" id="field-${name}" name="${name}" type="${type}" placeholder="${placeholder}" ${required?"required":""} ${type==="number"?'min="0.01" step="0.01"':""}></div>`;
}
function openAction(action) {
  const titles = { "create-account":"Open a new account",deposit:"Deposit money",withdraw:"Withdraw money",transfer:"Transfer money" };
  el("modal-title").textContent = titles[action];
  el("form-error").textContent = "";
  const accountOptions = accounts.map(a=>`<option value="${escapeHtml(a.accountNumber)}" ${a.accountNumber===selectedAccount?"selected":""}>${escapeHtml(a.holderName)} · ${escapeHtml(a.accountNumber)}</option>`).join("");
  let fields = "";
  if (action==="create-account") fields = field("Account holder name","holderName","text","Full name") + field("Email address","email","email","name@example.com");
  if (action==="deposit" || action==="withdraw") fields = `<div class="mb-3"><label class="form-label">Account</label><select class="form-select" name="accountNumber" required>${accountOptions}</select></div>` + field("Amount (INR)","amount","number","0.00");
  if (action==="transfer") fields = `<div class="mb-3"><label class="form-label">From account</label><select class="form-select" name="accountNumber" required>${accountOptions}</select></div>` + field("Destination account number","destinationAccount","text","Enter recipient account number") + field("Amount (INR)","amount","number","0.00");
  el("modal-fields").innerHTML = fields;
  el("submit-action").textContent = action==="create-account" ? "Create account" : "Confirm";
  el("bank-form").dataset.action = action;
  modal.show();
}
async function submitAction(event) {
  event.preventDefault();
  const form = event.currentTarget;
  const data = Object.fromEntries(new FormData(form).entries());
  const action = form.dataset.action;
  const button = el("submit-action");
  button.disabled = true; button.textContent = "Processing…";
  el("form-error").textContent = "";
  try {
    if (action==="create-account") {
      await api("/api/accounts",{method:"POST",body:JSON.stringify({holderName:data.holderName,email:data.email})});
      toast("Account created successfully.");
    } else if (action==="deposit" || action==="withdraw") {
      const endpoint = action==="deposit" ? "deposit" : "withdraw";
      await api(`/api/accounts/${encodeURIComponent(data.accountNumber)}/${endpoint}`,{method:"POST",body:JSON.stringify({amount:data.amount})});
      selectedAccount = data.accountNumber;
      toast(action==="deposit" ? "Deposit completed." : "Withdrawal completed.");
    } else if (action==="transfer") {
      await api(`/api/accounts/${encodeURIComponent(data.accountNumber)}/transfer`,{method:"POST",body:JSON.stringify({destinationAccount:data.destinationAccount,amount:data.amount})});
      selectedAccount = data.accountNumber;
      toast("Transfer completed successfully.");
    }
    modal.hide();
    await loadAccounts();
  } catch(error) {
    el("form-error").textContent = error.message;
  } finally {
    button.disabled = false;
    button.textContent = action==="create-account" ? "Create account" : "Confirm";
  }
}
document.addEventListener("click", event=>{
  const section = event.target.closest("[data-section]");
  if (section) showSection(section.dataset.section);
  const opener = event.target.closest("[data-open]");
  if (opener) openAction(opener.dataset.open);
  const account = event.target.closest("[data-account]");
  if (account) {
    selectedAccount = account.dataset.account;
    renderAccountOptions();
    loadTransactions(selectedAccount);
    toast("Account selected.");
  }
});
el("transaction-account").addEventListener("change",event=>{
  selectedAccount=event.target.value;
  loadTransactions(selectedAccount);
});
el("bank-form").addEventListener("submit",submitAction);
modal = new bootstrap.Modal(el("bankModal"));
loadAccounts();
