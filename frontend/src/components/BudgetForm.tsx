import type React from "react";
import type { BudgetFormValues, CategoryTotal } from "../types";
import "./BudgetForm.css";

interface BudgetFormProps {
  values: BudgetFormValues;
  onChange: (values: BudgetFormValues) => void;
  errors: string[];
  onSubmit: (e: React.SubmitEvent<HTMLFormElement>) => void;
  onCancel: () => void;
  unbudgetedSpending: CategoryTotal[];
}

function BudgetForm({ values, onChange, errors, onSubmit, onCancel, unbudgetedSpending }: BudgetFormProps) {
  return (
    <>
      <ul className="errors">
        {errors.map((error) => (
          <li key={error}>{error}</li>
        ))}
      </ul>
      <form className="expense-form" onSubmit={onSubmit}>
        <input
          type="text"
          value={values.category}
          onChange={(e) => onChange({ ...values, category: e.target.value })}
          placeholder="Category"
          aria-label="Budget Category"
        />
        <input
          type="number"
          step="0.01"
          value={values.amount}
          onChange={(e) => onChange({ ...values, amount: e.target.value })}
          placeholder="Amount"
          aria-label="Budget Amount"
        />
        <button type="submit" className="submit-button">
          Save
        </button>
        <button type="button" onClick={onCancel}>
          Cancel
        </button>
      </form>
      {unbudgetedSpending.length > 0 && (
        <div className="budget-suggestions">
          <span>Spending without a budget:</span>
          {unbudgetedSpending.map((item) => (
            <button
              key={item.category}
              type="button"
              className="suggestion"
              onClick={() => onChange({ ...values, category: item.category })}
            >
              {item.category} · {item.total.toFixed(2)}
            </button>
          ))}
        </div>
      )}
    </>
  );
}

export default BudgetForm;
