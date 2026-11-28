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