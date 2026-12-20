import React, { useState, useEffect } from "react";
import SummaryChart from "./components/SummaryChart";
import ExpenseList from "./components/ExpenseList";
import Filters from "./components/Filters";
import ExpenseForm from "./components/ExpenseForm";
import AuthForm from "./components/AuthForm";
import type {
  CategoryTotal,
  ExpenseRequest,
  ExpenseResponse,
  FormValues,
  UserInfo,
  ValidationProblem,
  BudgetStatus,
  OverallBudgetStatus,
  BudgetFormValues,
  BudgetRequest,
} from "./types";
import BudgetList from "./components/BudgetList";
import BudgetForm from "./components/BudgetForm";
import TotalBudgetForm from "./components/TotalBudgetForm";

const emptyForm: FormValues = { title: "", amount: "", category: "", date: "" };
const emptyBudgetForm: BudgetFormValues = { category: "", amount: "" };

const DEMO_EMAIL = "demo@expensetracker.dev";
const DEMO_PASSWORD = "Demo123!";

function App() {
  const [expenses, setExpenses] = useState<ExpenseResponse[]>([]);
  const [form, setForm] = useState<FormValues>(emptyForm);
  const [errors, setErrors] = useState<string[]>([]);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [filterMonth, setFilterMonth] = useState("");
  const [filterYear, setFilterYear] = useState("");
  const [filterCategory, setFilterCategory] = useState("");
  const [summary, setSummary] = useState<CategoryTotal[]>([]);
  const [budgetStatus, setBudgetStatus] = useState<BudgetStatus[]>([]);
  const [budgetForm, setBudgetForm] = useState<BudgetFormValues>(emptyBudgetForm);
  const [overallBudget, setOverallBudget] = useState<OverallBudgetStatus | null>(null);
  const [budgetErrors, setBudgetErrors] = useState<string[]>([]);
  const [isAddingBudget, setIsAddingBudget] = useState(false);
  const [editingBudgetId, setEditingBudgetId] = useState<number | null>(null);
  const [budgetRefresh, setBudgetRefresh] = useState(0);
  const [totalBudgetAmount, setTotalBudgetAmount] = useState("");
  const [totalBudgetErrors, setTotalBudgetErrors] = useState<string[]>([]);
  const [isEditingTotal, setIsEditingTotal] = useState(false);
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [authErrors, setAuthErrors] = useState<string[]>([]);
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);

  useEffect(() => {
    fetch("/auth/manage/info")
      .then(async (response) => {
        if (response.ok) {
          const info: UserInfo = await response.json();
          setUserEmail(info.email);
        }
      })
      .finally(() => setIsCheckingAuth(false));
  }, []);

  useEffect(() => {
    if (userEmail === null) return;

    fetch(`/expenses${getFilterQuery()}`).then(async (response) => {
      if (response.status === 401) {
        setUserEmail(null);
        setExpenses([]);
        return;
      }

      const data: ExpenseResponse[] = await response.json();
      setExpenses(data);
    });

    function getFilterQuery() {
      const params = new URLSearchParams();

      if (filterMonth) params.set("month", filterMonth);
      if (filterYear) params.set("year", filterYear);
      if (filterCategory) params.set("category", filterCategory);

      const text = params.toString();
      return text ? `?${text}` : "";
    }
  }, [filterMonth, filterYear, filterCategory, userEmail]);

  useEffect(() => {
    if (userEmail === null) return;

    fetch(`/expenses/summary${getFilterQuery()}`).then(async (response) => {
      if (response.status === 401) {
        setUserEmail(null);
        setSummary([]);
        return;
      }

      const data: CategoryTotal[] = await response.json();
      setSummary(data);
    });

    function getFilterQuery() {
      const params = new URLSearchParams();

      if (filterMonth) params.set("month", filterMonth);
      if (filterYear) params.set("year", filterYear);

      const text = params.toString();
      return text ? `?${text}` : "";
    }
  }, [filterMonth, filterYear, expenses, userEmail]);

  useEffect(() => {
    if (userEmail === null) return;

    fetch(`/budgets/status${getFilterQuery()}`).then(async (response) => {
      if (response.status === 401) {
        setUserEmail(null);
        setBudgetStatus([]);
        return;
      }

      const data: BudgetStatus[] = await response.json();
      setBudgetStatus(data);
    });

    fetch(`/budgets/overall${getFilterQuery()}`).then(async (response) => {
      if (!response.ok) return;

      const data: OverallBudgetStatus = await response.json();
      setOverallBudget(data);
    });

    function getFilterQuery() {
      const params = new URLSearchParams();

      if (filterMonth) params.set("month", filterMonth);
      if (filterYear) params.set("year", filterYear);

      const text = params.toString();
      return text ? `?${text}` : "";
    }
  }, [filterMonth, filterYear, expenses, userEmail, budgetRefresh]);

  async function handleSubmit(e: React.SubmitEvent<HTMLFormElement>) {
    e.preventDefault();

    const expense: ExpenseRequest = {
      title: form.title,
      amount: Number(form.amount),
      category: form.category,
      date: form.date,
    };

    const url = editingId === null ? "/expenses" : `/expenses/${editingId}`;
    const method = editingId === null ? "POST" : "PUT";

    const response = await fetch(url, {
      method: method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(expense),
    });

    if (response.status === 401) {
      clearSession();
      return;
    }

    if (!response.ok) {
      const problem: ValidationProblem = await response.json();
      setErrors(Object.values(problem.errors).flat());
      return;
    }

    if (editingId === null) {
      const created: ExpenseResponse = await response.json();
      setExpenses([...expenses, created]);
    } else {
      const updated: ExpenseResponse = { ...expense, id: editingId };
      setExpenses(expenses.map((item) => (item.id === editingId ? updated : item)));
    }

    resetForm();
  }

  async function handleDelete(id: number) {
    if (!confirm("Delete this expense?")) return;

    const response = await fetch(`/expenses/${id}`, { method: "DELETE" });

    if (response.status === 401) {
      clearSession();
      return;
    }

    if (response.ok) {
      setExpenses(expenses.filter((expense) => expense.id !== id));
    }
  }

  async function handleBudgetSubmit(e: React.SubmitEvent<HTMLFormElement>) {
    e.preventDefault();

    const budget: BudgetRequest = {
      category: budgetForm.category,
      amount: Number(budgetForm.amount),
    };

    const url = editingBudgetId === null ? "/budgets" : `/budgets/${editingBudgetId}`;
    const method = editingBudgetId === null ? "POST" : "PUT";
    const response = await fetch(url, {
      method: method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(budget),
    });

    if (response.status === 401) {
      clearSession();
      return;
    }

    if (response.status === 409) {
      const message: string = await response.json();
      setBudgetErrors([message]);
      return;
    }

    if (!response.ok) {
      const problem: ValidationProblem = await response.json();
      setBudgetErrors(Object.values(problem.errors).flat());
      return;
    }

    resetBudgetForm();
    setBudgetRefresh(budgetRefresh + 1);
  }

  async function handleBudgetDelete(id: number) {
    if (!confirm("Delete this budget?")) return;

    const response = await fetch(`/budgets/${id}`, { method: "DELETE" });

    if (response.status === 401) {
      clearSession();
      return;
    }

    if (response.ok) {
      if (id === editingBudgetId) resetBudgetForm();
      setBudgetRefresh(budgetRefresh + 1);
    }
  }

  async function handleTotalBudgetSubmit(e: React.SubmitEvent<HTMLFormElement>) {
    e.preventDefault();

    const response = await fetch("/budgets/overall", {
      method: "PUT",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ amount: Number(totalBudgetAmount) }),
    });

    if (response.status === 401) {
      clearSession();
      return;
    }

    if (!response.ok) {
      const problem: ValidationProblem = await response.json();
      setTotalBudgetErrors(Object.values(problem.errors).flat());
      return;
    }

    resetTotalBudgetForm();
    setBudgetRefresh(budgetRefresh + 1);
  }

  async function handleTotalBudgetDelete() {
    if (!confirm("Delete the total budget?")) return;

    const response = await fetch("/budgets/overall", { method: "DELETE" });

    if (response.status === 401) {
      clearSession();
      return;
    }

    if (response.ok) {
      resetTotalBudgetForm();
      setBudgetRefresh(budgetRefresh + 1);
    }
  }

  function startTotalBudgetEdit() {
    if (overallBudget === null || overallBudget.budget === null) return;

    setTotalBudgetAmount(overallBudget.budget.toString());
    setTotalBudgetErrors([]);
    setIsEditingTotal(true);
  }

  function startBudgetEdit(budget: BudgetStatus) {
    setBudgetForm({
      category: budget.category,
      amount: budget.budget.toString(),
    });

    setEditingBudgetId(budget.id);
    setBudgetErrors([]);
  }

  function startEdit(expense: ExpenseResponse) {
    setForm({
      title: expense.title,
      amount: expense.amount.toString(),
      category: expense.category,
      date: expense.date,
    });

    setEditingId(expense.id);
    setErrors([]);
  }

  async function logIn(loginEmail: string, loginPassword: string) {
    const response = await fetch("/auth/login?useCookies=true", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: loginEmail, password: loginPassword }),
    });

    if (!response.ok) {
      setAuthErrors(["Wrong email or password."]);
      return;
    }

    setUserEmail(loginEmail);
    setPassword("");
    setAuthErrors([]);
  }

  async function handleLogin(e: React.SubmitEvent<HTMLFormElement>) {
    e.preventDefault();
    await logIn(email, password);
  }

  async function handleDemoLogin() {
    await logIn(DEMO_EMAIL, DEMO_PASSWORD);
  }

  async function handleRegister() {
    const response = await fetch("/auth/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });

    if (!response.ok) {
      const problem: ValidationProblem = await response.json();
      setAuthErrors(Object.values(problem.errors).flat());
      return;
    }

    await logIn(email, password);
  }

  function clearSession() {
    setUserEmail(null);
    setExpenses([]);
    setSummary([]);
    setBudgetStatus([]);
    setOverallBudget(null);
    resetForm();
    resetBudgetForm();
    resetTotalBudgetForm();
  }

  async function handleLogout() {
    await fetch("/auth/logout", { method: "POST" });
    clearSession();
  }

  function resetForm() {
    setForm(emptyForm);
    setErrors([]);
    setEditingId(null);
  }

  function resetBudgetForm() {
    setBudgetForm(emptyBudgetForm);
    setBudgetErrors([]);
    setIsAddingBudget(false);
    setEditingBudgetId(null);
  }

  function resetTotalBudgetForm() {
    setTotalBudgetAmount("");
    setTotalBudgetErrors([]);
    setIsEditingTotal(false);
  }

  if (isCheckingAuth) {
    return <p className="loading">Loading...</p>;
  }

  if (userEmail === null) {
    return (
      <>
        <h1 className="auth-title">Expense Tracker</h1>
        <AuthForm
          email={email}
          password={password}
          onEmailChange={setEmail}
          onPasswordChange={setPassword}
          errors={authErrors}
          onLogin={handleLogin}
          onRegister={handleRegister}
          onDemoLogin={handleDemoLogin}
        />
      </>
    );
  }

  const unbudgetedSpending = summary.filter(
    (item) => !budgetStatus.some((b) => b.category.toLowerCase() === item.category.toLowerCase()),
  );

  return (
    <>
      <h1>Expense Tracker</h1>
      <div className="user-bar">
        <span>{userEmail}</span>
        <button type="button" onClick={handleLogout}>
          Log out
        </button>
      </div>
      <ExpenseForm
        values={form}
        onChange={setForm}
        errors={errors}
        isEditing={editingId !== null}
        onSubmit={handleSubmit}
        onCancel={resetForm}
      />
      <Filters
        month={filterMonth}
        year={filterYear}
        category={filterCategory}
        onMonthChange={setFilterMonth}
        onYearChange={setFilterYear}
        onCategoryChange={setFilterCategory}
      />
      <ExpenseList expenses={expenses} onEdit={startEdit} onDelete={handleDelete} />
      <SummaryChart summary={summary} />
      {(budgetStatus.length > 0 || (overallBudget !== null && overallBudget.budget !== null)) && (
        <BudgetList
          budgets={budgetStatus}
          overall={overallBudget}
          month={filterMonth}
          year={filterYear}
          onDelete={handleBudgetDelete}
          onEdit={startBudgetEdit}
          onEditTotal={startTotalBudgetEdit}
          onDeleteTotal={handleTotalBudgetDelete}
        />
      )}
      {isAddingBudget || editingBudgetId !== null ? (
        <BudgetForm
          values={budgetForm}
          onChange={setBudgetForm}
          errors={budgetErrors}
          onSubmit={handleBudgetSubmit}
          onCancel={resetBudgetForm}
          unbudgetedSpending={unbudgetedSpending}
        />
      ) : (
        <button type="button" className="add-budget-button" onClick={() => setIsAddingBudget(true)}>
          {budgetStatus.length === 0 ? "Set up a budget" : "Add budget"}
        </button>
      )}
      {isEditingTotal ? (
        <TotalBudgetForm
          amount={totalBudgetAmount}
          onChange={setTotalBudgetAmount}
          errors={totalBudgetErrors}
          onSubmit={handleTotalBudgetSubmit}
          onCancel={resetTotalBudgetForm}
        />
      ) : (
        overallBudget?.budget === null && (
          <button type="button" onClick={() => setIsEditingTotal(true)}>
            Set total budget
          </button>
        )
      )}
    </>
  );
}

export default App;
