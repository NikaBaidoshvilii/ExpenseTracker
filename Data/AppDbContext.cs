using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Identity.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore;
using Microsoft.AspNetCore.DataProtection.EntityFrameworkCore;

class AppDbContext(DbContextOptions<AppDbContext> options) : IdentityDbContext<IdentityUser>(options), IDataProtectionKeyContext
{
    public DbSet<Expense> Expenses => Set<Expense>();
    public DbSet<Budget> Budgets => Set<Budget>();
    public DbSet<UserSettings> UserSettings => Set<UserSettings>();
    public DbSet<DataProtectionKey> DataProtectionKeys => Set<DataProtectionKey>();

    protected override void OnModelCreating(ModelBuilder builder)
    {
        base.OnModelCreating(builder);

        builder.Entity<Budget>()
            .HasIndex(b => new { b.UserId, b.Category })
            .IsUnique();

        builder.Entity<UserSettings>()
            .HasKey(s => s.UserId);

        builder.Entity<UserSettings>()
            .HasOne(s => s.User)
            .WithOne()
            .HasForeignKey<UserSettings>(s => s.UserId);
    }
}