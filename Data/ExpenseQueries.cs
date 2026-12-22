static class ExpenseQueries
{
    public static IQueryable<Expense> InMonth(this IQueryable<Expense> query, int? month, int? year)
    {
        if (month is not null)
        {
            query = query.Where(e => e.Date.Month == month);
        }

        if (year is not null)
        {
            query = query.Where(e => e.Date.Year == year);
        }

        return query;
    }
}