using System.Net;
using System.Net.Http.Json;

namespace ExpenseTracker.Tests;

public class BudgetTests(TestFactory factory) : IClassFixture<TestFactory>
{
    private readonly HttpClient _client = factory.CreateClient();

    [Fact]
    public async Task CreateBudget_ValidData_ReturnsCreated()
    {
        await _client.LoginAsync();

        var response = await _client.PostAsJsonAsync("/budgets", new { amount = 50, category = "Food" });

        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
    }

    [Fact]
    public async Task CreateBudget_DuplicateCategory_ReturnsConflict()
    {
        await _client.LoginAsync();

        await _client.PostAsJsonAsync("/budgets", new { amount = 100, category = "Food" });

        var response = await _client.PostAsJsonAsync("/budgets", new { amount = 200, category = " food " });

        Assert.Equal(HttpStatusCode.Conflict, response.StatusCode);
    }

    [Fact]
    public async Task CreateBudget_EmptyCategory_ReturnsBadRequest()
    {
        await _client.LoginAsync();

        var response = await _client.PostAsJsonAsync("/budgets", new { amount = 50, category = "" });

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task UpdateBudget_OtherUsersBudget_ReturnsNotFound()
    {
        await _client.LoginAsync();

        var response = await _client.PostAsJsonAsync("/budgets", new { amount = 100, category = "Food" });

        var created = await response.Content.ReadFromJsonAsync<BudgetResponse>();
        Assert.NotNull(created);

        await _client.LoginAsync();

        var updateResponse = await _client.PutAsJsonAsync($"/budgets/{created.Id}", new { amount = 500, category = "Food" });

        Assert.Equal(HttpStatusCode.NotFound, updateResponse.StatusCode);
    }

    [Fact]
    public async Task UpdateBudget_SameCategory_ChangesAmount()
    {
        await _client.LoginAsync();

        var response = await _client.PostAsJsonAsync("/budgets", new { amount = 100, category = "Food" });
        var created = await response.Content.ReadFromJsonAsync<BudgetResponse>();
        Assert.NotNull(created);

        var updateResponse = await _client.PutAsJsonAsync($"/budgets/{created.Id}", new { amount = 250, category = "Food" });
        Assert.Equal(HttpStatusCode.NoContent, updateResponse.StatusCode);

        var budgets = await _client.GetFromJsonAsync<List<BudgetResponse>>("/budgets");
        Assert.NotNull(budgets);

        var budget = Assert.Single(budgets);
        Assert.Equal(250m, budget.Amount);
    }

    [Fact]
    public async Task DeleteBudget_RemovesBudget()
    {
        await _client.LoginAsync();

        var response = await _client.PostAsJsonAsync("/budgets", new { amount = 100, category = "Food" });
        var created = await response.Content.ReadFromJsonAsync<BudgetResponse>();
        Assert.NotNull(created);

        var deleteResponse = await _client.DeleteAsync($"/budgets/{created.Id}");
        Assert.Equal(HttpStatusCode.NoContent, deleteResponse.StatusCode);

        var budgets = await _client.GetFromJsonAsync<List<BudgetResponse>>("/budgets");
        Assert.NotNull(budgets);
        Assert.Empty(budgets);
    }

    [Fact]
    public async Task DeleteBudget_OtherUsersBudget_ReturnsNotFound()
    {
        await _client.LoginAsync();

        var response = await _client.PostAsJsonAsync("/budgets", new { amount = 100, category = "Food" });
        var created = await response.Content.ReadFromJsonAsync<BudgetResponse>();
        Assert.NotNull(created);

        await _client.LoginAsync();

        var deleteResponse = await _client.DeleteAsync($"/budgets/{created.Id}");
        Assert.Equal(HttpStatusCode.NotFound, deleteResponse.StatusCode);
    }

    [Fact]
    public async Task GetBudgetStatus_CalculatesSpentRemainingPercent()
    {
        await _client.LoginAsync();

        var response = await _client.PostAsJsonAsync("/budgets", new { amount = 100, category = "Food" });

        var created = await response.Content.ReadFromJsonAsync<BudgetResponse>();
        Assert.NotNull(created);

        await _client.PostAsJsonAsync("/expenses", new { title = "Groceries", amount = 30, category = "Food", date = "2026-10-05" });

        await _client.PostAsJsonAsync("/expenses", new { title = "Restaurant", amount = 45, category = "food", date = "2026-10-20" });

        await _client.PostAsJsonAsync("/expenses", new { title = "Big shop", amount = 100, category = "Food", date = "2026-09-15" });

        var getResponse = await _client.GetAsync("/budgets/status?month=10&year=2026");
        var fetched = await getResponse.Content.ReadFromJsonAsync<List<BudgetStatus>>();
        Assert.NotNull(fetched);

        var status = Assert.Single(fetched);

        Assert.Equal(75m, status.Spent);
        Assert.Equal(25m, status.Remaining);
        Assert.Equal(75m, status.PercentUsed);

        Assert.Equal(created.Id, status.Id);
    }

    [Fact]
    public async Task GetTotalBudget_CountsAllCategories()
    {
        await _client.LoginAsync();

        await _client.PutAsJsonAsync("/budgets/total", new { amount = 100 });

        await _client.PostAsJsonAsync("/expenses", new { title = "Groceries", amount = 30, category = "Food", date = "2026-10-05" });

        await _client.PostAsJsonAsync("/expenses", new { title = "Sneakers", amount = 40, category = "Shopping", date = "2026-10-12" });

        await _client.PostAsJsonAsync("/expenses", new { title = "Big shop", amount = 50, category = "Food", date = "2026-09-15" });

        var response = await _client.GetAsync("/budgets/total?month=10&year=2026");
        var status = await response.Content.ReadFromJsonAsync<TotalBudgetStatus>();
        Assert.NotNull(status);

        Assert.Equal(100m, status.Budget);
        Assert.Equal(70m, status.Spent);
        Assert.Equal(30m, status.Remaining);
        Assert.Equal(70m, status.PercentUsed);
    }

    [Fact]
    public async Task GetTotalBudget_NoMonth_UsesCurrentMonth()
    {
        await _client.LoginAsync();

        var today = DateOnly.FromDateTime(DateTime.Today);

        await _client.PostAsJsonAsync("/expenses", new { title = "This month", amount = 30, category = "Food", date = today });
        await _client.PostAsJsonAsync("/expenses", new { title = "Earlier", amount = 50, category = "Food", date = today.AddMonths(-2) });

        var status = await _client.GetFromJsonAsync<TotalBudgetStatus>("/budgets/total");
        Assert.NotNull(status);
        Assert.Equal(30m, status.Spent);
    }

    [Fact]
    public async Task PutTotalBudget_ZeroAmount_ReturnsBadRequest()
    {
        await _client.LoginAsync();

        var response = await _client.PutAsJsonAsync("/budgets/total", new { amount = 0 });

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task PutTotalBudget_Twice_UpdatesAmount()
    {
        await _client.LoginAsync();

        await _client.PutAsJsonAsync("/budgets/total", new { amount = 100 });

        await _client.PutAsJsonAsync("/budgets/total", new { amount = 250 });

        var response = await _client.GetAsync("/budgets/total");
        var status = await response.Content.ReadFromJsonAsync<TotalBudgetStatus>();
        Assert.NotNull(status);
        Assert.Equal(250m, status.Budget);
    }

    [Fact]
    public async Task DeleteTotalBudget_RemovesBudget()
    {
        await _client.LoginAsync();

        await _client.PutAsJsonAsync("/budgets/total", new { amount = 100 });

        await _client.DeleteAsync("/budgets/total");

        var response = await _client.GetAsync("/budgets/total");
        var status = await response.Content.ReadFromJsonAsync<TotalBudgetStatus>();
        Assert.NotNull(status);
        Assert.Null(status.Budget);
    }

    [Fact]
    public async Task GetTotalBudget_OtherUser_ReturnsNoBudget()
    {
        await _client.LoginAsync();

        await _client.PutAsJsonAsync("/budgets/total", new { amount = 100 });

        await _client.LoginAsync();

        var response = await _client.GetAsync("/budgets/total");
        var status = await response.Content.ReadFromJsonAsync<TotalBudgetStatus>();
        Assert.NotNull(status);
        Assert.Null(status.Budget);
    }
}