using System.Security.Claims;
using Microsoft.EntityFrameworkCore;

static class BudgetEndpoints
{
    public static void MapBudgetEndpoints(this WebApplication app)
    {
        var group = app.MapGroup("/budgets").RequireAuthorization();

        group.MapGet("", async (AppDbContext db, ClaimsPrincipal user) =>
        {
            var userId = user.FindFirstValue(ClaimTypes.NameIdentifier)!;

            var budgets = await db.Budgets
                .Where(b => b.UserId == userId)
                .Select(b => BudgetResponse.From(b))
                .ToListAsync();

            return Results.Ok(budgets);
        });

        group.MapGet("/status", async (int? month, int? year, AppDbContext db, ClaimsPrincipal user) =>
        {
            var userId = user.FindFirstValue(ClaimTypes.NameIdentifier)!;

            var today = DateOnly.FromDateTime(DateTime.Today);
            var selectedMonth = month ?? today.Month;
            var selectedYear = year ?? today.Year;

            if (selectedMonth < 1 || selectedMonth > 12)
            {
                return Results.ValidationProblem(new Dictionary<string, string[]>
                {
                    ["month"] = ["Month must be between 1 and 12."]
                });
            }

            var budgets = await db.Budgets.Where(b => b.UserId == userId).OrderBy(b => b.Category).ToListAsync();

            var expenses = await db.Expenses
                .Where(e => e.UserId == userId && e.Date.Month == selectedMonth && e.Date.Year == selectedYear)
                .ToListAsync();

            var status = budgets.Select(b =>
            {
                var spent = expenses
                    .Where(e => e.Category.Trim().ToLower() == b.Category.ToLower())
                    .Sum(e => e.Amount);

                var remaining = b.Amount - spent;
                var percentUsed = Math.Round(spent / b.Amount * 100, 1);

                return new BudgetStatus(b.Id, b.Category, b.Amount, spent, remaining, percentUsed);
            }).ToList();

            return Results.Ok(status);
        });

        group.MapGet("/overall", async (int? month, int? year, AppDbContext db, ClaimsPrincipal user) =>
        {
            var userId = user.FindFirstValue(ClaimTypes.NameIdentifier)!;

            var today = DateOnly.FromDateTime(DateTime.Today);
            var selectedMonth = month ?? today.Month;
            var selectedYear = year ?? today.Year;

            if (selectedMonth < 1 || selectedMonth > 12)
            {
                return Results.ValidationProblem(new Dictionary<string, string[]>
                {
                    ["month"] = ["Month must be between 1 and 12."]
                });
            }

            var settings = await db.UserSettings.FirstOrDefaultAsync(s => s.UserId == userId);
            var budget = settings?.MonthlyBudget;

            var spent = await db.Expenses
                .Where(e => e.UserId == userId && e.Date.Month == selectedMonth && e.Date.Year == selectedYear)
                .SumAsync(e => e.Amount);

            if (budget is null)
            {
                return Results.Ok(new OverallBudgetStatus(null, spent, null, null));
            }

            var remaining = budget.Value - spent;
            var percentUsed = Math.Round(spent / budget.Value * 100, 1);

            return Results.Ok(new OverallBudgetStatus(budget, spent, remaining, percentUsed));
        });

        group.MapPut("/overall", async (OverallBudgetRequest request, AppDbContext db, ClaimsPrincipal user) =>
        {
            var userId = user.FindFirstValue(ClaimTypes.NameIdentifier)!;

            if (request.Amount <= 0)
            {
                return Results.ValidationProblem(new Dictionary<string, string[]>
                {
                    ["Amount"] = ["Amount must be greater than 0."]
                });
            }

            var settings = await db.UserSettings.FirstOrDefaultAsync(s => s.UserId == userId);
            if (settings is null)
            {
                settings = new UserSettings { UserId = userId };
                db.UserSettings.Add(settings);
            }

            settings.MonthlyBudget = request.Amount;

            await db.SaveChangesAsync();

            return Results.NoContent();
        });

        group.MapDelete("/overall", async (AppDbContext db, ClaimsPrincipal user) =>
        {
            var userId = user.FindFirstValue(ClaimTypes.NameIdentifier)!;

            var settings = await db.UserSettings.FirstOrDefaultAsync(s => s.UserId == userId);
            if (settings is not null)
            {
                settings.MonthlyBudget = null;
                await db.SaveChangesAsync();
            }

            return Results.NoContent();
        });

        group.MapPost("", async (BudgetRequest request, AppDbContext db, ClaimsPrincipal user) =>
        {
            var userId = user.FindFirstValue(ClaimTypes.NameIdentifier)!;

            var errors = BudgetValidation.Validate(request);
            if (errors.Count > 0)
            {
                return Results.ValidationProblem(errors);
            }

            var category = request.Category.Trim();

            var exists = await db.Budgets.AnyAsync(b => b.UserId == userId && b.Category.ToLower() == category.ToLower());
            if (exists)
            {
                return Results.Conflict($"You already have a budget for '{category}'.");
            }

            var budget = new Budget { Category = category, Amount = request.Amount, UserId = userId };
            db.Budgets.Add(budget);

            await db.SaveChangesAsync();

            return Results.Created($"/budgets/{budget.Id}", BudgetResponse.From(budget));
        });

        group.MapPut("/{id}", async (int id, BudgetRequest request, AppDbContext db, ClaimsPrincipal user) =>
        {
            var userId = user.FindFirstValue(ClaimTypes.NameIdentifier)!;

            var errors = BudgetValidation.Validate(request);
            if (errors.Count > 0)
            {
                return Results.ValidationProblem(errors);
            }

            var budget = await db.Budgets.FirstOrDefaultAsync(b => b.Id == id && b.UserId == userId);
            if (budget is null)
            {
                return Results.NotFound();
            }

            var category = request.Category.Trim();

            var exists = await db.Budgets.AnyAsync(b => b.UserId == userId && b.Id != id && b.Category.ToLower() == category.ToLower());
            if (exists)
            {
                return Results.Conflict($"You already have a budget for '{category}'.");
            }

            budget.Category = category;
            budget.Amount = request.Amount;

            await db.SaveChangesAsync();

            return Results.NoContent();
        });

        group.MapDelete("/{id}", async (int id, AppDbContext db, ClaimsPrincipal user) =>
        {
            var userId = user.FindFirstValue(ClaimTypes.NameIdentifier)!;

            var budget = await db.Budgets.FirstOrDefaultAsync(b => b.Id == id && b.UserId == userId);

            if (budget is null)
            {
                return Results.NotFound();
            }

            db.Budgets.Remove(budget);

            await db.SaveChangesAsync();

            return Results.NoContent();
        });
    }
}