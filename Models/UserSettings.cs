using Microsoft.AspNetCore.Identity;

class UserSettings
{
    public string UserId { get; set; } = "";
    public decimal? MonthlyBudget { get; set; }
    public IdentityUser? User { get; set; }
}