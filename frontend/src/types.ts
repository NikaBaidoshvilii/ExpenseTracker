export interface ExpenseRequest {
  title: string;
  amount: number;
  category: string;
  date: string;
}

export interface ExpenseResponse extends ExpenseRequest {
  id: number;
}

export interface CategoryTotal {
  category: string;
  total: number;
}

export interface BudgetRequest {
  category: string;
  amount: number;
}

export interface BudgetResponse extends BudgetRequest {
  id: number;
}

export interface BudgetStatus {
  id: number;
  category: string;
  budget: number;
  spent: number;
  remaining: number;
  percentUsed: number;
}

export interface OverallBudgetStatus {
  budget: number | null;
  spent: number;
  remaining: number | null;
  percentUsed: number | null;
}

export interface FormValues {
  title: string;
  amount: string;
  category: string;
  date: string;
}

export interface BudgetFormValues {
  category: string;
  amount: string;
}

export interface ValidationProblem {
  errors: Record<string, string[]>;
}

export interface UserInfo {
  email: string;
}
