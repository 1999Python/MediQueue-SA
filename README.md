
# MediQueue SA

An Accessible Appointment Booking and Queue Management
System for South African Public Hospitals.

## Project Overview

MediQueue SA is a web application developed as part of
the B.Sc. Software Development programme at IU
International University of Applied Sciences.

The project aims to improve access to non-emergency
hospital appointments and provide patients with
greater visibility of their queue status.

## Main Features

### Patient Portal

- Patient registration and authentication
- Hospital and department selection
- Appointment booking, rescheduling and cancellation
- Digital queue number and status
- English, Afrikaans and isiXhosa language support
- Responsive interface with visual navigation

### Staff Portal

- Separate staff authentication
- Department-based appointment management
- Staff-assisted appointment booking
- Appointment availability management
- Patient check-in and queue allocation
- Queue progression and appointment completion

## Technologies

- Frontend: React, Vite, JavaScript, CSS
- Backend: Node.js and Express
- Database: SQLite
- Authentication: JWT and bcrypt
- Translation: i18next
- Icons: Lucide React
- Testing: Node.js test runner and Supertest
- Containerisation: Docker and Docker Compose
- Web server: Nginx

## Installation and Execution

Requirements:

- Git
- Docker Desktop with Docker Compose

Clone the repository:

    git clone https://github.com/1999Python/MediQueue-SA.git
    cd MediQueue-SA

Build and start the application:

    docker compose up --build -d

Open the application in a web browser:

    http://localhost:8081

The database is initialised automatically, including
fictional demonstration accounts, hospitals,
departments and appointment availability.

## Demonstration Accounts

| Role | Email | Password |
| --- | --- | --- |
| Patient | patient@example.com | DemoQueue2026! |
| Patient | patient2@example.com | DemoQueue2026! |
| Staff | staff@example.com | DemoQueue2026! |

The demonstration staff member is assigned to
General Outpatients at Groote Schuur Hospital.

All accounts and appointment records are fictional.

## System Architecture

The application follows a client-server architecture.

The React frontend communicates with the Express
backend through a REST API. The backend manages
authentication, business logic and SQLite database
operations.

The frontend and backend run in separate Docker
containers. A persistent Docker volume stores the
database.

## Automated Testing

To execute the backend integration tests locally:

    cd backend
    npm ci
    npm test

The automated tests use an isolated in-memory SQLite
database.

The test runner reported 13 passed tests, including
12 integration checks and their parent test,
with zero failures.

## Stopping the Application

From the project root directory:

    docker compose down

The database remains stored in the Docker volume.

## Limitations

MediQueue SA is an academic prototype and is not
connected to operational hospital systems.

The application does not provide emergency triage,
medical diagnoses, clinical records or appointment
notifications.

Translations and accessibility features require
further evaluation with actual users.

The default demonstration credentials and JWT
configuration are intended for local academic
evaluation only.

## Author

Raadiyah Arend

B.Sc. Software Development

IU International University of Applied Sciences

Module: Project - Software Development

Module Code: DLBSEPPSD01_E
