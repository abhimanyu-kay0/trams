# System Architecture & Event-Driven Request Flow

This document details the system architecture, container orchestration, service boundaries, and request flows for the microservices backend project.

---

## Architecture Overview Diagram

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

## Detailed Data & Event Flow Breakdown

### 1. Synchronous Request Routing (Client $\rightarrow$ API Gateway $\rightarrow$ Microservices)
- **API Gateway (`Port 3000`)**: Single entrance for all client traffic.
  - Public routes (`POST /users`, `POST /auth/login`) are proxied directly to **User Service (`Port 3001`)**.
  - Protected routes (`GET /users/me`, `GET /notifications`) undergo JWT token validation in API Gateway's `auth.js` middleware before being proxied to upstream services (`User Service:3001` or `Notification Service:3002`).

### 2. Asynchronous Event Pipeline (User Service $\rightarrow$ RabbitMQ $\rightarrow$ Notification Service)
- **Publisher**: When a user registers (`POST /users`), `User Service` saves the user into `DynamoDB` (table: `users`) and emits a `user.created` event payload to RabbitMQ exchange `user.events`.
- **Message Broker (`Ports 5672 / 15672`)**: RabbitMQ routes the event to `notification.queue` using routing key `user.created`.
- **Consumer**: `Notification Service (`Port 3002`)` consumes the event from `notification.queue`, constructs a `WELCOME` notification message, and persists it into `DynamoDB` (table: `notifications`).
- **Resilience**: Failed events trigger retries via `user.events.retry` (5000ms TTL, max 3 retries) before dead-lettering to `notification.dlq` on `user.events.dlx`.

### 3. Persistence Layer (`Port 8000`)
- **DynamoDB Local**: Shared NoSQL database container running Amazon DynamoDB Local. Both microservices query DynamoDB Local using the AWS SDK Document Client (`@aws-sdk/lib-dynamodb`).
