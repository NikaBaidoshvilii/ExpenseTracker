import type { BudgetStatus } from "../types";
import "./BudgetList.css";

interface BudgetListProps {
  budgets: BudgetStatus[];
  onDelete: (id: number) => void;
  onEdit: (budget: BudgetStatus) => void;
}

function BudgetList({ budgets, onDelete, onEdit }: BudgetListProps) {
  function getColor(percent: number) {
    if (percent > 100) {
      return "red";
    } else if (percent >= 75) {
      return "orange";
    } else {
      return "green";
    }
  }

  return (
    <>
      <h2>Budgets</h2>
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
