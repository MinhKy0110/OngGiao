USE master;
GO

IF DB_ID('OngGiao') IS NULL
BEGIN
    CREATE DATABASE OngGiao;
END
GO

IF NOT EXISTS (SELECT 1 FROM sys.server_principals WHERE name = 'cinema_user')
BEGIN
    CREATE LOGIN cinema_user WITH PASSWORD = '123456Aa@';
END
GO

USE OngGiao;
GO

IF NOT EXISTS (SELECT 1 FROM sys.database_principals WHERE name = 'cinema_user')
BEGIN
    CREATE USER cinema_user FOR LOGIN cinema_user;
    ALTER ROLE db_owner ADD MEMBER cinema_user;
END
GO
