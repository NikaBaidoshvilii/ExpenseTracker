import { useState } from "react";
import { useBudgets } from "../hooks/useBudgets";
import { useDebouncedValue } from "../hooks/useDebouncedValue";
import { useExpenses } from "../hooks/useExpenses";
import BudgetForm from "./BudgetForm";
import BudgetList from "./BudgetList";
import ExpenseForm from "./ExpenseForm";
import ExpenseList from "./ExpenseList";
import Filters from "./Filters";
import SummaryChart from "./SummaryChart";
import TotalBudgetForm from "./TotalBudgetForm";

interface DashboardProps {
  userEmail: string;
  onLogOut: () => void;
  onSessionExpired: () => void;
}

function Dashboard({ userEmail, onLogOut, onSessionExpired }: DashboardProps) {
  const [filterMonth, setFilterMonth] = useState("");
  const [filterYear, setFilterYear] = useState("");
  const [filterCategory, setFilterCategory] = useState("");
  const debouncedYear = useDebouncedValue(filterYear, 400);
  const debouncedCategory = useDebouncedValue(filterCategory, 400);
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
  } = useExpenses(filterMonth, debouncedYear, debouncedCategory, onSessionExpired);

  const {
    loadError: budgetsError,
    budgetStatus,
    budgetForm,
    setBudgetForm,
    budgetErrors,
    isBudgetFormOpen,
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
  } = useBudgets(filterMonth, debouncedYear, expenses, onSessionExpired);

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
      {(expensesError !== null || budgetsError !== null) && (
        <ul className="errors">
          <li>{expensesError ?? budgetsError}</li>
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
          year={debouncedYear}
          onDelete={handleBudgetDelete}
          onEdit={startBudgetEdit}
          onEditTotal={startTotalBudgetEdit}
          onDeleteTotal={handleTotalBudgetDelete}
        />
      )}
      {isBudgetFormOpen ? (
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
