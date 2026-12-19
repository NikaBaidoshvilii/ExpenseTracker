record ExpenseRequest(string Title, decimal Amount, string Category, DateOnly Date);
record ExpenseResponse(int Id, string Title, decimal Amount, string Category, DateOnly Date)
{
    public static ExpenseResponse From(Expense e) => new(e.Id, e.Title, e.Amount, e.Category, e.Date);
}
record BudgetRequest(string Category, decimal Amount);
record BudgetResponse(int Id, string Category, decimal Amount)
{
    public static BudgetResponse From(Budget b) => new(b.Id, b.Category, b.Amount);
}
record BudgetStatus(int Id, string Category, decimal Budget, decimal Spent, decimal Remaining, decimal PercentUsed);
record OverallBudgetRequest(decimal Amount);
record OverallBudgetStatus(decimal? Budget, decimal Spent, decimal? Remaining, decimal? PercentUsed);
record CategoryTotal(string Category, decimal Total);