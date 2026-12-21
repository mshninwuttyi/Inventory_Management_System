using IMS.Database.AppDbContextModels;
using IMS.Domain.Features.Products;
using IMS.Domain.Features.PurchaseOrders;
using IMS.Domain.Features.Suppliers;
using Microsoft.EntityFrameworkCore;
using Scalar.AspNetCore;

var builder = WebApplication.CreateBuilder(args);

const string CorsPolicy = "Frontend";

builder.Services.AddControllers();
builder.Services.AddOpenApi();

// Locally: User Secrets. In Azure: App Service → Environment variables → Connection strings.
var connectionString = builder.Configuration.GetConnectionString("DbConnection");
if (string.IsNullOrWhiteSpace(connectionString))
{
    throw new InvalidOperationException(
        "Connection string 'DbConnection' is not set. Locally, set it with " +
        "'dotnet user-secrets set \"ConnectionStrings:DbConnection\" \"...\" --project IMS.API' (see SETUP.md). " +
        "In Azure, add it under App Service > Environment variables > Connection strings.");
}

builder.Services.AddDbContext<AppDbContext>(options => options.UseSqlServer(connectionString));

builder.Services.AddScoped<SuppliersServices>();
builder.Services.AddScoped<ProductsServices>();
builder.Services.AddScoped<PurchaseOrdersServices>();

// Allowed origins come from config: localhost in Development, the Static Web App URL in Azure.
var allowedOrigins = builder.Configuration.GetSection("Cors:AllowedOrigins").Get<string[]>() ?? [];
builder.Services.AddCors(options =>
    options.AddPolicy(CorsPolicy, policy =>
        policy.WithOrigins(allowedOrigins).AllowAnyHeader().AllowAnyMethod()));

var app = builder.Build();

if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();
    app.MapScalarApiReference(); // UI at /scalar
    app.MapGet("/", () => Results.Redirect("/scalar")).ExcludeFromDescription();
}

app.UseHttpsRedirection();

app.UseCors(CorsPolicy);

app.UseAuthorization();

app.MapControllers();

app.Run();
