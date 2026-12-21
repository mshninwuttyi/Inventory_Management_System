# Local Setup

How to get the Inventory Management System running on your PC.

**Stack:** ASP.NET Core 10 Web API · EF Core (database-first) · SQL Server · React + Vite + shadcn/ui

## 1. Install

| Tool | Version | Check |
|---|---|---|
| .NET SDK | 10.x | `dotnet --version` |
| Node.js | 24.x (LTS 22+ works) | `node -v` |
| SQL Server | 2019+ (Express or Developer is fine) | SSMS can connect |
| Visual Studio 2022+ *or* VS Code | — | optional |

## 2. Clone

```powershell
git clone <repo-url>
cd Inventory_Management_System
```

## 3. Create the database

1. In SSMS, connect to your SQL Server and create a database named `IMS`.
2. Run **every** script in [`IMS.Database/Scripts/`](IMS.Database/Scripts/) against `IMS`, **in number order**:

| Script | Creates |
|---|---|
| `001_Create_Suppliers.sql` | Suppliers |
| `002_Create_Products.sql` | Products |
| `003_Create_PurchaseOrders.sql` | PurchaseOrders, PurchaseOrderItems (needs 001 and 002) |

All scripts are safe to run again: they skip tables that already exist.

Or from a terminal (Windows login), from the repo root:

```powershell
sqlcmd -S <SERVER> -E -Q "CREATE DATABASE IMS"
Get-ChildItem IMS.Database\Scripts\*.sql | Sort-Object Name | ForEach-Object { sqlcmd -S <SERVER> -E -d IMS -b -i $_.FullName }
```

> Already set up before? Just run the scripts you don't have yet (e.g. 002 and 003). The same applies to Azure SQL when deploying.

## 4. Set your connection string (User Secrets)

The connection string is **not** in the repo. Each developer stores their own with
[.NET User Secrets](https://learn.microsoft.com/aspnet/core/security/app-secrets), which saves it
on your PC, outside the project folder, so it is never committed.

`init` is already done (the `<UserSecretsId>` is in `IMS.API.csproj`), so you only need `set`.
Run from the repo root:

**Windows login:**

```powershell
dotnet user-secrets set "ConnectionStrings:DbConnection" "Server=<SERVER>;Database=IMS;Trusted_Connection=True;TrustServerCertificate=True;" --project IMS.API
```

**SQL login:**

```powershell
dotnet user-secrets set "ConnectionStrings:DbConnection" "Server=<SERVER>;Database=IMS;User ID=<user>;Password=<password>;TrustServerCertificate=True;" --project IMS.API
```

`<SERVER>` examples: `.\SQLEXPRESS`, `localhost`, `MYPC\MSSQLSERVER2022`.
Type the backslash **once** here. It is only doubled (`\\`) inside JSON files.

Check it:

```powershell
dotnet user-secrets list --project IMS.API
```

The value is saved to `%APPDATA%\Microsoft\UserSecrets\<UserSecretsId>\secrets.json`
(Visual Studio: right-click **IMS.API** → **Manage User Secrets**).

> ⚠️ Never put passwords in `appsettings.json` or `appsettings.Development.json`. They are committed to git.

## 5. Install frontend packages

```powershell
cd ims.web
npm install
```

## 6. Run

**Visual Studio:** right-click the solution → **Configure Startup Projects** → **Multiple startup projects**.
Set **IMS.API** (launch profile `http`) and **ims.web** to *Start*, then press **F5**.

**Or two terminals:**

```powershell
# Terminal 1 (repo root)
dotnet run --project IMS.API --launch-profile http

# Terminal 2
cd ims.web
npm run dev
```

| URL | What |
|---|---|
| http://localhost:51168 | The app |
| http://localhost:5141/scalar | API test page (Development only) |

In development the React app calls `/api/...` and Vite forwards it to the API on port 5141, so both must be running.

## Troubleshooting

| Symptom | Fix |
|---|---|
| Page says "Request failed (502)" | The API isn't running or is still building. Start it, then click *Try again*. |
| `The ConnectionString property has not been initialized` | User secret not set (step 4), or the API was started before you set it. Restart the API. |
| `error: 40 - Could not open a connection to SQL Server` | Wrong server name (use `\`, not `/`), or the SQL Server service is stopped (`services.msc`). |
| `Login failed for user` | Wrong user or password, or SQL authentication is disabled on the server. |
| Build error: file "is being used by another process" / locked by `IMS.API` | Another copy of the API is running. Stop it first. |
| `Cannot find module ...rolldown-binding...` on `npm run dev` / `build` | Delete `ims.web/node_modules` and `ims.web/package-lock.json`, then run `npm install` again. |
| `http://localhost:5141/` shows 404 | That's the API, not the app. Open http://localhost:51168. |

## Changing the database

This is a **database-first** project: the database is the source of truth, and the EF Core classes are generated from it.

1. Add a new numbered script in `IMS.Database/Scripts/` (e.g. `002_Create_Products.sql`) and run it.
2. Regenerate the EF models (one-time: `dotnet tool install --global dotnet-ef`):

```powershell
dotnet ef dbcontext scaffold "Name=ConnectionStrings:DbConnection" Microsoft.EntityFrameworkCore.SqlServer -p IMS.Database -s IMS.API -o AppDbContextModels --context AppDbContext --context-dir AppDbContextModels --no-onconfiguring --force
```

Don't edit files in `IMS.Database/AppDbContextModels/` by hand. They are overwritten on every scaffold.

## Project structure

| Project | Purpose |
|---|---|
| `IMS.API` | Controllers, `Program.cs`, configuration |
| `IMS.Domain` | Business logic per feature (`Features/<Feature>/…Services.cs`, `Models/`) |
| `IMS.Database` | Generated `AppDbContext` + entities, and SQL scripts |
| `IMS.Shared` | Shared types (e.g. `Result<T>`) |
| `ims.web` | React frontend (Vite, Tailwind, shadcn/ui) |

## Features

| Page | URL | What |
|---|---|---|
| Purchase orders | `/purchase-orders` | List with search and status filter; create, view, edit (Draft only) |
| Products | `/products` | Items you order (code, name, unit, default unit price) |
| Suppliers | `/suppliers` | Companies you order from |

**Purchase order workflow:**

```
Draft ──Submit──▶ Submitted ──Mark received──▶ Received
  │                   │
  └──────Cancel───────┴──▶ Cancelled
```

- Only **Draft** orders can be edited or deleted. Submitted orders can only be received or cancelled.
- PO numbers are generated per year: `PO-2026-0001`, `PO-2026-0002`, …
- Each product can appear once per order; only active suppliers and products can be chosen.
- Receiving does **not** change stock yet (planned for a later version).
