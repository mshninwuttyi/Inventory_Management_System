-- 001_Create_Suppliers.sql
-- Creates the Suppliers table. Safe to run more than once.

IF OBJECT_ID(N'dbo.Suppliers', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.Suppliers (
        SupplierId    INT IDENTITY(1,1) NOT NULL CONSTRAINT PK_Suppliers PRIMARY KEY,
        SupplierCode  NVARCHAR(50)  NOT NULL CONSTRAINT UQ_Suppliers_SupplierCode UNIQUE,
        SupplierName  NVARCHAR(200) NOT NULL,
        ContactPerson NVARCHAR(100) NULL,
        Phone         NVARCHAR(30)  NULL,
        Email         NVARCHAR(150) NULL,
        Address       NVARCHAR(500) NULL,
        IsActive      BIT NOT NULL CONSTRAINT DF_Suppliers_IsActive  DEFAULT 1,
        IsDeleted     BIT NOT NULL CONSTRAINT DF_Suppliers_IsDeleted DEFAULT 0, -- soft delete
        CreatedAt     DATETIME2 NOT NULL CONSTRAINT DF_Suppliers_CreatedAt DEFAULT SYSUTCDATETIME(),
        UpdatedAt     DATETIME2 NULL
    );
END
GO
