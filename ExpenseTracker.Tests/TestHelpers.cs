using System.Net.Http.Json;

namespace ExpenseTracker.Tests;

static class TestHelpers
{
    public static async Task LoginAsync(this HttpClient client)
    {
        var email = $"{Guid.NewGuid()}@test.com";

        var registerResponse = await client.PostAsJsonAsync("/auth/register", new { email, password = "Test123!" });
        registerResponse.EnsureSuccessStatusCode();

        var loginResponse = await client.PostAsJsonAsync("/auth/login?useCookies=true", new { email, password = "Test123!" });
        loginResponse.EnsureSuccessStatusCode();
    }
}