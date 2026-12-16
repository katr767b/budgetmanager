// En ny nøgle holder DKK-data adskilt fra den tidligere EUR-prototype.
const STORAGE_KEY = "budgetmanager-data-dkk-v1";

const defaultCategories = {
  income: ["Løn", "SU", "Anden indtægt"],
  expense: ["Husleje", "Afdrag på lån", "Rejser", "Mad", "Anden udgift"]
};

const monthFilter = document.getElementById("month-filter");
const transactionForm = document.getElementById("transaction-form");
const categoryForm = document.getElementById("category-form");
const transactionType = document.getElementById("transaction-type");
const transactionCategory = document.getElementById("transaction-category");
const transactionDate = document.getElementById("transaction-date");
const transactionStatus = document.getElementById("transaction-status");
const recurringCheckbox = document.getElementById("transaction-recurring");
const recurringHelp = document.getElementById("recurring-help");

function loadData() {
  try {
    const savedData = JSON.parse(localStorage.getItem(STORAGE_KEY));

    if (
      savedData &&
      Array.isArray(savedData.transactions) &&
      savedData.categories &&
      Array.isArray(savedData.categories.income) &&
      Array.isArray(savedData.categories.expense)
    ) {
      return savedData;
    }
  } catch (error) {
    console.warn("De gemte budgetdata kunne ikke indlæses.", error);
  }

  return {
    transactions: [],
    categories: {
      income: [...defaultCategories.income],
      expense: [...defaultCategories.expense]
    }
  };
}

const budgetData = loadData();

function saveData() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(budgetData));
}

function getTodayString() {
  const today = new Date();
  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, "0");
  const day = String(today.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function formatCurrency(amount) {
  return new Intl.NumberFormat("da-DK", {
    style: "currency",
    currency: "DKK"
  }).format(amount);
}

function formatDate(dateString) {
  return new Date(`${dateString}T12:00:00`).toLocaleDateString("da-DK", {
    day: "numeric",
    month: "short",
    year: "numeric"
  });
}

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, (character) => {
    const characters = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;"
    };
    return characters[character];
  });
}

function getSelectedMonth() {
  return monthFilter.value;
}

function getRecurringDate(startDate, selectedMonth) {
  const [year, month] = selectedMonth.split("-").map(Number);
  const startDay = Number(startDate.slice(8, 10));
  const lastDay = new Date(year, month, 0).getDate();
  const day = String(Math.min(startDay, lastDay)).padStart(2, "0");
  return `${selectedMonth}-${day}`;
}

function getTransactionsForMonth(selectedMonth) {
  return budgetData.transactions
    .filter((transaction) => {
      const startMonth = transaction.date.slice(0, 7);
      return transaction.recurring
        ? startMonth <= selectedMonth
        : startMonth === selectedMonth;
    })
    .map((transaction) => {
      if (!transaction.recurring) {
        return { ...transaction, displayDate: transaction.date, displayStatus: transaction.status };
      }

      return {
        ...transaction,
        displayDate: getRecurringDate(transaction.date, selectedMonth),
        displayStatus: "planned"
      };
    })
    .sort((first, second) => first.displayDate.localeCompare(second.displayDate));
}

function renderCategoryOptions() {
  const categories = budgetData.categories[transactionType.value];
  transactionCategory.innerHTML = categories
    .map((category) => `<option value="${escapeHTML(category)}">${escapeHTML(category)}</option>`)
    .join("");
}

function renderCategoryLists() {
  document.getElementById("expense-category-list").innerHTML = budgetData.categories.expense
    .map((category) => `<li>${escapeHTML(category)}</li>`)
    .join("");

  document.getElementById("income-category-list").innerHTML = budgetData.categories.income
    .map((category) => `<li>${escapeHTML(category)}</li>`)
    .join("");
}

function renderSummary(transactions) {
  const income = transactions
    .filter((transaction) => transaction.type === "income")
    .reduce((total, transaction) => total + transaction.amount, 0);

  const expenses = transactions
    .filter((transaction) => transaction.type === "expense")
    .reduce((total, transaction) => total + transaction.amount, 0);

  const plannedExpenses = transactions
    .filter((transaction) => transaction.type === "expense" && transaction.displayStatus === "planned")
    .reduce((total, transaction) => total + transaction.amount, 0);

  document.getElementById("summary-income").textContent = formatCurrency(income);
  document.getElementById("summary-expenses").textContent = formatCurrency(expenses);
  document.getElementById("summary-balance").textContent = formatCurrency(income - expenses);

  const warning = document.getElementById("budget-warning");
  const warningMessage = document.getElementById("warning-message");

  if (plannedExpenses > income) {
    warningMessage.textContent = `Dine planlagte udgifter er ${formatCurrency(plannedExpenses - income)} højere end dine forventede indtægter denne måned.`;
    warning.hidden = false;
  } else {
    warning.hidden = true;
  }
}

function renderComparisonChart(transactions) {
  const income = transactions
    .filter((transaction) => transaction.type === "income")
    .reduce((total, transaction) => total + transaction.amount, 0);

  const expenses = transactions
    .filter((transaction) => transaction.type === "expense")
    .reduce((total, transaction) => total + transaction.amount, 0);

  const largestValue = Math.max(income, expenses, 1);
  const chart = document.getElementById("comparison-chart");
  const rows = [
    { label: "Indtægter", amount: income, className: "" },
    { label: "Udgifter", amount: expenses, className: "expense" }
  ];

  chart.innerHTML = rows.map((row) => {
    const width = (row.amount / largestValue) * 100;
    return `
      <div class="chart-row">
        <span class="chart-label">${row.label}</span>
        <div class="chart-track"><div class="chart-fill ${row.className}" style="width: ${width}%"></div></div>
        <span class="chart-amount">${formatCurrency(row.amount)}</span>
      </div>`;
  }).join("");
}

function renderCategoryChart(transactions) {
  const expenses = transactions.filter((transaction) => transaction.type === "expense");
  const totalsByCategory = {};

  expenses.forEach((transaction) => {
    totalsByCategory[transaction.category] = (totalsByCategory[transaction.category] || 0) + transaction.amount;
  });

  const categoryTotals = Object.entries(totalsByCategory)
    .sort((first, second) => second[1] - first[1]);

  const totalExpenses = expenses.reduce((total, transaction) => total + transaction.amount, 0);
  const chart = document.getElementById("category-chart");

  if (categoryTotals.length === 0) {
    chart.innerHTML = '<p class="chart-empty">Der er ingen udgifter registreret for denne måned.</p>';
    return;
  }

  chart.innerHTML = categoryTotals.map(([category, amount]) => {
    const width = totalExpenses > 0 ? (amount / totalExpenses) * 100 : 0;
    return `
      <div class="chart-row">
        <span class="chart-label">${escapeHTML(category)}</span>
        <div class="chart-track"><div class="chart-fill expense" style="width: ${width}%"></div></div>
        <span class="chart-amount">${formatCurrency(amount)}</span>
      </div>`;
  }).join("");
}

function renderTransactions(transactions) {
  const tableBody = document.getElementById("transaction-table-body");
  const emptyMessage = document.getElementById("empty-transactions");
  const transactionCount = document.getElementById("transaction-count");

  transactionCount.textContent = `${transactions.length} ${transactions.length === 1 ? "postering" : "posteringer"}`;
  emptyMessage.hidden = transactions.length > 0;

  tableBody.innerHTML = transactions.map((transaction) => {
    const sign = transaction.type === "income" ? "+" : "−";
    const amountClass = transaction.type === "income" ? "income" : "expense";
    const statusLabel = transaction.recurring
      ? "Gentages månedligt"
      : transaction.displayStatus === "actual"
        ? "Faktisk"
        : "Planlagt";
    const statusClass = transaction.displayStatus === "planned" ? "planned" : "";

    return `
      <tr>
        <td data-label="Beskrivelse">${escapeHTML(transaction.name)}</td>
        <td data-label="Kategori">${escapeHTML(transaction.category)}</td>
        <td data-label="Dato">${formatDate(transaction.displayDate)}</td>
        <td data-label="Status"><span class="status-pill ${statusClass}">${statusLabel}</span></td>
        <td data-label="Beløb" class="amount-cell ${amountClass}">${sign}${formatCurrency(transaction.amount)}</td>
      </tr>`;
  }).join("");
}

function renderApp() {
  const transactions = getTransactionsForMonth(getSelectedMonth());
  renderSummary(transactions);
  renderComparisonChart(transactions);
  renderCategoryChart(transactions);
  renderTransactions(transactions);
  renderCategoryLists();
  renderCategoryOptions();
}

transactionType.addEventListener("change", renderCategoryOptions);
monthFilter.addEventListener("change", renderApp);

recurringCheckbox.addEventListener("change", () => {
  transactionStatus.disabled = recurringCheckbox.checked;
  recurringHelp.hidden = !recurringCheckbox.checked;
  if (recurringCheckbox.checked) {
    transactionStatus.value = "planned";
  }
});

transactionForm.addEventListener("submit", (event) => {
  event.preventDefault();

  const formData = new FormData(transactionForm);
  const name = formData.get("name").trim();
  const amount = Number(formData.get("amount"));
  const date = formData.get("date");
  const recurring = recurringCheckbox.checked;
  const status = recurring ? "planned" : formData.get("status");

  if (!name || !Number.isFinite(amount) || amount <= 0 || !date) {
    alert("Indtast en beskrivelse, et gyldigt beløb og en dato.");
    return;
  }

  if (status === "actual" && date > getTodayString()) {
    alert("Fremtidige posteringer skal markeres som planlagte.");
    return;
  }

  if (status === "planned" && date < getTodayString() && !recurring) {
    alert("Planlagte posteringer skal have en fremtidig dato.");
    return;
  }

  budgetData.transactions.push({
    id: Date.now(),
    name,
    amount,
    type: formData.get("type"),
    category: formData.get("category"),
    date,
    status,
    recurring
  });

  saveData();
  transactionForm.reset();
  transactionDate.value = getTodayString();
  transactionStatus.disabled = false;
  recurringHelp.hidden = true;
  monthFilter.value = date.slice(0, 7);
  renderApp();
});

categoryForm.addEventListener("submit", (event) => {
  event.preventDefault();

  const nameInput = document.getElementById("new-category-name");
  const typeInput = document.getElementById("new-category-type");
  const name = nameInput.value.trim();
  const type = typeInput.value;
  const alreadyExists = budgetData.categories[type]
    .some((category) => category.toLowerCase() === name.toLowerCase());

  if (!name) {
    return;
  }

  if (alreadyExists) {
    alert("Denne kategori findes allerede.");
    return;
  }

  budgetData.categories[type].push(name);
  saveData();
  categoryForm.reset();
  renderApp();
});

monthFilter.value = getTodayString().slice(0, 7);
transactionDate.value = getTodayString();
renderApp();
