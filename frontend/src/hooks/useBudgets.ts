import React, { useEffect, useState } from "react";
import { getFilterQuery, readErrors, sendJson } from "../api";
import type { BudgetFormValues, BudgetRequest, BudgetStatus, ExpenseResponse, TotalBudgetStatus } from "../types";

const emptyBudgetForm: BudgetFormValues = { category: "", amount: "" };

export function useBudgets(month: string, year: string, expenses: ExpenseResponse[], onSessionExpired: () => void) {
  const [loadError, setLoadError] = useState<string | null>(null);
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
    fetch(`/budgets/status${getFilterQuery(month, year)}`)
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

    fetch(`/budgets/total${getFilterQuery(month, year)}`)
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
  }, [month, year, expenses, budgetRefresh, onSessionExpired]);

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

  return {
    loadError,
    budgetStatus,
    budgetForm,
    setBudgetForm,
    budgetErrors,
    isBudgetFormOpen: isAddingBudget || editingBudgetId !== null,
    setIsAddingBudget,
    handleBudgetSubmit,
    handleBudgetDelete,
    startBudgetEdit,
    resetBudgetForm,
    totalBudget,
    totalBudgetAmount,
    setTotalBudgetAmount,
    totalBudgetErrors,
    isEditingTotal,
    setIsEditingTotal,
    handleTotalBudgetSubmit,
    handleTotalBudgetDelete,
    startTotalBudgetEdit,
    resetTotalBudgetForm,
  };
}
