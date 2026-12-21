import type { BudgetStatus, TotalBudgetStatus } from "../types";
import "./BudgetList.css";

interface BudgetListProps {
  budgets: BudgetStatus[];
  total: TotalBudgetStatus | null;
  month: string;
  year: string;
  onDelete: (id: number) => void;
  onEdit: (budget: BudgetStatus) => void;
  onEditTotal: () => void;
  onDeleteTotal: () => void;
}

function BudgetList({ budgets, total, month, year, onDelete, onEdit, onEditTotal, onDeleteTotal }: BudgetListProps) {
  function getColor(percent: number) {
    if (percent > 100) {
      return "red";
    } else if (percent >= 75) {
      return "orange";
    } else {
      return "green";
    }
  }

  const categorySum = budgets.reduce((sum, budget) => sum + budget.budget, 0);
  const totalBudget = total?.budget ?? categorySum;
  const totalSpent = total?.spent ?? 0;
  const totalLeft = totalBudget - totalSpent;
  const totalPercent = totalBudget > 0 ? Math.round((totalSpent / totalBudget) * 1000) / 10 : 0;
  const isOverTotal = total !== null && total.budget !== null && categorySum > total.budget;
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
      <div className="budget-row total-row">
        <div className="budget-header">
          <p className="budget-total">
            Total: {totalSpent.toFixed(2)} / {totalBudget.toFixed(2)} ({totalPercent}%),{" "}
            {totalLeft < 0 ? `${(-totalLeft).toFixed(2)} over` : `${totalLeft.toFixed(2)} left`}
          </p>
          {total !== null && total.budget !== null && (
            <div className="budget-actions">
              <button type="button" onClick={onEditTotal}>
                Edit
              </button>
              <button type="button" className="delete-button" onClick={onDeleteTotal}>
                Delete
              </button>
            </div>
          )}
        </div>
        <div className="budget-track">
          <div
            className={`budget-fill ${getColor(totalPercent)}`}
            style={{ width: `${Math.min(totalPercent, 100)}%` }}
          ></div>
        </div>
        {isOverTotal && (
          <p className="budget-warning">
            Your category budgets ({categorySum.toFixed(2)} in total) are more than your total budget of{" "}
            {totalBudget.toFixed(2)}.
          </p>
        )}
      </div>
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
