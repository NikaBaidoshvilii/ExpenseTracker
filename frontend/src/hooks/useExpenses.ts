import React, { useEffect, useState } from "react";
import { getFilterQuery, readErrors, sendJson } from "../api";
import type { CategoryTotal, ExpenseRequest, ExpenseResponse, FormValues } from "../types";

const emptyForm: FormValues = { title: "", amount: "", category: "", date: "" };

export function useExpenses(month: string, year: string, category: string, onSessionExpired: () => void) {
  const [expenses, setExpenses] = useState<ExpenseResponse[]>([]);
  const [expensesRefresh, setExpensesRefresh] = useState(0);
  const [summary, setSummary] = useState<CategoryTotal[]>([]);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [form, setForm] = useState<FormValues>(emptyForm);
  const [errors, setErrors] = useState<string[]>([]);
  const [editingId, setEditingId] = useState<number | null>(null);

  useEffect(() => {
    fetch(`/expenses${getFilterQuery(month, year, category)}`)
      .then(async (response) => {
        if (response.status === 401) {
          onSessionExpired();
          return;
        }

        if (!response.ok) {
          setLoadError("Could not load your expenses. Please refresh the page.");
          return;
        }

        const data: ExpenseResponse[] = await response.json();
        setExpenses(data);
      })
      .catch(() => setLoadError("Could not reach the server. Check your connection and refresh the page."));
  }, [month, year, category, expensesRefresh, onSessionExpired]);

  useEffect(() => {
    fetch(`/expenses/summary${getFilterQuery(month, year)}`)
      .then(async (response) => {
        if (response.status === 401) {
          onSessionExpired();
          return;
        }

        if (!response.ok) {
          setLoadError("Could not load the summary. Please refresh the page.");
          return;
        }

        const data: CategoryTotal[] = await response.json();
        setSummary(data);
      })
      .catch(() => setLoadError("Could not reach the server. Check your connection and refresh the page."));
  }, [month, year, expenses, onSessionExpired]);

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

    const response = await sendJson(url, method, expense);

    if (response.status === 401) {
      onSessionExpired();
      return;
    }

    if (!response.ok) {
      setErrors(await readErrors(response));
      return;
    }

    setExpensesRefresh(expensesRefresh + 1);
    resetForm();
  }

  async function handleDelete(id: number) {
    if (!confirm("Delete this expense?")) return;

    const response = await fetch(`/expenses/${id}`, { method: "DELETE" });

    if (response.status === 401) {
      onSessionExpired();
      return;
    }

    if (response.ok) {
      setExpenses(expenses.filter((expense) => expense.id !== id));
    }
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

  function resetForm() {
    setForm(emptyForm);
    setErrors([]);
    setEditingId(null);
  }

  return {
    expenses,
    summary,
    loadError,
    form,
    setForm,
    errors,
    isEditing: editingId !== null,
    handleSubmit,
    handleDelete,
    startEdit,
    resetForm,
  };
}
