# API Documentation

This document provides complete, accurate API documentation for the microservices backend. It details all publicly exposed endpoints routed through the API Gateway, direct internal service endpoints, authentication requirements, request/response formats, error structures, and event-driven architecture integrations.

---

## Base URL

The **API Gateway** acts as the primary public entry point for all client applications:

```http
http://localhost:3000
```

> [!NOTE]
> All client requests should be directed to `http://localhost:3000`. The gateway validates authentication tokens and proxies requests to the appropriate internal microservices.

---

## Authentication

Authentication across the system uses **JSON Web Tokens (JWT)**.

### How Authentication Works:
1. **Authentication Endpoint**: Clients obtain a token by sending credentials to `POST /auth/login`.
2. **Token Generation**: Upon valid email/password verification (`bcrypt`), the User Service signs a JWT containing user claims (`sub: <user-id>`, `email: <email>`). Tokens expire after 1 hour (`1h`).
3. **Authorization Header**: For protected endpoints, clients must include the JWT in the standard HTTP `Authorization` header:

```http
Authorization: Bearer <JWT_TOKEN>
```

4. **Gateway Verification**: The API Gateway intercepts requests to protected routes (`/users/me`, `/notifications`), verifies the token signature using the secret key, decodes the user ID, and forwards an internal `x-user-id` header downstream.

### Protected vs. Unprotected Gateway Endpoints:
| Route | Method | Authentication | Notes |
| :--- | :--- | :--- | :--- |
| `/health` | `GET` | **Not Required** | Gateway health check |
| `/users` | `POST` | **Not Required** | User registration |
| `/auth/login` | `POST` | **Not Required** | User authentication / token issue |
| `/users/me` | `GET` | **Required** | Retrieves current user profile |
| `/notifications` | `GET` | **Required** | Retrieves user notifications |

---

## Endpoints

All endpoints below are exposed via the **API Gateway** on port `3000`.

---

### GET /health

**Description:**  
Checks the health and availability of the API Gateway.

**Authentication:**  
Not required

**Headers:**  
None required

**Success Response:**  
- **Status Code:** `200 OK`
- **Response Body:**
```json
{
  "status": "ok",
  "service": "api-gateway"
}
```

**Example Request:**  
```bash
curl -X GET http://localhost:3000/health
```

---

### POST /users

**Description:**  
Registers a new user account in the system, hashes the password with `bcrypt`, stores the record in DynamoDB (`users` table), and publishes a `user.created` event to RabbitMQ.

**Authentication:**  
Not required

**Headers:**  
- `Content-Type: application/json`

**Request Body:**  
```json
{
  "name": "John Doe",
  "email": "john@example.com",
  "password": "SecurePassword123"
}
```

**Validation Rules (Zod):**  
- `name`: String, minimum 2 characters, maximum 50 characters.
- `email`: Valid email format.
- `password`: String, minimum 8 characters, maximum 100 characters.

**Success Response:**  
- **Status Code:** `201 Created`
- **Response Body:**
```json
{
  "message": "User registered successfully",
  "user": {
    "id": "2283bbd6-1b55-453b-8b5f-0ab67af9a08e",
    "name": "John Doe",
    "email": "john@example.com",
    "createdAt": "2026-08-13T19:00:49.000Z"
  }
}
```

**Error Responses:**  
- **Status Code:** `400 Bad Request` (Validation Failure)
```json
{
  "message": "Validation failed",
  "errors": [
    {
      "code": "too_small",
      "minimum": 8,
      "type": "string",
      "inclusive": true,
      "exact": false,
      "message": "Password must be at least 8 characters",
      "path": ["password"]
    }
  ]
}
```

- **Status Code:** `409 Conflict` (Email Already Registered)
```json
{
  "message": "Email already registered"
}
```

- **Status Code:** `500 Internal Server Error`
```json
{
  "message": "Failed to register user"
}
```

**Example Request:**  
```bash
curl -X POST http://localhost:3000/users \
  -H "Content-Type: application/json" \
  -d '{"name":"John Doe","email":"john@example.com","password":"SecurePassword123"}'
```

---

### POST /auth/login

**Description:**  
Authenticates a user with their email and password, returning a signed JWT access token and basic user details.

**Authentication:**  
Not required

**Headers:**  
- `Content-Type: application/json`

**Request Body:**  
```json
{
  "email": "john@example.com",
  "password": "SecurePassword123"
}
```

**Validation Rules (Zod):**  
- `email`: Valid email string.
- `password`: Non-empty string.

**Success Response:**  
- **Status Code:** `200 OK`
- **Response Body:**
```json
{
  "message": "Login successful",
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIyMjgzYmJkNi0xYjU1LTQ1M2ItOGI1Zi0wYWI2N2FmOWEwOGUiLCJlbWFpbCI6ImpvaG5AZXhhbXBsZS5jb20iLCJpYXQiOjE3MTU2MDAwMDAsImV4cCI6MTcxNTYwMzYwMH0.signature",
  "user": {
    "id": "2283bbd6-1b55-453b-8b5f-0ab67af9a08e",
    "name": "John Doe",
    "email": "john@example.com",
    "createdAt": "2026-08-13T19:00:49.000Z"
  }
}
```

**Error Responses:**  
- **Status Code:** `400 Bad Request` (Validation Error)
```json
{
  "message": "Validation failed",
  "errors": [
    {
      "code": "invalid_string",
      "validation": "email",
      "message": "Invalid email address",
      "path": ["email"]
    }
  ]
}
```

- **Status Code:** `401 Unauthorized` (Invalid Credentials)
```json
{
  "message": "Invalid email or password"
}
```

- **Status Code:** `500 Internal Server Error`
```json
{
  "message": "Login failed"
}
```

**Example Request:**  
```bash
curl -X POST http://localhost:3000/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"john@example.com","password":"SecurePassword123"}'
```

---

### GET /users/me

**Description:**  
Retrieves the profile of the currently authenticated user based on the JWT token. The password hash is explicitly excluded from the returned payload.

**Authentication:**  
Required (`Bearer <JWT_TOKEN>`)

**Headers:**  
- `Authorization: Bearer <JWT_TOKEN>`

**Success Response:**  
- **Status Code:** `200 OK`
- **Response Body:**
```json
{
  "id": "2283bbd6-1b55-453b-8b5f-0ab67af9a08e",
  "name": "John Doe",
  "email": "john@example.com",
  "createdAt": "2026-08-13T19:00:49.000Z"
}
```

**Error Responses:**  
- **Status Code:** `401 Unauthorized` (Missing or Invalid Token)
```json
{
  "message": "Authentication required"
}
```
or
```json
{
  "message": "Invalid or expired token"
}
```

- **Status Code:** `404 Not Found` (User missing in database)
```json
{
  "message": "User not found"
}
```

- **Status Code:** `500 Internal Server Error`
```json
{
  "message": "Failed to fetch user"
}
```

**Example Request:**  
```bash
curl -X GET http://localhost:3000/users/me \
  -H "Authorization: Bearer <YOUR_JWT_TOKEN>"
```

---

### GET /notifications

**Description:**  
Retrieves notifications stored in DynamoDB (`notifications` table). 

**Authentication:**  
Required (`Bearer <JWT_TOKEN>`)

**Headers:**  
- `Authorization: Bearer <JWT_TOKEN>`

**Success Response:**  
- **Status Code:** `200 OK`
- **Response Body:**
```json
{
  "notifications": [
    {
      "id": "2f7443fe-eb83-4388-9157-c4f37c92dcfe",
      "userId": "2283bbd6-1b55-453b-8b5f-0ab67af9a08e",
      "type": "WELCOME",
      "message": "Welcome, John Doe! Your account has been created successfully.",
      "createdAt": "2026-08-13T19:00:49.041Z",
      "read": false
    }
  ]
}
```

**Error Responses:**  
- **Status Code:** `401 Unauthorized` (Missing or Invalid Token)
```json
{
  "message": "Authentication required"
}
```

- **Status Code:** `500 Internal Server Error`
```json
{
  "message": "Failed to fetch notifications"
}
```

**Example Request:**  
```bash
curl -X GET http://localhost:3000/notifications \
  -H "Authorization: Bearer <YOUR_JWT_TOKEN>"
```

> [!IMPORTANT]
> **Implementation Note on Notification Mutations**: The current codebase only implements `GET /notifications`. Notification update, read status toggle (`PATCH/PUT`), or deletion (`DELETE`) endpoints are **not** currently present in the source code.

---

## Authentication Flow

Below is the sequence of operations required to register, authenticate, and access protected resources:

```text
1. Register Account
   POST /users  --->  {"name": "...", "email": "...", "password": "..."}
   Response: 201 Created

2. Authenticate
   POST /auth/login  --->  {"email": "...", "password": "..."}
   Response: 200 OK  --->  Save 'token' from response

3. Attach Token to Authorization Header
   Authorization: Bearer <token>

4. Access Protected Endpoints
   GET /users/me        (Header: Authorization: Bearer <token>)  --->  200 OK
   GET /notifications   (Header: Authorization: Bearer <token>)  --->  200 OK
```

---

## Microservice Architecture

Request routing and event propagation follow this architecture:

```text
Client Application
       │
       ▼
┌──────────────────────────────┐
│  API Gateway (Port 3000)     │
│  - Verifies JWT Bearer Token │
│  - Injects x-user-id Header  │
└──────┬────────────────┬──────┘
       │                │
 Proxy │                │ Proxy
 /auth & /users         │ /notifications
       │                │
       ▼                ▼
┌──────────────┐  ┌──────────────────────┐
│ User Service │  │ Notification Service │
│ (Port 3001)  │  │ (Port 3002)          │
└──────┬───────┘  └──────────▲───────────┘
       │                     │
       │ Publish Event       │ Consume Event
       │ (user.created)      │ (notification.queue)
       │                     │
       └──────► RabbitMQ ────┘
              (Port 5672)
```

### Event-Driven Flow Details:
1. **User Creation**: `User Service` writes user to DynamoDB table `users`.
2. **Publishing**: `User Service` publishes a `user.created` JSON event message to RabbitMQ exchange `user.events` with routing key `user.created`.
3. **Queue Binding**: RabbitMQ routes the message to queue `notification.queue`.
4. **Consumption & Storage**: `Notification Service` consumes the message from `notification.queue`, formats a `WELCOME` notification item (`{ id, userId, type: "WELCOME", message, createdAt, read: false }`), and stores it in DynamoDB table `notifications`.

---

## Internal Service APIs

While clients should interact exclusively through the **API Gateway (Port 3000)**, the individual microservices expose direct ports locally for isolated testing:

### 1. User Service Direct Endpoints (`http://localhost:3001`)
- `GET http://localhost:3001/health`  
  - **Auth:** None  
  - **Response (`200 OK`):** `{ "status": "ok", "service": "user-service" }`
- `POST http://localhost:3001/users`  
  - **Auth:** None  
  - **Direct endpoint for registration.**
- `POST http://localhost:3001/auth/login`  
  - **Auth:** None  
  - **Direct endpoint for login.**
- `GET http://localhost:3001/users/me`  
  - **Auth:** Requires `x-user-id: <user-id>` header directly (since API Gateway is bypassed). Returns `401 Unauthorized` (`{ "message": "User ID missing" }`) if header is omitted.

### 2. Notification Service Direct Endpoints (`http://localhost:3002`)
- `GET http://localhost:3002/health`  
  - **Auth:** None  
  - **Response (`200 OK`):** `{ "status": "ok", "service": "notification-service" }`
- `GET http://localhost:3002/notifications`  
  - **Auth:** None when accessed directly (bypasses Gateway authentication middleware). Returns all notifications from DynamoDB.

---

## Error Handling

All endpoints follow consistent JSON error structures depending on the failure type:

### 1. Standard Error Format
Used for general application errors (e.g., duplicate email, authentication failure, missing user):
```json
{
  "message": "Error description message"
}
```

### 2. Zod Validation Error Format
Returned when payload validation fails during `POST /users` or `POST /auth/login` (`400 Bad Request`):
```json
{
  "message": "Validation failed",
  "errors": [
    {
      "code": "error_code",
      "message": "Detailed field validation message",
      "path": ["field_name"]
    }
  ]
}
```

---

## Notes

- **Primary Entry Point**: The API Gateway on port `3000` is the single recommended entry point for external client applications.
- **Direct Testing Ports**: Microservices expose local ports (`3001` for User Service, `3002` for Notification Service) for isolated local debugging.
- **Docker Compose Execution**: All services run in containerized environments orchestrated via `docker-compose.yml`. Refer to `README.md` for startup and execution commands.
