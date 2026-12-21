-- 002_Create_Products.sql
-- Creates the Products table. Safe to run more than once.

IF OBJECT_ID(N'dbo.Products', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.Products (
        ProductId     INT IDENTITY(1,1) NOT NULL CONSTRAINT PK_Products PRIMARY KEY,
        ProductCode   NVARCHAR(50)  NOT NULL CONSTRAINT UQ_Products_ProductCode UNIQUE,
        ProductName   NVARCHAR(200) NOT NULL,
        Unit          NVARCHAR(20)  NOT NULL CONSTRAINT DF_Products_Unit DEFAULT N'pcs',
        UnitPrice     DECIMAL(18,2) NOT NULL CONSTRAINT DF_Products_UnitPrice DEFAULT 0
                                             CONSTRAINT CK_Products_UnitPrice CHECK (UnitPrice >= 0),
        IsActive      BIT NOT NULL CONSTRAINT DF_Products_IsActive  DEFAULT 1,
        IsDeleted     BIT NOT NULL CONSTRAINT DF_Products_IsDeleted DEFAULT 0, -- soft delete
        CreatedAt     DATETIME2 NOT NULL CONSTRAINT DF_Products_CreatedAt DEFAULT SYSUTCDATETIME(),
        UpdatedAt     DATETIME2 NULL
    );
END
GO
