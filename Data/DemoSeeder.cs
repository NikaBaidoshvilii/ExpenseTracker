using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;

static class DemoSeeder
{
    public const string DemoEmail = "demo@expensetracker.dev";
    public const string DemoPassword = "Demo123!";

    public static async Task SeedAsync(IServiceProvider services)
    {
        var userManager = services.GetRequiredService<UserManager<IdentityUser>>();

        var user = await userManager.FindByEmailAsync(DemoEmail);
        if (user == null)
        {
            user = new IdentityUser { UserName = DemoEmail, Email = DemoEmail };
            var result = await userManager.CreateAsync(user, DemoPassword);

            if (!result.Succeeded)
            {
                var errors = string.Join(", ", result.Errors.Select(e => e.Description));
                throw new Exception($"Could not create the demo user: {errors}");
            }
        }

        var db = services.GetRequiredService<AppDbContext>();
        var today = DateOnly.FromDateTime(DateTime.Today);

        DateOnly DateIn(int monthsAgo, int day)
        {
            if (monthsAgo == 0 && day > today.Day)
            {
                day = today.Day;
            }

            return new DateOnly(today.Year, today.Month, day).AddMonths(-monthsAgo);
        }

        await db.Expenses.Where(e => e.UserId == user.Id).ExecuteDeleteAsync();
        await db.Budgets.Where(b => b.UserId == user.Id).ExecuteDeleteAsync();
        await db.UserSettings.Where(s => s.UserId == user.Id).ExecuteDeleteAsync();

        db.Expenses.AddRange(
            new Expense { Title = "Rent", Amount = 450m, Category = "Housing", Date = DateIn(0, 1), UserId = user.Id },
            new Expense { Title = "Groceries", Amount = 54.20m, Category = "Food", Date = DateIn(0, 3), UserId = user.Id },
            new Expense { Title = "Bus card top-up", Amount = 20m, Category = "Transport", Date = DateIn(0, 4), UserId = user.Id },
            new Expense { Title = "Electricity bill", Amount = 38.75m, Category = "Utilities", Date = DateIn(0, 6), UserId = user.Id },
            new Expense { Title = "Cinema tickets", Amount = 32m, Category = "Entertainment", Date = DateIn(0, 9), UserId = user.Id },
            new Expense { Title = "Coffee with friends", Amount = 12.50m, Category = "Food", Date = DateIn(0, 12), UserId = user.Id },
            new Expense { Title = "Pharmacy", Amount = 17.90m, Category = "Health", Date = DateIn(0, 15), UserId = user.Id },
            new Expense { Title = "Rent", Amount = 450m, Category = "Housing", Date = DateIn(1, 1), UserId = user.Id },
            new Expense { Title = "Internet", Amount = 30m, Category = "Utilities", Date = DateIn(1, 8), UserId = user.Id },
            new Expense { Title = "Taxi", Amount = 9.80m, Category = "Transport", Date = DateIn(1, 11), UserId = user.Id },
            new Expense { Title = "Groceries", Amount = 61.40m, Category = "Food", Date = DateIn(1, 16), UserId = user.Id },
            new Expense { Title = "Concert", Amount = 65m, Category = "Entertainment", Date = DateIn(2, 17), UserId = user.Id }
        );

        db.Budgets.AddRange(
            new Budget { Category = "Food", Amount = 150m, UserId = user.Id },
            new Budget { Category = "Transport", Amount = 50m, UserId = user.Id },
            new Budget { Category = "Utilities", Amount = 80m, UserId = user.Id },
            new Budget { Category = "Entertainment", Amount = 40m, UserId = user.Id },
            new Budget { Category = "Housing", Amount = 400m, UserId = user.Id }
        );

        await db.SaveChangesAsync();
    }
}