# SQL Server setup

Project nay da duoc cau hinh san de chay voi SQL Server instance `MR_ZHAN\MSSQLSEVER1`.

## 1. Chay script tao database

Mo SSMS, ket noi toi `MR_ZHAN\MSSQLSEVER1`, sau do mo file `docs/create-sqlserver-db.sql` hoac copy script duoi day vao query moi va chay:

```sql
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
```

## 2. Cau hinh app

File `src/main/resources/application.properties` da duoc dat san:

- Server: `MR_ZHAN`
- Instance: `MSSQLSEVER1`
- Database: `OngGiao`
- Username: `cinema_user`
- Password: `123456Aa@`

Neu can, ban van co the ghi de bang bien moi truong `DB_URL`, `DB_USERNAME`, `DB_PASSWORD`.

## 3. Chay project

Tai thu muc project, mo PowerShell va chay:

```powershell
mvn spring-boot:run
```

Khi app start:

- Spring se chay `src/main/resources/schema.sql`
- Sau do nap du lieu mau tu `src/main/resources/data.sql`

## 4. Kiem tra

Sau khi app chay thanh cong, thu cac API:

- `GET http://localhost:8080/api/health`
- `GET http://localhost:8080/api/movies`

## 5. Neu loi dang nhap SQL

Neu Java bao loi login failed, vao SSMS kiem tra:

- SQL Server Authentication da bat
- Login `cinema_user` ton tai trong `Security > Logins`
- User `cinema_user` da duoc map vao database `OngGiao`
