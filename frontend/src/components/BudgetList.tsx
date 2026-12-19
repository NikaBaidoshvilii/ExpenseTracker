import type { BudgetStatus } from "../types";
import "./BudgetList.css";

interface BudgetListProps {
  budgets: BudgetStatus[];
  month: string;
  year: string;
  onDelete: (id: number) => void;
  onEdit: (budget: BudgetStatus) => void;
}

function BudgetList({ budgets, month, year, onDelete, onEdit }: BudgetListProps) {
  function getColor(percent: number) {
    if (percent > 100) {
      return "red";
    } else if (percent >= 75) {
      return "orange";
    } else {
      return "green";
    }
  }

  const totalSpent = budgets.reduce((sum, budget) => sum + budget.spent, 0);
  const totalBudget = budgets.reduce((sum, budget) => sum + budget.budget, 0);
  const today = new Date();
  const selectedMonth = month === "" ? today.getMonth() + 1 : Number(month);
  const selectedYear = year === "" ? today.getFullYear() : Number(year);
  const monthLabel = new Date(selectedYear, selectedMonth - 1).toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
  });

  return (
    <>
      <h2>Budgets: {monthLabel}</h2>
      <p className="budget-total">
        Total: {totalSpent.toFixed(2)} / {totalBudget.toFixed(2)}
      </p>
      <div>
        {budgets.map((budget) => (
          <div key={budget.id} className="budget-row">
            <div className="budget-header">
              <span>
                {budget.category}: {budget.spent.toFixed(2)} / {budget.budget.toFixed(2)} ({budget.percentUsed}%)
              </span>
              <div className="budget-actions">
                <button type="button" onClick={() => onEdit(budget)}>
                  Edit
                </button>
                <button type="button" className="delete-button" onClick={() => onDelete(budget.id)}>
                  Delete
                </button>
              </div>
            </div>
            <div className="budget-track">
              <div
                className={`budget-fill ${getColor(budget.percentUsed)}`}
                style={{ width: `${Math.min(budget.percentUsed, 100)}%` }}
              ></div>
            </div>
          </div>
        ))}
      </div>
    </>
  );
}

export default BudgetList;
