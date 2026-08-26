# PatientVault

## Patient Monitoring System

## About the Project

PatientVault is a multi-platform Patient Monitoring System designed to simplify patient information management and monitoring operations.

The system integrates a desktop application and a React Native mobile application through Spring Boot REST APIs, with SQL Server as the centralized database.

The application provides a centralized platform for managing patient information, monitoring patient details, maintaining medical records, and accessing patient-related information efficiently through desktop and mobile platforms.

---

## Project Objective

The main objective of PatientVault is to improve patient information management and monitoring by providing a centralized system for storing, accessing, and updating patient-related information.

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
| Database Tool | SQL Server Management Studio |
| API Testing | Postman |
| Mobile Runtime | Expo Go |
| Development Tool | Visual Studio Code |

---

## Key Features

### Authentication

- User Login
- User Authentication
- Role-based Access
- Secure User Access

### Patient Management

- Patient Registration
- Patient Information Management
- Patient Details Management
- Patient Record Tracking
- Patient Status Management

### Patient Monitoring

- Patient Monitoring
- Patient Information Tracking
- Patient Health Data Management
- Patient Status Updates
- Patient History Tracking

### Medical Information Management

- Medical Information Recording
- Medical History Management
- Patient Medical Record Updates
- Health Information Tracking

### Service Management

- Service Creation
- Service Request Management
- Patient-related Service Tracking
- Service Status Updates
- Pending and Completed Service Tracking

### Data Management

- Centralized Patient Database
- Patient Record Retrieval
- Patient Data Updates
- REST API-based Data Communication
- Desktop and Mobile Data Integration

---

## Application Platforms

### Desktop Application

The desktop application is developed using **PowerBuilder** and is used for managing patient information and monitoring operations.

### Mobile Application

The mobile application is developed using **React Native** and runs using **Expo Go**.

The mobile application allows users to access and update patient-related information from mobile devices.

---

## Screenshots

## Mobile Application

### Login

<img src="./images/Login.jpeg" alt="Login Screen" width="300">

### Dashboard

<img src="./images/Dashboard%20Screen.jpeg" alt="Dashboard Screen" width="300">

### Patient Management

<img src="./images/Patient%20Screen.jpeg" alt="Patient Management Screen" width="300">

### Patient Monitoring

<img src="./images/Monitoring%20Screen.jpeg" alt="Patient Monitoring Screen" width="300">

### Patient Details

<img src="./images/Patient%20Details.jpeg" alt="Patient Details Screen" width="300">

---

## Desktop Application

### Patient Management

<img src="./images/Patient%20Management.png" alt="Patient Management Screen" width="800">

### Patient Report

<img src="./images/Patient%20Report%20Screen.png" alt="Patient Report Screen" width="800">

---

# System Architecture

```text
+---------------------------+
|   Desktop Application     |
|       PowerBuilder        |
+-------------+-------------+
              |
              | REST APIs
              |
              v
+---------------------------+
|       Spring Boot         |
|         Backend           |
+-------------+-------------+
              |
              | Database Connection
              |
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
