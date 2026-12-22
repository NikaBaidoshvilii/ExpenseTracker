using System.Net;
using System.Net.Http.Json;
using Microsoft.AspNetCore.Hosting;

namespace ExpenseTracker.Tests;

public class AuthTests(TestFactory factory) : IClassFixture<TestFactory>
{
    [Fact]
    public async Task Login_InProduction_SetsSecureCookie()
    {
        using var productionFactory = factory.WithWebHostBuilder(builder => builder.UseEnvironment("Production"));
        var client = productionFactory.CreateClient();

        var response = await client.PostAsJsonAsync("/auth/login?useCookies=true", new { email = DemoSeeder.DemoEmail, password = DemoSeeder.DemoPassword });
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);

        var cookie = Assert.Single(response.Headers.GetValues("Set-Cookie"));
        Assert.Contains("secure", cookie, StringComparison.OrdinalIgnoreCase);
    }
}