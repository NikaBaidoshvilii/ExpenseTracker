import React, { useEffect, useState } from "react";
import { getFilterQuery, readErrors, sendJson } from "../api";
import { useExpenses } from "../hooks/useExpenses";
import type { BudgetFormValues, BudgetRequest, BudgetStatus, TotalBudgetStatus } from "../types";
import BudgetForm from "./BudgetForm";
import BudgetList from "./BudgetList";
import ExpenseForm from "./ExpenseForm";
import ExpenseList from "./ExpenseList";
import Filters from "./Filters";
import SummaryChart from "./SummaryChart";
import TotalBudgetForm from "./TotalBudgetForm";

const emptyBudgetForm: BudgetFormValues = { category: "", amount: "" };

interface DashboardProps {
  userEmail: string;
  onLogOut: () => void;
  onSessionExpired: () => void;
}

function Dashboard({ userEmail, onLogOut, onSessionExpired }: DashboardProps) {
  const [loadError, setLoadError] = useState<string | null>(null);
  const [filterMonth, setFilterMonth] = useState("");
  const [filterYear, setFilterYear] = useState("");
  const [filterCategory, setFilterCategory] = useState("");
  const {
    expenses,
    summary,
    loadError: expensesError,
    form,
    setForm,
    errors,
    isEditing,
    handleSubmit,
    handleDelete,
    startEdit,
    resetForm,
  } = useExpenses(filterMonth, filterYear, filterCategory, onSessionExpired);
  const [budgetStatus, setBudgetStatus] = useState<BudgetStatus[]>([]);
  const [budgetForm, setBudgetForm] = useState<BudgetFormValues>(emptyBudgetForm);
  const [totalBudget, setTotalBudget] = useState<TotalBudgetStatus | null>(null);
  const [budgetErrors, setBudgetErrors] = useState<string[]>([]);
  const [isAddingBudget, setIsAddingBudget] = useState(false);
  const [editingBudgetId, setEditingBudgetId] = useState<number | null>(null);
  const [budgetRefresh, setBudgetRefresh] = useState(0);
  const [totalBudgetAmount, setTotalBudgetAmount] = useState("");
  const [totalBudgetErrors, setTotalBudgetErrors] = useState<string[]>([]);
  const [isEditingTotal, setIsEditingTotal] = useState(false);

  useEffect(() => {
    fetch(`/budgets/status${getFilterQuery(filterMonth, filterYear)}`)
      .then(async (response) => {
        if (response.status === 401) {
          onSessionExpired();
          return;
        }

        if (!response.ok) {
          setLoadError("Could not load your budgets. Please refresh the page.");
          return;
        }

        const data: BudgetStatus[] = await response.json();
        setBudgetStatus(data);
      })
      .catch(() => setLoadError("Could not reach the server. Check your connection and refresh the page."));

    fetch(`/budgets/total${getFilterQuery(filterMonth, filterYear)}`)
      .then(async (response) => {
        if (response.status === 401) return;

        if (!response.ok) {
          setLoadError("Could not load your total budget. Please refresh the page.");
          return;
        }

        const data: TotalBudgetStatus = await response.json();
        setTotalBudget(data);
      })
      .catch(() => setLoadError("Could not reach the server. Check your connection and refresh the page."));
  }, [filterMonth, filterYear, expenses, budgetRefresh, onSessionExpired]);

  async function handleBudgetSubmit(e: React.SubmitEvent<HTMLFormElement>) {
    e.preventDefault();

    const budget: BudgetRequest = {
      category: budgetForm.category,
      amount: Number(budgetForm.amount),
    };

    const url = editingBudgetId === null ? "/budgets" : `/budgets/${editingBudgetId}`;
    const method = editingBudgetId === null ? "POST" : "PUT";
    const response = await sendJson(url, method, budget);

    if (response.status === 401) {
      onSessionExpired();
      return;
    }

    if (response.status === 409) {
      const message: string = await response.json();
      setBudgetErrors([message]);
      return;
    }

    if (!response.ok) {
      setBudgetErrors(await readErrors(response));
      return;
    }

    resetBudgetForm();
    setBudgetRefresh(budgetRefresh + 1);
  }

  async function handleBudgetDelete(id: number) {
    if (!confirm("Delete this budget?")) return;

    const response = await fetch(`/budgets/${id}`, { method: "DELETE" });

    if (response.status === 401) {
      onSessionExpired();
      return;
    }

    if (response.ok) {
      if (id === editingBudgetId) resetBudgetForm();
      setBudgetRefresh(budgetRefresh + 1);
    }
  }

  async function handleTotalBudgetSubmit(e: React.SubmitEvent<HTMLFormElement>) {
    e.preventDefault();

    const response = await sendJson("/budgets/total", "PUT", { amount: Number(totalBudgetAmount) });

    if (response.status === 401) {
      onSessionExpired();
      return;
    }

    if (!response.ok) {
      setTotalBudgetErrors(await readErrors(response));
      return;
    }

    resetTotalBudgetForm();
    setBudgetRefresh(budgetRefresh + 1);
  }

  async function handleTotalBudgetDelete() {
    if (!confirm("Delete the total budget?")) return;

    const response = await fetch("/budgets/total", { method: "DELETE" });

    if (response.status === 401) {
      onSessionExpired();
      return;
    }

    if (response.ok) {
      resetTotalBudgetForm();
      setBudgetRefresh(budgetRefresh + 1);
    }
  }

  function startTotalBudgetEdit() {
    if (totalBudget === null || totalBudget.budget === null) return;

    setTotalBudgetAmount(totalBudget.budget.toString());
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

  const unbudgetedSpending = summary.filter(
    (item) => !budgetStatus.some((b) => b.category.toLowerCase() === item.category.toLowerCase()),
  );

  return (
    <>
      <h1>Expense Tracker</h1>
      <div className="user-bar">
        <span>{userEmail}</span>
        <button type="button" onClick={onLogOut}>
          Log out
        </button>
      </div>
      {(expensesError !== null || loadError !== null) && (
        <ul className="errors">
          <li>{expensesError ?? loadError}</li>
        </ul>
      )}
      <ExpenseForm
        values={form}
        onChange={setForm}
        errors={errors}
        isEditing={isEditing}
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
      {(budgetStatus.length > 0 || (totalBudget !== null && totalBudget.budget !== null)) && (
        <BudgetList
          budgets={budgetStatus}
          total={totalBudget}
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
        totalBudget?.budget === null && (
          <button type="button" onClick={() => setIsEditingTotal(true)}>
            Set total budget
          </button>
        )
      )}
    </>
  );
}

export default Dashboard;
