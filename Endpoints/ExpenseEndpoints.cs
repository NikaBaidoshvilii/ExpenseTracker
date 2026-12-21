using Microsoft.EntityFrameworkCore;
using System.Security.Claims;

static class ExpenseEndpoints
{
    public static void MapExpenseEndpoints(this WebApplication app)
    {
        var group = app.MapGroup("/expenses").RequireAuthorization();

        group.MapGet("", async (int? month, int? year, string? category, AppDbContext db, ClaimsPrincipal user) =>
        {
            var userId = user.FindFirstValue(ClaimTypes.NameIdentifier)!;

            if (month is not null && (month < 1 || month > 12))
            {
                return Results.ValidationProblem(new Dictionary<string, string[]>
                {
                    ["month"] = ["Month must be between 1 and 12."]
                });
            }

            var query = db.Expenses.Where(e => e.UserId == userId);

            if (month is not null)
            {
                query = query.Where(e => e.Date.Month == month);
            }

            if (year is not null)
            {
                query = query.Where(e => e.Date.Year == year);
            }

            if (category is not null)
            {
                query = query.Where(e => e.Category.ToLower() == category.ToLower());
            }

            return Results.Ok(await query.OrderByDescending(e => e.Date).ThenByDescending(e => e.Id).Select(e => ExpenseResponse.From(e)).ToListAsync());
        });

        group.MapGet("/{id}", async (int id, AppDbContext db, ClaimsPrincipal user) =>
        {
            var userId = user.FindFirstValue(ClaimTypes.NameIdentifier)!;

            var expense = await db.Expenses.FirstOrDefaultAsync(e => e.Id == id && e.UserId == userId);

            if (expense is null)
            {
                return Results.NotFound();
            }

            return Results.Ok(ExpenseResponse.From(expense));
        });

        group.MapGet("/summary", async (int? month, int? year, AppDbContext db, ClaimsPrincipal user) =>
        {
            var userId = user.FindFirstValue(ClaimTypes.NameIdentifier)!;

            if (month is not null && (month < 1 || month > 12))
            {
                return Results.ValidationProblem(new Dictionary<string, string[]>
                {
                    ["month"] = ["Month must be between 1 and 12."]
                });
            }

            var query = db.Expenses.Where(e => e.UserId == userId);

            if (month is not null)
            {
                query = query.Where(e => e.Date.Month == month);
            }

            if (year is not null)
            {
                query = query.Where(e => e.Date.Year == year);
            }

            var expenses = await query.ToListAsync();
            return Results.Ok(expenses.GroupBy(e => e.Category.ToLower()).Select(g => new CategoryTotal(g.First().Category, g.Sum(e => e.Amount))).ToList());
        });

        group.MapPost("", async (ExpenseRequest request, AppDbContext db, ClaimsPrincipal user) =>
        {
            var userId = user.FindFirstValue(ClaimTypes.NameIdentifier)!;

            var errors = ExpenseValidation.Validate(request);
            if (errors.Count > 0)
            {
                return Results.ValidationProblem(errors);
            }

            var expense = new Expense { Title = request.Title, Amount = request.Amount, Category = request.Category.Trim(), Date = request.Date, UserId = userId };
            db.Expenses.Add(expense);

            await db.SaveChangesAsync();

            return Results.Created($"/expenses/{expense.Id}", ExpenseResponse.From(expense));
        });

        group.MapPut("/{id}", async (int id, ExpenseRequest request, AppDbContext db, ClaimsPrincipal user) =>
        {
            var userId = user.FindFirstValue(ClaimTypes.NameIdentifier)!;

            var errors = ExpenseValidation.Validate(request);
            if (errors.Count > 0)
            {
                return Results.ValidationProblem(errors);
            }

            var expense = await db.Expenses.FirstOrDefaultAsync(e => e.Id == id && e.UserId == userId);
            if (expense is null)
            {
                return Results.NotFound();
            }

            expense.Title = request.Title;
            expense.Amount = request.Amount;
            expense.Category = request.Category.Trim();
            expense.Date = request.Date;

            await db.SaveChangesAsync();

            return Results.NoContent();
        });

        group.MapDelete("/{id}", async (int id, AppDbContext db, ClaimsPrincipal user) =>
        {
            var userId = user.FindFirstValue(ClaimTypes.NameIdentifier)!;

            var expense = await db.Expenses.FirstOrDefaultAsync(e => e.Id == id && e.UserId == userId);

            if (expense is null)
            {
                return Results.NotFound();
            }

            db.Expenses.Remove(expense);

            await db.SaveChangesAsync();

            return Results.NoContent();
        });
    }
}