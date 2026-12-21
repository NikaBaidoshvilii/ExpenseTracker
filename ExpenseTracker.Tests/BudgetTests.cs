using System.Net;
using System.Net.Http.Json;

namespace ExpenseTracker.Tests;

public class BudgetTests(TestFactory factory) : IClassFixture<TestFactory>
{
    private readonly HttpClient _client = factory.CreateClient();

    private async Task LoginAsync()
    {
        var email = $"{Guid.NewGuid()}@test.com";

        await _client.PostAsJsonAsync("/auth/register", new
        {
            email = email,
            password = "Test123!"
        });

        await _client.PostAsJsonAsync("/auth/login?useCookies=true", new
        {
            email = email,
            password = "Test123!"
        });
    }

    [Fact]
    public async Task CreateBudget_ValidData_ReturnsCreated()
    {
        await LoginAsync();

        var response = await _client.PostAsJsonAsync("/budgets", new
        {
            amount = 50,
            category = "Food"
        });

        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
    }

    [Fact]
    public async Task CreateBudget_DuplicateCategory_ReturnsConflict()
    {
        await LoginAsync();

        await _client.PostAsJsonAsync("/budgets", new
        {
            amount = 100,
            category = "Food"
        });

        var response = await _client.PostAsJsonAsync("/budgets", new
        {
            amount = 200,
            category = " food "
        });

        Assert.Equal(HttpStatusCode.Conflict, response.StatusCode);
    }

    [Fact]
    public async Task CreateBudget_EmptyCategory_ReturnsBadRequest()
    {
        await LoginAsync();

        var response = await _client.PostAsJsonAsync("/budgets", new
        {
            amount = 50,
            category = ""
        });

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task UpdateBudget_OtherUsersBudget_ReturnsNotFound()
    {
        await LoginAsync();

        var response = await _client.PostAsJsonAsync("/budgets", new
        {
            amount = 100,
            category = "Food"
        });

        var created = await response.Content.ReadFromJsonAsync<BudgetResponse>();
        Assert.NotNull(created);

        await LoginAsync();

        var updateResponse = await _client.PutAsJsonAsync($"/budgets/{created.Id}", new
        {
            amount = 500,
            category = "Food"
        });

        Assert.Equal(HttpStatusCode.NotFound, updateResponse.StatusCode);
    }

    [Fact]
    public async Task GetBudgetStatus_CalculatesSpentRemainingPercent()
    {
        await LoginAsync();

        var response = await _client.PostAsJsonAsync("/budgets", new
        {
            amount = 100,
            category = "Food"
        });

        var created = await response.Content.ReadFromJsonAsync<BudgetResponse>();
        Assert.NotNull(created);

        await _client.PostAsJsonAsync("/expenses", new
        {
            title = "Groceries",
            amount = 30,
            category = "Food",
            date = "2026-10-05"
        });

        await _client.PostAsJsonAsync("/expenses", new
        {
            title = "Restaurant",
            amount = 45,
            category = "food",
            date = "2026-10-20"
        });

        await _client.PostAsJsonAsync("/expenses", new
        {
            title = "Big shop",
            amount = 100,
            category = "Food",
            date = "2026-09-15"
        });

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
        await LoginAsync();

        await _client.PutAsJsonAsync("/budgets/total", new { amount = 100 });

        await _client.PostAsJsonAsync("/expenses", new
        {
            title = "Groceries",
            amount = 30,
            category = "Food",
            date = "2026-10-05"
        });

        await _client.PostAsJsonAsync("/expenses", new
        {
            title = "Sneakers",
            amount = 40,
            category = "Shopping",
            date = "2026-10-12"
        });

        await _client.PostAsJsonAsync("/expenses", new
        {
            title = "Big shop",
            amount = 50,
            category = "Food",
            date = "2026-09-15"
        });

        var response = await _client.GetAsync("/budgets/total?month=10&year=2026");
        var status = await response.Content.ReadFromJsonAsync<TotalBudgetStatus>();
        Assert.NotNull(status);

        Assert.Equal(100m, status.Budget);
        Assert.Equal(70m, status.Spent);
        Assert.Equal(30m, status.Remaining);
        Assert.Equal(70m, status.PercentUsed);
    }

    [Fact]
    public async Task PutTotalBudget_ZeroAmount_ReturnsBadRequest()
    {
        await LoginAsync();

        var response = await _client.PutAsJsonAsync("/budgets/total", new
        {
            amount = 0
        });

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task PutTotalBudget_Twice_UpdatesAmount()
    {
        await LoginAsync();

        await _client.PutAsJsonAsync("/budgets/total", new
        {
            amount = 100
        });

        await _client.PutAsJsonAsync("/budgets/total", new
        {
            amount = 250
        });

        var response = await _client.GetAsync("/budgets/total");
        var status = await response.Content.ReadFromJsonAsync<TotalBudgetStatus>();
        Assert.NotNull(status);
        Assert.Equal(250m, status.Budget);
    }

    [Fact]
    public async Task DeleteTotalBudget_RemovesBudget()
    {
        await LoginAsync();

        await _client.PutAsJsonAsync("/budgets/total", new
        {
            amount = 100
        });

        await _client.DeleteAsync("/budgets/total");

        var response = await _client.GetAsync("/budgets/total");
        var status = await response.Content.ReadFromJsonAsync<TotalBudgetStatus>();
        Assert.NotNull(status);
        Assert.Null(status.Budget);
    }

    [Fact]
    public async Task GetTotalBudget_OtherUser_ReturnsNoBudget()
    {
        await LoginAsync();

        await _client.PutAsJsonAsync("/budgets/total", new
        {
            amount = 100
        });

        await LoginAsync();

        var response = await _client.GetAsync("/budgets/total");
        var status = await response.Content.ReadFromJsonAsync<TotalBudgetStatus>();
        Assert.NotNull(status);
        Assert.Null(status.Budget);
    }
}