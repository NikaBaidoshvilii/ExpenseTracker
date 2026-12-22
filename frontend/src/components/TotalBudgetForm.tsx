import type React from "react";

interface TotalBudgetFormProps {
  amount: string;
  onChange: (amount: string) => void;
  errors: string[];
  onSubmit: (e: React.SubmitEvent<HTMLFormElement>) => void;
  onCancel: () => void;
}

function TotalBudgetForm({ amount, onChange, errors, onSubmit, onCancel }: TotalBudgetFormProps) {
  return (
    <>
      <ul className="errors">
        {errors.map((error) => (
          <li key={error}>{error}</li>
        ))}
      </ul>
      <form className="expense-form" onSubmit={onSubmit}>
        <input
          type="number"
          step="0.01"
          value={amount}
          onChange={(e) => onChange(e.target.value)}
          placeholder="Amount per month"
          aria-label="Total budget per month"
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

export default TotalBudgetForm;
