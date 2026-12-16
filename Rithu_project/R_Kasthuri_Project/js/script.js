/* Personal Expense Tracker - R. Kasthuri | ARZIN AI
   Vanilla JavaScript: arrays/objects, DOM updates, validation, LocalStorage. */
"use strict";

const STORE_KEY = "arzin_expenses";
const BUDGET_KEY = "arzin_budget";
const CATEGORIES = ["Food", "Travel", "Bills", "Shopping", "Health", "Other"];

let expenses = [];   // array of {id, title, amount, category, date, note}
let budget = 0;      // monthly budget in rupees

const $ = (id) => document.getElementById(id);
const money = (n) => "₹" + Number(n).toLocaleString("en-IN", { maximumFractionDigits: 2 });
const today = () => new Date().toLocaleDateString("en-CA"); // YYYY-MM-DD

/* ---------- LocalStorage ---------- */
function save() {
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify(expenses));
    localStorage.setItem(BUDGET_KEY, String(budget));
  } catch (e) { /* storage unavailable: app still works for this session */ }
}

function load() {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (raw === null) return seedSampleData();   // first visit only
    expenses = JSON.parse(raw) || [];
    budget = Number(localStorage.getItem(BUDGET_KEY)) || 0;
  } catch (e) { expenses = []; budget = 0; }
}

function seedSampleData() {
  const daysAgo = (n) => { const d = new Date(); d.setDate(d.getDate() - n); return d.toLocaleDateString("en-CA"); };
  budget = 20000;
  expenses = [
    { id: 1, title: "Groceries", amount: 2450, category: "Food", date: daysAgo(1), note: "Weekly shopping" },
    { id: 2, title: "Electricity bill", amount: 1800, category: "Bills", date: daysAgo(2), note: "" },
    { id: 3, title: "Metro pass", amount: 900, category: "Travel", date: daysAgo(3), note: "Monthly" },
    { id: 4, title: "Running shoes", amount: 3200, category: "Shopping", date: daysAgo(5), note: "" },
    { id: 5, title: "Pharmacy", amount: 650, category: "Health", date: daysAgo(6), note: "Vitamins" }
  ];
  save();
}

/* ---------- Calculations ---------- */
const totalOf = (list) => list.reduce((sum, e) => sum + e.amount, 0);

function totalsByCategory() {
  const totals = {};
  CATEGORIES.forEach((c) => (totals[c] = 0));
  expenses.forEach((e) => { totals[e.category] = (totals[e.category] || 0) + e.amount; });
  return totals;
}

/* ---------- Rendering ---------- */
function renderCards() {
  const spent = totalOf(expenses);
  const remaining = budget - spent;
  const pct = budget > 0 ? (spent / budget) * 100 : 0;
  const level = budget <= 0 ? "" : pct >= 100 ? "bad" : pct >= 80 ? "warn" : "ok";

  $("cardBudget").textContent = money(budget);
  $("cardSpent").textContent = money(spent);
  $("cardCount").textContent = expenses.length + (expenses.length === 1 ? " expense" : " expenses");
  $("cardRemaining").textContent = money(remaining);
  $("cardPct").textContent = Math.round(pct) + "% of budget used";
  $("remainingCard").className = "card " + level;

  // Budget status: green below 80%, amber from 80%, red at 100% or more
  const bar = $("healthBar"), text = $("healthText");
  bar.style.width = Math.min(pct, 100) + "%";
  bar.className = "meter-fill " + level;
  text.className = "status " + level;
  $("meter").setAttribute("aria-valuenow", Math.min(Math.round(pct), 100));
  if (budget <= 0) text.textContent = "Set a monthly budget to start tracking.";
  else if (level === "bad") text.textContent = "Budget exceeded by " + money(spent - budget) + " (" + Math.round(pct) + "% used).";
  else if (level === "warn") text.textContent = "Warning: you have used " + Math.round(pct) + "% of your budget.";
  else text.textContent = "Healthy: " + Math.round(pct) + "% used, " + money(remaining) + " left.";
}

function renderTable() {
  const filter = $("filter").value;
  const list = expenses
    .filter((e) => filter === "All" || e.category === filter)
    .sort((a, b) => b.date.localeCompare(a.date));
  const body = $("expenseBody");
  body.innerHTML = "";

  list.forEach((e) => {
    const tr = document.createElement("tr");
    const cells = [e.title, e.category, e.date, money(e.amount)];
    cells.forEach((value, i) => {
      const td = document.createElement("td");
      if (i === 0) {
        td.textContent = value;
        if (e.note) { const s = document.createElement("small"); s.textContent = e.note; td.appendChild(s); }
      } else if (i === 1) {
        const pill = document.createElement("span"); pill.className = "pill"; pill.textContent = value; td.appendChild(pill);
      } else {
        td.textContent = value;
        if (i === 3) td.className = "num";
      }
      tr.appendChild(td);
    });
    const action = document.createElement("td");
    const del = document.createElement("button");
    del.type = "button"; del.className = "del"; del.textContent = "Delete";
    del.setAttribute("aria-label", "Delete " + e.title);
    del.addEventListener("click", () => deleteExpense(e.id));
    action.appendChild(del); tr.appendChild(action);
    body.appendChild(tr);
  });

  $("emptyMsg").hidden = list.length > 0;
  $("listTotal").textContent = (filter === "All" ? "All categories" : filter) +
    ": " + list.length + " shown, total " + money(totalOf(list));
}

function renderCategories() {
  const totals = totalsByCategory();
  const spent = totalOf(expenses);
  const list = $("catList");
  list.innerHTML = "";
  CATEGORIES.forEach((c) => {
    const share = spent > 0 ? (totals[c] / spent) * 100 : 0;
    const li = document.createElement("li");
    li.innerHTML = '<div class="cat-top"><span></span><span></span></div><div class="bar"><div></div></div><small></small>';
    li.querySelectorAll("span")[0].textContent = c;
    li.querySelectorAll("span")[1].textContent = money(totals[c]);
    li.querySelector(".bar > div").style.width = share + "%";
    li.querySelector("small").textContent = Math.round(share) + "% of spending";
    list.appendChild(li);
  });
}

function renderAll() { renderCards(); renderTable(); renderCategories(); }

/* ---------- Actions ---------- */
function deleteExpense(id) {
  expenses = expenses.filter((e) => e.id !== id);
  save(); renderAll();
}

function setError(field, message) {
  $(field + "Error").textContent = message;
  $(field).classList.toggle("invalid", message !== "");
}

function validateExpense(data) {
  let valid = true;
  setError("title", ""); setError("amount", ""); setError("category", ""); setError("date", "");
  if (data.title === "") { setError("title", "Enter a title for this expense."); valid = false; }
  if (!(data.amount > 0)) { setError("amount", "Amount must be greater than zero."); valid = false; }
  if (data.category === "") { setError("category", "Choose a category."); valid = false; }
  if (data.date === "") { setError("date", "Pick a date."); valid = false; }
  return valid;
}

function handleAddExpense(event) {
  event.preventDefault();
  const data = {
    id: Date.now(),
    title: $("title").value.trim(),
    amount: parseFloat($("amount").value),
    category: $("category").value,
    date: $("date").value,
    note: $("note").value.trim()
  };
  if (!validateExpense(data)) return;
  expenses.push(data);
  save(); renderAll();
  $("expenseForm").reset();
  $("date").value = today();
  $("title").focus();
}

function handleSetBudget(event) {
  event.preventDefault();
  const value = parseFloat($("budgetInput").value);
  if (!(value > 0)) { $("budgetError").textContent = "Budget must be greater than zero."; return; }
  $("budgetError").textContent = "";
  budget = value;
  $("budgetInput").value = "";
  save(); renderAll();
}

function exportCsv() {
  const quote = (v) => '"' + String(v).replace(/"/g, '""') + '"';
  const rows = [["Title", "Amount", "Category", "Date", "Note"]]
    .concat(expenses.map((e) => [e.title, e.amount, e.category, e.date, e.note]));
  const blob = new Blob([rows.map((r) => r.map(quote).join(",")).join("\n")], { type: "text/csv" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = "expenses.csv";
  link.click();
  URL.revokeObjectURL(link.href);
}

/* ---------- Init ---------- */
function init() {
  load();
  $("category").innerHTML = '<option value="">Select</option>' + CATEGORIES.map((c) => '<option>' + c + '</option>').join("");
  $("filter").innerHTML = '<option>All</option>' + CATEGORIES.map((c) => '<option>' + c + '</option>').join("");
  $("date").value = today();
  $("expenseForm").addEventListener("submit", handleAddExpense);
  $("budgetForm").addEventListener("submit", handleSetBudget);
  $("filter").addEventListener("change", renderTable);
  $("exportBtn").addEventListener("click", exportCsv);
  renderAll();
}
document.addEventListener("DOMContentLoaded", init);
