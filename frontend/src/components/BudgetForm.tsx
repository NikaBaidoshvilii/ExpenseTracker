import type React from "react";
import type { BudgetFormValues } from "../types";

interface BudgetFormProps {
  values: BudgetFormValues;
  onChange: (values: BudgetFormValues) => void;
  errors: string[];
  onSubmit: (e: React.SubmitEvent<HTMLFormElement>) => void;
  onCancel: () => void;
}

function BudgetForm({ values, onChange, errors, onSubmit, onCancel }: BudgetFormProps) {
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
        />
        <input
          type="number"
          step="0.01"
          value={values.amount}
          onChange={(e) => onChange({ ...values, amount: e.target.value })}
          placeholder="Amount"
        />
        <button type="submit" className="submit-button">
          Save
        </button>
        <button type="button" onClick={onCancel}>
          Cancel
        </button>
      </form>
    </>
  );
}

export default BudgetForm;
