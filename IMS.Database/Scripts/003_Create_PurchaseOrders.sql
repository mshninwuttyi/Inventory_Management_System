-- 003_Create_PurchaseOrders.sql
-- Creates PurchaseOrders (header) and PurchaseOrderItems (lines). Safe to run more than once.
-- Requires 001_Create_Suppliers.sql and 002_Create_Products.sql.

IF OBJECT_ID(N'dbo.PurchaseOrders', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.PurchaseOrders (
        PurchaseOrderId INT IDENTITY(1,1) NOT NULL CONSTRAINT PK_PurchaseOrders PRIMARY KEY,
        PoNumber        NVARCHAR(20)  NOT NULL CONSTRAINT UQ_PurchaseOrders_PoNumber UNIQUE, -- PO-2026-0001
        SupplierId      INT NOT NULL CONSTRAINT FK_PurchaseOrders_Suppliers
                                     REFERENCES dbo.Suppliers (SupplierId),
        OrderDate       DATE NOT NULL,
        ExpectedDate    DATE NULL,
        Status          NVARCHAR(20)  NOT NULL CONSTRAINT DF_PurchaseOrders_Status DEFAULT N'Draft'
                                               CONSTRAINT CK_PurchaseOrders_Status
                                               CHECK (Status IN (N'Draft', N'Submitted', N'Received', N'Cancelled')),
        Remark          NVARCHAR(500) NULL,
        TotalAmount     DECIMAL(18,2) NOT NULL CONSTRAINT DF_PurchaseOrders_TotalAmount DEFAULT 0,
        SubmittedAt     DATETIME2 NULL,
        ReceivedAt      DATETIME2 NULL,
        CancelledAt     DATETIME2 NULL,
        CreatedAt       DATETIME2 NOT NULL CONSTRAINT DF_PurchaseOrders_CreatedAt DEFAULT SYSUTCDATETIME(),
        UpdatedAt       DATETIME2 NULL,
        CONSTRAINT CK_PurchaseOrders_Dates CHECK (ExpectedDate IS NULL OR ExpectedDate >= OrderDate)
    );

    CREATE INDEX IX_PurchaseOrders_SupplierId ON dbo.PurchaseOrders (SupplierId);
END
GO

IF OBJECT_ID(N'dbo.PurchaseOrderItems', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.PurchaseOrderItems (
        PurchaseOrderItemId INT IDENTITY(1,1) NOT NULL CONSTRAINT PK_PurchaseOrderItems PRIMARY KEY,
        PurchaseOrderId     INT NOT NULL CONSTRAINT FK_PurchaseOrderItems_PurchaseOrders
                                         REFERENCES dbo.PurchaseOrders (PurchaseOrderId) ON DELETE CASCADE,
        ProductId           INT NOT NULL CONSTRAINT FK_PurchaseOrderItems_Products
                                         REFERENCES dbo.Products (ProductId),
        Quantity            DECIMAL(18,2) NOT NULL CONSTRAINT CK_PurchaseOrderItems_Quantity  CHECK (Quantity > 0),
        UnitPrice           DECIMAL(18,2) NOT NULL CONSTRAINT CK_PurchaseOrderItems_UnitPrice CHECK (UnitPrice >= 0),
        LineTotal           DECIMAL(18,2) NOT NULL, -- Quantity * UnitPrice, set by the service
        CONSTRAINT UQ_PurchaseOrderItems_Order_Product UNIQUE (PurchaseOrderId, ProductId)
    );

    CREATE INDEX IX_PurchaseOrderItems_ProductId ON dbo.PurchaseOrderItems (ProductId);
END
GO
