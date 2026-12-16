# Service Management System (Spring Boot + React + MySQL)

Full-stack Fleet & Workshop Service Management ERP converted from Laravel to **Spring Boot (Java 21)**, **React (Vite + Bootstrap 5)**, and **MySQL (`service_mgmt_system`)**.

## Project Structure

- `Service Management Spring Boot/` — Spring Boot 3.5.7 backend (Java 21, Spring Security + JWT + API Token Auth, Spring Data JPA / JDBC, Apache POI Excel export, OpenPDF bill generation)
- `Service Management React/` — React 19 + Vite frontend portal

## Database Setup (XAMPP MySQL)

- Database: `service_mgmt_system` on `127.0.0.1:3306` (`root` / empty password)
- Schema script: `Service Management Spring Boot/src/main/resources/db/schema_service_mgmt_system.sql`
- Default Admin Login: `admin@gmail.com` / `Success2026$`

## Running Locally

### 1. Backend (Spring Boot on port 8085)
```powershell
cd "D:\My Development\Service Management\Service Management Spring Boot"
$env:JAVA_HOME = "C:\Users\ompra\.jdks\jbr-21.0.11"
.\mvnw.cmd spring-boot:run
```

### 2. Frontend (React Vite on port 5173)
```powershell
cd "D:\My Development\Service Management\Service Management React"
npm install
npm run dev
```

Open `http://localhost:5173` in your browser.
