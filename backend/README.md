# Event-Driven Microservices Backend Architecture

A robust, event-driven Node.js microservices backend built with Express, API Gateway pattern, RabbitMQ message broker, DynamoDB NoSQL database, JWT authentication, and Docker Compose containerization.

---

## 2. Overview

This project implements an event-driven microservices architecture designed to handle user registration, user authentication, and automated welcome notifications.

### Core Architecture Responsibilities:
- **API Gateway**: Acts as the single entry point for all client requests. It handles centralized JWT authentication verification for protected routes and proxies requests to downstream microservices.
- **User Service**: Manages user registration, password hashing (`bcrypt`), login authentication, user profile management, and stores user data in DynamoDB. Upon successful user registration, it publishes a `user.created` event asynchronously to RabbitMQ.
- **Notification Service**: Listens for `user.created` events published to RabbitMQ. When an event is received, it generates a personalized `WELCOME` notification and persists it into DynamoDB. It also exposes an API endpoint to retrieve user notifications.
- **RabbitMQ**: Serves as the asynchronous message broker that decouples the User Service from the Notification Service. Includes retry exchanges/queues and a Dead Letter Queue (DLQ) for resilient event processing.
- **DynamoDB (Local)**: Provides NoSQL persistence for user records and notification logs. Tables are dynamically created on service startup if they do not already exist.

---

## 3. Architecture

### System Architecture & Request Flow

```mermaid
flowchart TD
    %% Client Layer
    subgraph ClientLayer ["Client Layer"]
        Client["Client / HTTP Client / PowerShell"]
    end

    %% Docker Compose Environment
    subgraph DockerCompose ["Docker Compose Local Orchestration Layer"]

        %% API Gateway
        subgraph GatewayContainer ["API Gateway Container (Port 3000)"]
            APIGateway["API Gateway Service<br/>(Express + http-proxy-middleware)<br/>JWT Auth Middleware"]
        end

        %% Microservices Layer
        subgraph Services ["Microservices Layer"]
            UserService["User Service (Port 3001)<br/>• Registration & Auth<br/>• DynamoDB Repository<br/>• Event Publisher"]
            NotifService["Notification Service (Port 3002)<br/>• Event Consumer<br/>• Welcome Notification Generator<br/>• Notifications API"]
        end

        %% Message Broker Subgraph
        subgraph MessageBroker ["Message Broker (RabbitMQ Container)"]
            RabbitMQ["RabbitMQ Broker (Ports 5672 / 15672)<br/>• Exchange: user.events (direct)<br/>• Queue: notification.queue<br/>• Retry Queue: notification.retry.queue<br/>• DLQ: notification.dlq"]
        end

        %% Database Subgraph
        subgraph Database ["Persistence Layer (DynamoDB Local Container)"]
            DynamoDB["DynamoDB Local (Port 8000)<br/>• Table: users<br/>• Table: notifications"]
        end
    end

    %% Synchronous Request Flows
    Client -->|"1. Synchronous HTTP Requests<br/>(POST /users, POST /auth/login, GET /users/me, GET /notifications)"| APIGateway

    APIGateway -->|"2a. Proxy /auth & /users requests"| UserService
    APIGateway -->|"2b. Proxy /notifications requests"| NotifService

    %% Database Operations
    UserService -->|"3a. Store / Fetch User Records<br/>(Table: users)"| DynamoDB
    NotifService -->|"3b. Store / Fetch Notifications<br/>(Table: notifications)"| DynamoDB

    %% Asynchronous Event-Driven Flow
    UserService -->|"4. Publish 'user.created' event<br/>(Exchange: user.events, Routing Key: user.created)"| RabbitMQ
    RabbitMQ -->|"5. Consume 'user.created' event<br/>(Queue: notification.queue)"| NotifService

    %% Styling
    classDef clientFill fill:#e1f5fe,stroke:#0288d1,stroke-width:2px;
    classDef gatewayFill fill:#fff3e0,stroke:#f57c00,stroke-width:2px;
    classDef serviceFill fill:#e8f5e9,stroke:#388e3c,stroke-width:2px;
    classDef brokerFill fill:#f3e5f5,stroke:#7b1fa2,stroke-width:2px;
    classDef dbFill fill:#ffebee,stroke:#d32f2f,stroke-width:2px;

    class Client clientFill;
    class APIGateway gatewayFill;
    class UserService,NotifService serviceFill;
    class RabbitMQ brokerFill;
    class DynamoDB dbFill;
```

---

## 4. Services

| Service | Port(s) | Primary Responsibility |
| :--- | :--- | :--- |
| **API Gateway** | `3000` | Reverse proxy, request routing, centralized JWT authentication middleware, CORS & security header management. |
| **User Service** | `3001` | User registration, authentication, profile retrieval (`GET /users/me`), DynamoDB user persistence, RabbitMQ event publishing. |
| **Notification Service** | `3002` | Consumes `user.created` events from RabbitMQ, creates `WELCOME` notifications in DynamoDB, exposes `GET /notifications`. |
| **RabbitMQ** | `5672` (AMQP)<br/>`15672` (UI) | Asynchronous message broker facilitating decoupled event-driven communication. Management console enabled. |
| **DynamoDB Local** | `8000` | Local Amazon DynamoDB database container providing persistent NoSQL storage for all microservices. |

---

## 5. Tech Stack

- **Runtime & Framework**: Node.js (v22 Alpine), Express.js (v5)
- **API Gateway & Routing**: `http-proxy-middleware`
- **Security & Auth**: JSON Web Tokens (`jsonwebtoken`), Password Hashing (`bcrypt`), `helmet`, `cors`
- **Validation**: Zod (`zod`)
- **Message Broker**: RabbitMQ (`amqplib`)
- **Database**: AWS DynamoDB Local (`@aws-sdk/client-dynamodb`, `@aws-sdk/lib-dynamodb`)
- **Containerization**: Docker, Docker Compose

---

## 6. Project Structure

```text
backend/
├── docker-compose.yml
├── api-gateway/
│   ├── Dockerfile
│   ├── package.json
│   ├── package-lock.json
│   ├── .env
│   ├── .gitignore
│   └── src/
│       ├── app.js
│       ├── middleware/
│       │   └── auth.js
│       └── routes/
│           ├── authRoutes.js
│           ├── notificationRoutes.js
│           └── userRoutes.js
├── user-service/
│   ├── Dockerfile
│   ├── package.json
│   ├── package-lock.json
│   ├── .env
│   ├── .gitignore
│   └── src/
│       ├── app.js
│       ├── config/
│       │   ├── createTable.js
│       │   ├── dynamodb.js
│       │   └── rabbitmq.js
│       ├── controllers/
│       │   ├── authController.js
│       │   └── userController.js
│       ├── events/
│       │   └── publisher.js
│       ├── repositories/
│       │   └── userRepository.js
│       ├── routes/
│       │   ├── authRoutes.js
│       │   └── userRoutes.js
│       ├── services/
│       │   ├── authService.js
│       │   └── userService.js
│       └── validators/
│           ├── authValidator.js
│           └── userValidator.js
└── notification-service/
    ├── Dockerfile
    ├── package.json
    ├── package-lock.json
    ├── .env
    ├── .gitignore
    └── src/
        ├── app.js
        ├── config/
        │   ├── createTable.js
        │   ├── dynamodb.js
        │   └── rabbitmq.js
        ├── controllers/
        │   └── notificationController.js
        ├── events/
        │   └── consumer.js
        ├── routes/
        │   └── notificationRoutes.js
        └── services/
            └── notificationService.js
```

---

## 7. Prerequisites

Before running the project locally, ensure you have the following installed:
- [Docker Desktop](https://www.docker.com/products/docker-desktop/) (includes Docker Engine and Docker Compose v2)
- [Node.js](https://nodejs.org/) (v18+ recommended if running services outside Docker)
- PowerShell (Windows) or Terminal (macOS/Linux) for API testing

---

## 8. Environment Variables

Environment variables are configured in `.env` files within each service directory and overridden appropriately in `docker-compose.yml` for containerized networking.

> [!NOTE]
> AWS credentials (`dummy`) and default RabbitMQ credentials (`admin`/`admin123`) listed below are development-only placeholders used for local DynamoDB Local and local RabbitMQ container authentication.

### 1. API Gateway (`api-gateway/.env`)
| Variable | Local Default | Docker Compose Value | Description |
| :--- | :--- | :--- | :--- |
| `PORT` | `3000` | `3000` | Gateway listening port |
| `USER_SERVICE_URL` | `http://localhost:3001` | `http://user-service:3001` | Upstream User Service endpoint |
| `NOTIFICATION_SERVICE_URL` | `http://localhost:3002` | `http://notification-service:3002` | Upstream Notification Service endpoint |
| `JWT_SECRET` | `your-super-secret-development-key-change-this` | `your-super-secret-jwt-key` | Secret key for verifying JWT tokens |

### 2. User Service (`user-service/.env`)
| Variable | Local Default | Docker Compose Value | Description |
| :--- | :--- | :--- | :--- |
| `PORT` | `3001` | `3001` | Service listening port |
| `AWS_REGION` | `ap-south-1` | `us-east-1` | AWS Region for DynamoDB client |
| `AWS_ACCESS_KEY_ID` | `dummy` | `dummy` | AWS Access Key ID (development) |
| `AWS_SECRET_ACCESS_KEY` | `dummy` | `dummy` | AWS Secret Access Key (development) |
| `DYNAMODB_ENDPOINT` | `http://localhost:8000` | `http://dynamodb:8000` | DynamoDB Local connection endpoint |
| `DYNAMODB_TABLE_NAME` | `users` | `users` | Table name for storing user data |
| `RABBITMQ_URL` | `amqp://admin:admin123@localhost:5672` | `amqp://admin:admin123@rabbitmq:5672` | RabbitMQ connection URL |
| `JWT_SECRET` | `your-super-secret-development-key-change-this` | `your-super-secret-jwt-key` | Secret key for signing JWT tokens |

### 3. Notification Service (`notification-service/.env`)
| Variable | Local Default | Docker Compose Value | Description |
| :--- | :--- | :--- | :--- |
| `PORT` | `3002` | `3002` | Service listening port |
| `AWS_REGION` | `us-east-1` | `us-east-1` | AWS Region for DynamoDB client |
| `AWS_ACCESS_KEY_ID` | `dummy` | `dummy` | AWS Access Key ID (development) |
| `AWS_SECRET_ACCESS_KEY` | `dummy` | `dummy` | AWS Secret Access Key (development) |
| `DYNAMODB_ENDPOINT` | `http://localhost:8000` | `http://dynamodb:8000` | DynamoDB Local connection endpoint |
| `RABBITMQ_URL` | `amqp://admin:admin123@localhost:5672` | `amqp://admin:admin123@rabbitmq:5672` | RabbitMQ connection URL |

---

## 9. Running Locally

Follow these steps to build and start the microservices using Docker Compose:

### 1. Build and Start Services
Navigate to the `backend` directory and run:

```bash
cd backend
docker compose build
docker compose up -d
```

### 2. Verify Container Status
Check that all 5 containers are up and running:

```bash
docker compose ps
```

**Expected Output:**
- `microservices-rabbitmq` (Running, healthy)
- `microservices-dynamodb` (Running)
- `user-service` (Running)
- `notification-service` (Running)
- `api-gateway` (Running)

### 3. Verify Health Check Endpoints
You can test the API Gateway health status:

```powershell
Invoke-RestMethod -Uri "http://localhost:3000/health" -Method GET
```

**Response:**
```json
{
  "status": "ok",
  "service": "api-gateway"
}
```

### 4. Stop Services
To stop and remove all containers, networks, and volumes:

```bash
docker compose down -v
```

---

## 10. API Documentation

All API requests should be sent through the **API Gateway** on port `3000`.

---

### 1. Health Check
- **Method**: `GET`
- **URL**: `http://localhost:3000/health`
- **Authentication**: None
- **Response** (`200 OK`):
  ```json
  {
    "status": "ok",
    "service": "api-gateway"
  }
  ```

---

### 2. User Registration
- **Method**: `POST`
- **URL**: `http://localhost:3000/users` *(Proxied to User Service `POST /users`)*
- **Authentication**: None
- **Headers**: `Content-Type: application/json`
- **Request Body**:
  ```json
  {
    "name": "Docker Test 2",
    "email": "docker1000@example.com",
    "password": "TestPass123"
  }
  ```
- **Validation Rules**:
  - `name`: String, minimum 2 chars, maximum 50 chars.
  - `email`: Valid email format.
  - `password`: String, minimum 8 chars, maximum 100 chars.

- **Successful Response** (`201 Created`):
  ```json
  {
    "message": "User registered successfully",
    "user": {
      "id": "2283bbd6-1b55-453b-8b5f-0ab67af9a08e",
      "name": "Docker Test 2",
      "email": "docker1000@example.com",
      "createdAt": "2026-08-13T19:00:49.000Z"
    }
  }
  ```
- **Error Responses**:
  - `400 Bad Request` (Validation error via Zod):
    ```json
    {
      "message": "Validation failed",
      "errors": [
        {
          "code": "too_small",
          "minimum": 8,
          "path": ["password"],
          "message": "Password must be at least 8 characters"
        }
      ]
    }
    ```
  - `409 Conflict` (Email already registered):
    ```json
    {
      "message": "Email already registered"
    }
    ```

#### PowerShell Example:
```powershell
Invoke-RestMethod -Uri "http://localhost:3000/users" -Method POST -ContentType "application/json" -Body '{"name":"Docker Test 2","email":"docker1000@example.com","password":"TestPass123"}'
```

---

### 3. User Login
- **Method**: `POST`
- **URL**: `http://localhost:3000/auth/login` *(Proxied to User Service `POST /auth/login`)*
- **Authentication**: None
- **Headers**: `Content-Type: application/json`
- **Request Body**:
  ```json
  {
    "email": "docker1000@example.com",
    "password": "TestPass123"
  }
  ```
- **Successful Response** (`200 OK`):
  ```json
  {
    "message": "Login successful",
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "user": {
      "id": "2283bbd6-1b55-453b-8b5f-0ab67af9a08e",
      "name": "Docker Test 2",
      "email": "docker1000@example.com",
      "createdAt": "2026-08-13T19:00:49.000Z"
    }
  }
  ```
- **Error Responses**:
  - `401 Unauthorized`:
    ```json
    {
      "message": "Invalid email or password"
    }
    ```

#### PowerShell Example:
```powershell
$login = Invoke-RestMethod -Uri "http://localhost:3000/auth/login" -Method POST -ContentType "application/json" -Body '{"email":"docker1000@example.com","password":"TestPass123"}'
$token = $login.token
```

---

### 4. Get User Profile (Protected)
- **Method**: `GET`
- **URL**: `http://localhost:3000/users/me` *(Proxied to User Service `GET /users/me`)*
- **Authentication**: Required (`Bearer <token>`)
- **Headers**: `Authorization: Bearer <token>`
- **Successful Response** (`200 OK`):
  ```json
  {
    "id": "2283bbd6-1b55-453b-8b5f-0ab67af9a08e",
    "name": "Docker Test 2",
    "email": "docker1000@example.com",
    "createdAt": "2026-08-13T19:00:49.000Z"
  }
  ```
- **Error Responses**:
  - `401 Unauthorized` (Missing/Invalid Token or Missing User ID):
    ```json
    {
      "message": "Invalid or expired token"
    }
    ```
  - `404 Not Found`:
    ```json
    {
      "message": "User not found"
    }
    ```

#### PowerShell Example:
```powershell
Invoke-RestMethod -Uri "http://localhost:3000/users/me" -Method GET -Headers @{ Authorization = "Bearer $token" }
```

---

### 5. Get Notifications (Protected)
- **Method**: `GET`
- **URL**: `http://localhost:3000/notifications` *(Proxied to Notification Service `GET /notifications/`)*
- **Authentication**: Required (`Bearer <token>`)
- **Headers**: `Authorization: Bearer <token>`
- **Successful Response** (`200 OK`):
  ```json
  {
    "notifications": [
      {
        "id": "2f7443fe-eb83-4388-9157-c4f37c92dcfe",
        "userId": "2283bbd6-1b55-453b-8b5f-0ab67af9a08e",
        "type": "WELCOME",
        "message": "Welcome, Docker Test 2! Your account has been created successfully.",
        "createdAt": "2026-08-13T19:00:49.041Z",
        "read": false
      }
    ]
  }
  ```
- **Error Responses**:
  - `401 Unauthorized`:
    ```json
    {
      "message": "Authentication required"
    }
    ```

#### PowerShell Example:
```powershell
Invoke-RestMethod -Uri "http://localhost:3000/notifications" -Method GET -Headers @{ Authorization = "Bearer $token" }
```

---

## 11. Authentication

Authentication across the system relies on JSON Web Tokens (JWT):

1. **User Authentication & Token Generation**:
   - The user calls `POST /auth/login` with their credentials.
   - User Service checks user existence, compares the submitted password against `passwordHash` in DynamoDB using `bcrypt.compare()`.
   - On verification, User Service signs a JWT containing payload `{ sub: user.id, email: user.email }` using `JWT_SECRET` with an expiration time of 1 hour (`1h`).
2. **API Gateway Middleware Verification**:
   - Protected routes (`/users/*` and `/notifications/*`) utilize the `authenticate` middleware in API Gateway (`api-gateway/src/middleware/auth.js`).
   - The middleware checks for an `Authorization: Bearer <token>` header.
   - It verifies the signature and validity of the token using `jwt.verify(token, process.env.JWT_SECRET)`.
   - It decodes `sub` (User ID) and injects an internal header `x-user-id: decoded.sub` into the proxy request before forwarding to upstream microservices.

---

## 12. Event-Driven Notification Flow

Below is the complete step-by-step lifecycle of a registration event across services:

```text
[Client] ---> POST /users ---> [API Gateway] ---> Proxy ---> [User Service]
                                                                  |
                                                1. Hash Password (bcrypt)
                                                2. Put Item in DynamoDB ('users')
                                                3. Publish 'user.created' Event
                                                                  |
                                                                  v
                                                        [RabbitMQ Exchange: user.events]
                                                                  |
                                                                  v
                                                        [Queue: notification.queue]
                                                                  |
                                                                  v
                                                     [Notification Service]
                                                                  |
                                                1. Consume Message
                                                2. Construct WELCOME Notification
                                                3. Put Item in DynamoDB ('notifications')
                                                4. Send ACK to RabbitMQ
```

### Flow Breakdown:
1. **User Registration**: Client sends `POST /users` request to API Gateway, which forwards it to User Service.
2. **Persistence**: User Service validates input using Zod, hashes password with `bcrypt`, generates a UUID `id`, and saves the record into DynamoDB (`users` table).
3. **Event Publishing**: User Service calls `publishUserCreated(eventUser)` in `user-service/src/events/publisher.js`. The publisher formats the event payload:
   ```json
   {
     "event": "user.created",
     "data": {
       "id": "2283bbd6-1b55-453b-8b5f-0ab67af9a08e",
       "name": "Docker Test 2",
       "email": "docker1000@example.com",
       "createdAt": "2026-08-13T19:00:49.000Z"
     },
     "timestamp": "2026-08-13T19:00:49.001Z"
   }
   ```
   The event is published to RabbitMQ exchange `user.events` with routing key `user.created` and `persistent: true`.
4. **Event Consumption**: Notification Service consumer (`notification-service/src/events/consumer.js`) is bound to `notification.queue` on exchange `user.events` with routing key `user.created`.
5. **Notification Generation**: The consumer parses the message, calls `createWelcomeNotification(event.data)` in `notificationService.js`, which creates a notification object:
   ```json
   {
     "id": "2f7443fe-eb83-4388-9157-c4f37c92dcfe",
     "userId": "2283bbd6-1b55-453b-8b5f-0ab67af9a08e",
     "type": "WELCOME",
     "message": "Welcome, Docker Test 2! Your account has been created successfully.",
     "createdAt": "2026-08-13T19:00:49.041Z",
     "read": false
   }
   ```
6. **Persistence**: Notification Service puts the record into the DynamoDB `notifications` table and sends an `ack` to RabbitMQ.
7. **Client Retrieval**: Client retrieves the notification via `GET /notifications` through API Gateway.

---

## 13. Docker / Docker Compose

The entire architecture is orchestrated using `docker-compose.yml`:

### Containers Configured:
1. `microservices-rabbitmq` (`rabbitmq:4-management`):
   - Internal URL: `amqp://admin:admin123@rabbitmq:5672`
   - Ports: `5672` (AMQP broker), `15672` (RabbitMQ Management Dashboard)
   - Volume: `rabbitmq_data` for persistent queue state.
   - Healthcheck: `rabbitmq-diagnostics -q ping` (interval 5s, timeout 5s, retries 10).
2. `microservices-dynamodb` (`amazon/dynamodb-local:latest`):
   - Command: `-jar DynamoDBLocal.jar -sharedDb`
   - Port: `8000:8000`
   - Volume: `dynamodb_data` mapped to `/home/dynamodblocal/data`.
3. `user-service`:
   - Port: `3001:3001`
   - Dependencies: `rabbitmq` (service_healthy), `dynamodb` (service_started).
4. `notification-service`:
   - Port: `3002:3002`
   - Dependencies: `rabbitmq` (service_healthy), `dynamodb` (service_started).
5. `api-gateway`:
   - Port: `3000:3000`
   - Dependencies: `user-service` (service_started), `notification-service` (service_started).

---

## 14. Testing / Verification

You can execute a complete end-to-end integration test using Windows PowerShell:

```powershell
# Step 1: Register a new user
$regResponse = Invoke-RestMethod -Uri "http://localhost:3000/users" -Method POST -ContentType "application/json" -Body '{"name":"Evaluator Test","email":"evaluator@example.com","password":"SecurePassword123"}'
Write-Output $regResponse.message

# Step 2: Login to obtain JWT Token
$loginResponse = Invoke-RestMethod -Uri "http://localhost:3000/auth/login" -Method POST -ContentType "application/json" -Body '{"email":"evaluator@example.com","password":"SecurePassword123"}'
$token = $loginResponse.token
Write-Output "JWT Token obtained: $token"

# Step 3: Fetch current user profile (Protected Route)
$profile = Invoke-RestMethod -Uri "http://localhost:3000/users/me" -Method GET -Headers @{ Authorization = "Bearer $token" }
Write-Output "User Profile:"
$profile | Format-List

# Step 4: Fetch user notifications generated via RabbitMQ event (Protected Route)
$notifications = Invoke-RestMethod -Uri "http://localhost:3000/notifications" -Method GET -Headers @{ Authorization = "Bearer $token" }
Write-Output "Notifications:"
$notifications.notifications | Format-List
```

---

## 15. Error Handling

- **Request Validation**: Handled by Zod schemas (`safeParse`), returning `400 Bad Request` with structured error details.
- **Duplicate Resources**: Checks existing user email before creation, returning `409 Conflict`.
- **Authentication Errors**: Invalid or missing Bearer tokens return `401 Unauthorized`.
- **RabbitMQ Retry & Dead Letter Queue (DLQ)**:
  - If `notification-service` encounters an error while processing a message, it retries up to 3 times (`MAX_RETRIES = 3`) via `user.events.retry` exchange and `notification.retry.queue` with a 5000ms TTL.
  - After 3 unsuccessful retries, the message is published to Dead Letter Exchange (`user.events.dlx`) and stored in `notification.dlq` for manual inspection and debugging.

---

## 16. Design Decisions

- **API Gateway Pattern**: Prevents clients from needing to track individual microservice addresses and ports. Centralizes cross-cutting security concerns (JWT verification, rate-limiting, CORS).
- **Asynchronous Decoupling via RabbitMQ**: Eliminates tight coupling between user creation and notification delivery. User registration completes immediately without waiting for notification processing.
- **DynamoDB Local for Data Persistence**: Provides fast NoSQL key-value lookups with zero database setup required for developers. Automatic table provisioning scripts (`createTable.js`) ensure seamless onboarding.
- **Docker Compose Orchestration**: Ensures reproducible environments across development, testing, and evaluation setups with automated dependency ordering based on health checks.

---

## 17. Submission & Local Execution Notes

To evaluate this codebase:
1. Clone the repository and navigate to the project directory:
   ```bash
   cd backend
   ```
2. Launch the entire container environment:
   ```bash
   docker compose up -d
   ```
3. Run the PowerShell verification script provided in Section 14 to verify registration, authentication, profile fetching, and RabbitMQ event-driven notification creation.

---

## 18. Future Improvements

The following enhancements can be made for production readiness:
- **Cloud Database Deployment**: Replace DynamoDB Local with managed AWS DynamoDB using IAM roles.
- **Production RabbitMQ Cluster**: Deploy a clustered RabbitMQ setup with SSL/TLS encryption.
- **Automated Test Suite**: Implement unit and integration tests using Jest and Supertest.
- **Dead Letter Queue (DLQ) Management UI**: Build a dashboard or background worker to re-queue failed DLQ messages.
- **Centralized Logging & Observability**: Integrate OpenTelemetry and Winston/ELK stack for distributed tracing across microservices.
- **CI/CD Automation**: Implement GitHub Actions workflows for automated linting, testing, and container deployment.
