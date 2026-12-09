# TechXpress | Collaborative Full-Stack E-Commerce Platform

**A Modern E-Commerce Solution Engineered with ASP.NET Core MVC**

A collaborative software engineering project focused on building a structured, scalable, and user-centered e-commerce platform using modern web technologies and established software development practices.

---

## 1. Project Overview

**TechXpress** is a collaborative full-stack e-commerce web application developed by a team of developers to deliver a comprehensive online shopping experience.

The platform brings together essential e-commerce capabilities, enabling customers to discover products, explore categories, manage their shopping activities, and interact with a personalized account environment. It also provides administrative capabilities for managing the platform's core operations.

The application is built using C#, ASP.NET Core MVC, Entity Framework Core, and Microsoft SQL Server**, following a structured three-layer architecture that separates presentation, business logic, and data access responsibilities.

The project emphasizes practical software engineering principles, including modular design, separation of concerns, maintainable code, secure authentication, relational database management, and collaborative development through Git and GitHub.

## 2. Key Features

### Customer Experience

- User registration and authentication.
- Personalized account and profile management.
- Product browsing and category navigation.
- Detailed product information.
- Shopping cart management.
- Wishlist functionality.
- Product comparison.
- Checkout and order management workflows.

### Authentication & Authorization

- Secure password hashing.
- Cookie-based authentication.
- Role-based access control.
- Separate customer and administrator roles.
- Password recovery and reset workflows.
- User profile and password management.

### Administration

- Dedicated administration interface.
- Product and category management.
- Customer management.
- Order management.
- Inventory management.

### User Interface & Experience

- Responsive design across different screen sizes.
- Modern and intuitive e-commerce interface.
- Dark and light theme support.
- Interactive UI components.
- Consistent navigation and user experience.

## 3. Technology Stack

`| Category | Technologies |
|---|---|
| Backend Development | C#, ASP.NET Core MVC |
| Object-Relational Mapping | Entity Framework Core |
| Database Management | Microsoft SQL Server |
| Frontend Development | HTML5, CSS3, JavaScript |
| UI Framework | Bootstrap 5 |
| Icons | Bootstrap Icons |
| Software Architecture | Three-Layer / N-Tier Architecture |
| Data Access | Repository Pattern |
| Authentication | ASP.NET Core Cookie Authentication |
| Security | Password Hashing, Role-Based Authorization |
| Version Control | Git & GitHub |
| Development Environment | Visual Studio |`

## 4. Software Architecture

TechXpress follows a **three-layer architecture** designed to separate application responsibilities, reduce coupling, and improve maintainability.

### Presentation Layer (PL)

Responsible for handling HTTP requests, managing user interactions, rendering MVC views, and communicating with the Business Logic Layer.

### Business Logic Layer (BLL)

Encapsulates application services, business rules, validation, and Data Transfer Objects (DTOs). It coordinates application operations between the Presentation and Data Access Layers.

### Data Access Layer (DAL)

Manages database communication, entity definitions, repository implementations, and Entity Framework Core configurations.

### Architectural Benefits

- Clear separation of responsibilities.
- Reduced coupling between application components.
- Improved code organization and maintainability.
- Easier implementation of future enhancements.
- Centralized business logic and data access operations.
- Better support for collaborative development.

## 5. Database Design & Data Management

The application uses **Microsoft SQL Server** as its relational database management system, with Entity Framework Core providing object-relational mapping.

The database includes core entities such as:

- User: Stores customer and administrator account information.
- Role: Defines application authorization roles.
- UserRole: Manages the many-to-many relationship between users and roles.
- Product: Stores product information and related data.
- Category: Organizes products into logical categories.

Entity configurations define database constraints and relationships, while Entity Framework Core migrations provide a structured approach to database schema management and evolution.

## 6. Security Implementation

Security is an important consideration in the platform, particularly in authentication and account management.

Implemented security mechanisms include:

- Password hashing using ASP.NET Core's `PasswordHasher`.
- Cookie-based authentication.
- Role-based authorization.
- Separation of authentication logic from presentation controllers.
- Server-side input validation.
- Protected account management workflows.

## 7. Development Methodology & Engineering Practices

The development process applies software engineering practices that support maintainability, collaboration, and organized implementation.

Key practices include:

- Three-layer application architecture.
- Dependency Injection.
- Repository and Service patterns.
- Entity Framework Core migrations.
- DTO-based data transfer.
- Modular code organization.
- Git and GitHub for version control.
- Feature-based branching and collaborative code integration.

## 8. Getting Started

### Prerequisites

- .NET SDK compatible with the project's target framework.
- Microsoft SQL Server or SQL Server LocalDB.
- Visual Studio.
- Git.

### Installation & Setup

1. Clone the repository

    `git clone https://github.com/Y0ussefRadwan/TechXpress.git`

2. Navigate to the project directory

    `cd TechXpress`

3. Configure the database connection

Update the `DefaultConnection` value in the application's configuration with your SQL Server connection string.

**4. Apply database migrations**

Open the Package Manager Console in Visual Studio and execute:

    Update-Database

Ensure that the correct startup project and migrations project are selected.

5. Run the application

Set `TechXpressPL` as the startup project and run the application using Visual Studio.

## 9. Project Objectives & Learning Outcomes

TechXpress provides a practical environment for applying full-stack software development concepts within a collaborative team setting.

The project demonstrates the application of:

- Server-side web development using ASP.NET Core MVC.
- Relational database design and management.
- Authentication and authorization implementation.
- Layered architecture and separation of concerns.
- Entity Framework Core and SQL Server integration.
- Backend service development and data management.
- Version control and collaborative Git workflows.
- Integration of independently developed application components.

## 10. Team & Collaboration

TechXpress was developed collaboratively by a team of developers, with responsibilities distributed across different application modules and development tasks.

The team worked toward building and integrating a unified application through:

- Collaborative planning and feature development.
- Division of responsibilities across application components.
- Integration of frontend, backend, and database functionality.
- GitHub-based source control and team collaboration.
- Feature branches and code integration workflows.
- Continuous development and refinement of application functionality.

Repository: [TechXpress – GitHub](https://github.com/Y0ussefRadwan/TechXpress)

---

TechXpress — Engineering a Better Online Shopping Experience.
