let transactions = JSON.parse(localStorage.getItem("data")) || [];
let budget = Number(localStorage.getItem("budget")) || 0;

transactions = transactions.map(t => {
    const timestamp = t.ts || (t.date ? new Date(t.date).getTime() : Date.now());
    return {
        id: t.id || Date.now(),
        desc: t.desc || "Unknown",
        amount: typeof t.amount === 'number' ? t.amount : Number(t.amount) || 0,
        category: t.category || 'Other',
        date: t.date || new Date(timestamp).toLocaleString(),
        ts: timestamp
    };
});

function saveData() {
    localStorage.setItem("data", JSON.stringify(transactions));
}

function addTransaction() {
    let desc = document.getElementById("desc").value.trim();
    const amountValue = document.getElementById("amount").value.trim();
    let amount = Number(amountValue);
    let category = document.getElementById("category").value;

    // Enhanced validation
    if (desc === "") {
        alert("Please enter a description");
        document.getElementById("desc").focus();
        return;
    }
    if (amountValue === "" || isNaN(amount)) {
        alert("Please enter a valid amount");
        document.getElementById("amount").focus();
        return;
    }
    if (amount === 0) {
        alert("Amount cannot be zero");
        document.getElementById("amount").focus();
        return;
    }
    if (desc.length > 100) {
        alert("Description is too long (max 100 characters)");
        document.getElementById("desc").focus();
        return;
    }

    let transaction = {
        id: Date.now(),
        desc: desc,
        amount: amount,
        category: category,
        date: new Date().toLocaleString(),
        ts: Date.now()
    };

    transactions.push(transaction);
    saveData();
    showData();

    document.getElementById("desc").value = "";
    document.getElementById("amount").value = "";
    document.getElementById("category").value = "Other";
}

let lastDeletedTransaction = null;
let undoTimeout = null;

function deleteTransaction(id) {
    const index = transactions.findIndex(t => t.id === id);
    if (index === -1) return;

    lastDeletedTransaction = transactions[index];
    transactions.splice(index, 1);
    saveData();
    showData();
    showUndoNotice();
}

function showUndoNotice() {
    const undoNotice = document.getElementById('undo-notice');
    if (!lastDeletedTransaction) return;

    undoNotice.innerHTML = `Deleted "${lastDeletedTransaction.desc}" <button id="undo-btn">Undo</button>`;
    undoNotice.style.display = 'block';

    document.getElementById('undo-btn').addEventListener('click', undoDelete);
    clearTimeout(undoTimeout);
    undoTimeout = setTimeout(hideUndoNotice, 5000);
}

function undoDelete() {
    if (!lastDeletedTransaction) return;

    transactions.push(lastDeletedTransaction);
    lastDeletedTransaction = null;
    saveData();
    showData();
    hideUndoNotice();
}

function hideUndoNotice() {
    const undoNotice = document.getElementById('undo-notice');
    undoNotice.style.display = 'none';
    undoNotice.innerHTML = '';
    clearTimeout(undoTimeout);
}

function resetAllData() {
    const confirmed = confirm('Are you sure you want to delete all transactions? This cannot be undone.');
    if (!confirmed) return;
    transactions = [];
    saveData();
    showData();
    hideUndoNotice();
}

function exportToCSV() {
    if (transactions.length === 0) {
        alert('No transactions to export');
        return;
    }

    const csvContent = [
        ['Date', 'Description', 'Category', 'Amount', 'Type'],
        ...transactions.map(t => [
            new Date(t.ts).toLocaleDateString(),
            t.desc,
            t.category,
            Math.abs(t.amount),
            t.amount > 0 ? 'Income' : 'Expense'
        ])
    ].map(row => row.map(field => `"${field}"`).join(',')).join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `expense-tracker-${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
}

function setBudget() {
    const newBudget = prompt('Enter monthly budget amount:', budget);
    if (newBudget !== null && !isNaN(Number(newBudget)) && Number(newBudget) >= 0) {
        budget = Number(newBudget);
        localStorage.setItem("budget", budget);
        document.getElementById("budget-display").textContent = budget;
        showData(); // Refresh to update any budget-related styling
    }
}

function showData() {
    const list = document.getElementById("list");
    list.innerHTML = "";

    const searchText = document.getElementById('search').value.toLowerCase();
    const filterCategory = document.getElementById('filter-category').value;
    const fromDateValue = document.getElementById('from-date').value;
    const toDateValue = document.getElementById('to-date').value;

    let income = 0;
    let expense = 0;

    const filteredTransactions = transactions.filter(t => {
        const category = t.category || 'Other';
        const timestamp = t.ts || new Date(t.date).getTime();
        const matchesSearch = t.desc.toLowerCase().includes(searchText) || category.toLowerCase().includes(searchText);
        const matchesCategory = filterCategory === '' || category === filterCategory;

        let matchesDate = true;
        if (fromDateValue) {
            matchesDate = matchesDate && new Date(timestamp) >= new Date(fromDateValue + 'T00:00:00');
        }
        if (toDateValue) {
            matchesDate = matchesDate && new Date(timestamp) <= new Date(toDateValue + 'T23:59:59');
        }

        return matchesSearch && matchesCategory && matchesDate;
    });

    filteredTransactions.forEach(t => {
        const li = document.createElement("li");
        const isExpense = t.amount < 0;
        const category = t.category || 'Other';
        const displayDate = t.date || new Date(t.ts || Date.now()).toLocaleString();

        li.innerHTML = `
        <div class="item">
            <div class="left">
                <div class="desc">${t.desc}</div>
                <div class="meta">
                    <span class="category-badge category-${category.toLowerCase()}">${category}</span>
                    <span class="date">${displayDate}</span>
                </div>
            </div>
            <div class="right">
                <span class="amount ${isExpense ? 'expense' : 'income'}">
                    ${isExpense ? '-' : '+'}$${Math.abs(t.amount)}
                </span>
                <button class="delete" onclick="deleteTransaction(${t.id})">🗑️</button>
            </div>
        </div>
        `;

        list.appendChild(li);

        if (t.amount > 0) {
            income += t.amount;
        } else {
            expense += Math.abs(t.amount);
        }
    });

    document.getElementById("income").textContent = income;
    document.getElementById("expense").textContent = expense;
    document.getElementById("balance").textContent = income - expense;
    document.getElementById("budget-display").textContent = budget;

    // Update expense card color based on budget
    const expenseCard = document.querySelector('.card.expense');
    if (budget > 0 && expense > budget) {
        expenseCard.style.borderLeftColor = '#ff5722';
        expenseCard.style.background = 'linear-gradient(135deg, #ffebee 0%, #ffcdd2 100%)';
    } else {
        expenseCard.style.borderLeftColor = '#f44336';
        expenseCard.style.background = '';
    }

    updateMonthSummary();
}

function updateMonthSummary() {
    const now = new Date();
    let monthIncome = 0;
    let monthExpense = 0;

    transactions.forEach(t => {
        const timestamp = t.ts || new Date(t.date).getTime();
        const txDate = new Date(timestamp);
        if (txDate.getFullYear() === now.getFullYear() && txDate.getMonth() === now.getMonth()) {
            if (t.amount > 0) monthIncome += t.amount;
            else monthExpense += Math.abs(t.amount);
        }
    });

    document.getElementById('month-income').textContent = monthIncome;
    document.getElementById('month-expense').textContent = monthExpense;
    document.getElementById('month-balance').textContent = monthIncome - monthExpense;

    // Update budget status
    const budgetStatus = document.getElementById('budget-status');
    if (budget > 0) {
        const remaining = budget - monthExpense;
        if (remaining >= 0) {
            budgetStatus.textContent = `Budget: $${remaining} remaining`;
            budgetStatus.style.color = '#4caf50';
        } else {
            budgetStatus.textContent = `Budget: $${Math.abs(remaining)} over`;
            budgetStatus.style.color = '#f44336';
        }
    } else {
        budgetStatus.textContent = '';
    }

    drawIncomeExpenseChart(monthIncome, monthExpense);
}

function drawIncomeExpenseChart(income, expense) {
    const canvas = document.getElementById('income-expense-chart');
    if (!canvas || !canvas.getContext) return;

    const ctx = canvas.getContext('2d');
    const width = canvas.width;
    const height = canvas.height;
    const centerX = width / 2;
    const centerY = height / 2;
    const radius = Math.min(width, height) / 2 - 20;

    ctx.clearRect(0, 0, width, height);

    const total = Math.max(income + expense, 1);
    const incomeAngle = (income / total) * Math.PI * 2;
    const expenseAngle = (expense / total) * Math.PI * 2;

    // income slice
    ctx.beginPath();
    ctx.moveTo(centerX, centerY);
    ctx.arc(centerX, centerY, radius, 0, incomeAngle);
    ctx.closePath();
    ctx.fillStyle = '#4caf50';
    ctx.fill();

    // expense slice
    ctx.beginPath();
    ctx.moveTo(centerX, centerY);
    ctx.arc(centerX, centerY, radius, incomeAngle, incomeAngle + expenseAngle);
    ctx.closePath();
    ctx.fillStyle = '#f44336';
    ctx.fill();

    // center donut
    const backgroundColor = getComputedStyle(document.body).getPropertyValue('--secondary-bg').trim() || '#ffffff';
    ctx.beginPath();
    ctx.fillStyle = backgroundColor;
    ctx.arc(centerX, centerY, radius * 0.5, 0, Math.PI * 2);
    ctx.fill();

    // draw totals
    ctx.fillStyle = '#222';
    ctx.font = 'bold 16px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('Income', centerX - 50, centerY - 8);
    ctx.fillStyle = '#4caf50';
    ctx.fillText(`$${income}`, centerX - 50, centerY + 16);
    ctx.fillStyle = '#222';
    ctx.fillText('Expense', centerX + 50, centerY - 8);
    ctx.fillStyle = '#f44336';
    ctx.fillText(`$${expense}`, centerX + 50, centerY + 16);
}

// Theme toggle functionality
const themeBtn = document.getElementById('theme-btn');
const body = document.body;

themeBtn.addEventListener('click', toggleTheme);

function toggleTheme() {
    body.classList.toggle('dark-theme');
    const isDark = body.classList.contains('dark-theme');
    themeBtn.textContent = isDark ? '☀️' : '🌙';
    localStorage.setItem('theme', isDark ? 'dark' : 'light');
}

// Load saved theme
const savedTheme = localStorage.getItem('theme');
if (savedTheme === 'dark') {
    body.classList.add('dark-theme');
    themeBtn.textContent = '☀️';
} else {
    themeBtn.textContent = '🌙';
}

showData();