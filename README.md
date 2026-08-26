# PatientVault

## Patient Monitoring System

## About the Project

PatientVault is a multi-platform Patient Monitoring System designed to simplify patient admission, patient information management, patient monitoring, and service management.

The system integrates a PowerBuilder desktop application and a React Native mobile application through Spring Boot REST APIs, with SQL Server as the centralized database.

The application provides a centralized platform for managing patient admissions, patient details, vital information, patient services, and reports across desktop and mobile platforms.

---

## Project Objective

The main objective of PatientVault is to provide a centralized system for managing and monitoring patient-related information efficiently.

The system helps reduce manual data handling, improve workflow efficiency, and provide easy access to patient information through both desktop and mobile applications.

---

## Technology Stack

| Category | Technology |
|----------|------------|
| Mobile Application | React Native |
| Programming Language | JavaScript |
| Desktop Application | PowerBuilder |
| Backend | Spring Boot |
| APIs | REST APIs |
| Database | SQL Server |
| Database Management | SQL Server Management Studio |
| API Testing | Postman |
| Mobile Runtime | Expo Go |
| Development Tool | Visual Studio Code |

---

## Key Features

### Authentication

- User Login
- User Authentication
- Role-based Access

### Patient Admission

- New Patient Admission
- Admission Entry
- Admission List Management
- Admission Status Tracking
- Admission Details Management

### Patient Management

- Patient Registration
- Patient Information Management
- Patient List Management
- Patient Details Viewing
- Patient Record Tracking

### Patient Monitoring

- Patient Vital Information
- Temperature Monitoring
- Blood Pressure Monitoring
- Pulse Monitoring
- Weight Monitoring
- Vital Information Tracking

### Patient Service Management

- Patient Service Entry
- Service Details Management
- Service Tracking
- Service Status Management
- Service Cost Management

### Report Management

- Admission Reports
- Patient Admission Details
- Patient Service Details
- Report Generation

### Data Management

- Centralized Patient Database
- Patient Record Retrieval
- Patient Data Updates
- REST API-based Data Communication
- Desktop and Mobile Data Integration

---

## Application Platforms

### Desktop Application

The desktop application is developed using **PowerBuilder** and provides patient admission management and report generation functionalities.

### Mobile Application

The mobile application is developed using **React Native** and runs using **Expo Go**.

The mobile application allows users to manage patient admissions, view patient information, monitor patient vitals, and manage patient services from mobile devices.

---

# Screenshots

## Mobile Application

### Login Screen

<img src="./images/Login.jpeg" alt="Login Screen" width="300">

### Admission List

<img src="./images/Admission%20List.jpeg" alt="Admission List Screen" width="300">

### Patient List

<img src="./images/Patient%20List.jpeg" alt="Patient List Screen" width="300">

### Patient Monitoring - Vitals

<img src="./images/Vitals%20Screen.jpeg" alt="Patient Vitals Screen" width="300">

### Patient Service

<img src="./images/Service%20Screen.jpeg" alt="Patient Service Screen" width="300">

---

## Desktop Application

### Admission Entry

<img src="./images/Admission%20Entry.png" alt="Admission Entry Screen" width="800">

### Admission Report

<img src="./images/Admission%20Report%20Screen.png" alt="Admission Report Screen" width="800">

---

# System Architecture

```text
+---------------------------+
|   Desktop Application     |
|       PowerBuilder        |
+-------------+-------------+
              |
              | REST APIs
              v
+---------------------------+
|       Spring Boot         |
|         Backend           |
+-------------+-------------+
              |
              | Database Connection
              v
+---------------------------+
|        SQL Server         |
|    Centralized Database   |
+-------------+-------------+
              ^
              |
              | REST APIs
              |
+-------------+-------------+
|   React Native Mobile     |
|        Application        |
|         Expo Go           |
+---------------------------+
```

---

# Application Flow

```text
                    +----------------+
                    |      User      |
                    +-------+--------+
                            |
              +-------------+-------------+
              |                           |
              v                           v
    +-------------------+       +-------------------+
    |   Desktop App     |       |   Mobile App      |
    |   PowerBuilder    |       |   React Native    |
    +---------+---------+       +---------+---------+
              |                           |
              +-------------+-------------+
                            |
                            | REST APIs
                            v
                  +-------------------+
                  |    Spring Boot    |
                  |      Backend      |
                  +---------+---------+
                            |
                            | Database Connection
                            v
                  +-------------------+
                  |    SQL Server     |
                  | Centralized DB     |
                  +-------------------+
```

---

# Backend Architecture

```text
React Native Mobile App
          |
          | HTTP Request
          v
+----------------------+
|   REST Controller    |
+----------+-----------+
           |
           v
+----------------------+
|    Service Layer     |
+----------+-----------+
           |
           v
+----------------------+
|  Repository / DAO    |
+----------+-----------+
           |
           v
+----------------------+
|     SQL Server       |
+----------------------+
           |
           | Database Response
           v
+----------------------+
|    REST Response     |
+----------+-----------+
           |
           v
React Native Mobile App
```

---

# API Integration

The desktop and mobile applications communicate with the Spring Boot backend using REST APIs.

The backend handles operations such as:

- User Authentication
- Patient Admission
- Patient Management
- Patient Information
- Patient Vital Information
- Patient Service Management
- Report-related Data
- Database Operations

---

# API Testing

The REST APIs are tested using **Postman**.

Postman is used to verify API requests and responses for patient admission, patient information, patient monitoring, service management, and other backend operations.

---

# Database

**SQL Server** is used as the centralized database for storing and managing patient-related information.

The database manages information such as:

- User Information
- Patient Information
- Admission Details
- Patient Vital Information
- Patient Service Details
- Report-related Information

---

# Project Highlights

- Multi-platform Patient Monitoring System
- Desktop and Mobile Application Integration
- React Native Mobile Application
- PowerBuilder Desktop Application
- Spring Boot REST API Backend
- SQL Server Centralized Database
- Patient Admission Management
- Patient Information Management
- Patient Vital Monitoring
- Patient Service Management
- Report Generation
- REST API Integration
- Centralized Data Management

---

# Development Tools

- **Visual Studio Code** – Mobile Application Development
- **React Native** – Mobile Application Development
- **Expo Go** – Mobile Application Runtime
- **Spring Boot** – Backend Development
- **PowerBuilder** – Desktop Application Development
- **SQL Server Management Studio** – Database Management
- **Postman** – API Testing

---

# Conclusion

PatientVault is a multi-platform Patient Monitoring System that provides an efficient solution for managing patient admissions, patient information, vital information, patient services, and reports.

The system integrates a **PowerBuilder desktop application**, **React Native mobile application**, **Spring Boot REST APIs**, and **SQL Server database** to provide centralized and efficient patient information management.

The project demonstrates the integration of desktop and mobile applications with a centralized backend and database using RESTful API architecture.
