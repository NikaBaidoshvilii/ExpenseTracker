using System.Net;
using System.Net.Http.Json;

namespace ExpenseTracker.Tests;

public class ExpenseTests(TestFactory factory) : IClassFixture<TestFactory>
{
    private readonly HttpClient _client = factory.CreateClient();

    [Fact]
    public async Task Ping_ReturnsPong()
    {
        var response = await _client.GetAsync("/ping");

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);

        var body = await response.Content.ReadAsStringAsync();

        Assert.Equal("pong", body);
    }

    [Fact]
    public async Task CreateExpense_ValidData_ReturnsCreated()
    {
        await _client.LoginAsync();

        var response = await _client.PostAsJsonAsync("/expenses", new { title = "Groceries", amount = 50, category = "Food", date = "2026-11-01" });

        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
    }

    [Fact]
    public async Task CreateExpense_EmptyTitle_ReturnsBadRequest()
    {
        await _client.LoginAsync();

        var response = await _client.PostAsJsonAsync("/expenses", new { title = "", amount = 50, category = "Food", date = "2026-11-01" });

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task GetExpense_AfterCreate_ReturnsIt()
    {
        await _client.LoginAsync();

        var createdResponse = await _client.PostAsJsonAsync("/expenses", new { title = "Groceries", amount = 50, category = "Food", date = "2026-11-01" });

        var created = await createdResponse.Content.ReadFromJsonAsync<ExpenseResponse>();
        Assert.NotNull(created);

        var getResponse = await _client.GetAsync($"/expenses/{created.Id}");
        Assert.Equal(HttpStatusCode.OK, getResponse.StatusCode);

        var fetched = await getResponse.Content.ReadFromJsonAsync<ExpenseResponse>();
        Assert.NotNull(fetched);
        Assert.Equal("Groceries", fetched.Title);
    }

    [Fact]
    public async Task GetExpense_NonExistentId_ReturnsNotFound()
    {
        await _client.LoginAsync();

        var response = await _client.GetAsync("/expenses/99999");
        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
    }

    [Fact]
    public async Task DeleteExpense_ThenGet_ReturnsNotFound()
    {
        await _client.LoginAsync();

        var createdResponse = await _client.PostAsJsonAsync("/expenses", new { title = "Groceries", amount = 50, category = "Food", date = "2026-11-01" });

        var created = await createdResponse.Content.ReadFromJsonAsync<ExpenseResponse>();
        Assert.NotNull(created);

        var deleteResponse = await _client.DeleteAsync($"/expenses/{created.Id}");
        Assert.Equal(HttpStatusCode.NoContent, deleteResponse.StatusCode);

        var response = await _client.GetAsync($"/expenses/{created.Id}");
        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
    }

    [Fact]
    public async Task GetExpenses_NotLoggedIn_ReturnsUnauthorized()
    {
        var response = await _client.GetAsync("/expenses");
        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Fact]
    public async Task GetExpense_OtherUsersExpense_ReturnsNotFound()
    {
        await _client.LoginAsync();

        var createdResponse = await _client.PostAsJsonAsync("/expenses", new { title = "Groceries", amount = 50, category = "Food", date = "2026-11-01" });

        var created = await createdResponse.Content.ReadFromJsonAsync<ExpenseResponse>();
        Assert.NotNull(created);

        await _client.LoginAsync();

        var getResponse = await _client.GetAsync($"/expenses/{created.Id}");
        Assert.Equal(HttpStatusCode.NotFound, getResponse.StatusCode);
    }

    [Fact]
    public async Task GetExpenses_ReturnsNewestFirst()
    {
        await _client.LoginAsync();

        await _client.PostAsJsonAsync("/expenses", new { title = "Rent", amount = 400, category = "Housing", date = "2026-11-01" });
        await _client.PostAsJsonAsync("/expenses", new { title = "Lunch", amount = 12, category = "Food", date = "2026-11-20" });
        await _client.PostAsJsonAsync("/expenses", new { title = "Taxi", amount = 8, category = "Transport", date = "2026-11-20" });

        var response = await _client.GetAsync("/expenses");
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);

        var expenses = await response.Content.ReadFromJsonAsync<List<ExpenseResponse>>();
        Assert.NotNull(expenses);

        var titles = expenses.Select(e => e.Title).ToArray();
        Assert.Equal(new[] { "Taxi", "Lunch", "Rent" }, titles);
    }


    [Fact]
    public async Task CreateExpense_CategoryWithSpaces_SavesTrimmed()
    {
        await _client.LoginAsync();

        var response = await _client.PostAsJsonAsync("/expenses", new { title = "Lunch", amount = 12, category = " Food ", date = "2026-11-20" });
        Assert.Equal(HttpStatusCode.Created, response.StatusCode);

        var created = await response.Content.ReadFromJsonAsync<ExpenseResponse>();
        Assert.NotNull(created);
        Assert.Equal("Food", created.Category);
    }

    [Fact]
    public async Task UpdateExpense_CategoryWithSpaces_SavesTrimmed()
    {
        await _client.LoginAsync();

        var createdResponse = await _client.PostAsJsonAsync("/expenses", new { title = "Taxi", amount = 8, category = "Food", date = "2026-11-20" });
        var created = await createdResponse.Content.ReadFromJsonAsync<ExpenseResponse>();
        Assert.NotNull(created);

        var updateResponse = await _client.PutAsJsonAsync($"/expenses/{created.Id}", new { title = "Taxi", amount = 8, category = " Transport ", date = "2026-11-20" });
        Assert.Equal(HttpStatusCode.NoContent, updateResponse.StatusCode);

        var updated = await _client.GetFromJsonAsync<ExpenseResponse>($"/expenses/{created.Id}");
        Assert.NotNull(updated);
        Assert.Equal("Transport", updated.Category);
    }

    [Fact]
    public async Task GetExpenses_MonthAndYearFilter_ReturnsOnlyThatMonth()
    {
        await _client.LoginAsync();

        await _client.PostAsJsonAsync("/expenses", new { title = "Lunch", amount = 12, category = "Food", date = "2026-11-20" });
        await _client.PostAsJsonAsync("/expenses", new { title = "Other month", amount = 30, category = "Food", date = "2026-10-20" });
        await _client.PostAsJsonAsync("/expenses", new { title = "Other year", amount = 50, category = "Food", date = "2025-11-20" });

        var expenses = await _client.GetFromJsonAsync<List<ExpenseResponse>>("/expenses?month=11&year=2026");
        Assert.NotNull(expenses);

        var expense = Assert.Single(expenses);
        Assert.Equal("Lunch", expense.Title);
    }

    [Fact]
    public async Task GetExpenses_CategoryFilter_IgnoresCase()
    {
        await _client.LoginAsync();

        await _client.PostAsJsonAsync("/expenses", new { title = "Dinner", amount = 12, category = "Food", date = "2026-11-20" });
        await _client.PostAsJsonAsync("/expenses", new { title = "Bus", amount = 30, category = "Transport", date = "2026-10-20" });

        var expenses = await _client.GetFromJsonAsync<List<ExpenseResponse>>("/expenses?category=food");
        Assert.NotNull(expenses);

        var expense = Assert.Single(expenses);
        Assert.Equal("Dinner", expense.Title);
    }

    [Fact]
    public async Task GetSummary_GroupsByCategoryForThatMonth()
    {
        await _client.LoginAsync();

        await _client.PostAsJsonAsync("/expenses", new { title = "Groceries", amount = 30, category = "Food", date = "2026-11-05" });
        await _client.PostAsJsonAsync("/expenses", new { title = "Lunch", amount = 20, category = "food", date = "2026-11-20" });
        await _client.PostAsJsonAsync("/expenses", new { title = "Taxi", amount = 8, category = "Transport", date = "2026-11-20" });
        await _client.PostAsJsonAsync("/expenses", new { title = "Other month", amount = 100, category = "Food", date = "2026-10-05" });

        var summary = await _client.GetFromJsonAsync<List<CategoryTotal>>("/expenses/summary?month=11&year=2026");
        Assert.NotNull(summary);
        Assert.Equal(2, summary.Count);

        var food = Assert.Single(summary, c => c.Category.ToLower() == "food");
        Assert.Equal(50m, food.Total);

        var transport = Assert.Single(summary, c => c.Category == "Transport");
        Assert.Equal(8m, transport.Total);
    }

    [Theory]
    [InlineData("/expenses?month=13")]
    [InlineData("/expenses/summary?month=13")]
    [InlineData("/budgets/status?month=13")]
    [InlineData("/budgets/total?month=13")]
    public async Task MonthFilter_InvalidMonth_ReturnsBadRequest(string url)
    {
        await _client.LoginAsync();

        var response = await _client.GetAsync(url);

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task ChangePassword_DemoUser_ReturnsForbidden()
    {
        await _client.PostAsJsonAsync("/auth/login?useCookies=true", new { email = DemoSeeder.DemoEmail, password = DemoSeeder.DemoPassword });

        var response = await _client.PostAsJsonAsync("/auth/manage/info", new { oldPassword = DemoSeeder.DemoPassword, newPassword = "Hacked123!" });

        Assert.Equal(HttpStatusCode.Forbidden, response.StatusCode);
    }
}