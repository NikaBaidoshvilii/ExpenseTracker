import type { BudgetStatus } from "../types";
import "./BudgetList.css";

interface BudgetListProps {
  budgets: BudgetStatus[];
}

function BudgetList({ budgets }: BudgetListProps) {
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
      {budgets.length === 0 ? (
        <p>No budgets yet.</p>
      ) : (
        <div>
          {budgets.map((b) => (
            <div key={b.category} className="budget-row">
              <span>
                {b.category}: {b.spent.toFixed(2)} / {b.budget.toFixed(2)} ({b.percentUsed}%)
              </span>
              <div className="budget-track">
                <div
                  className={`budget-fill ${getColor(b.percentUsed)}`}
                  style={{ width: `${Math.min(b.percentUsed, 100)}%` }}
                ></div>
              </div>
            </div>
          ))}
        </div>
      )}
    </>
  );
}

export default BudgetList;
