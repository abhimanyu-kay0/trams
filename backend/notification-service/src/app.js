import "dotenv/config";
import express from "express";
import { createNotificationsTable } from "./config/createTable.js";

import { connectRabbitMQ } from "./config/rabbitmq.js";
import { startUserCreatedConsumer } from "./events/consumer.js";
import notificationRoutes from "./routes/notificationRoutes.js";

const app = express();

app.use(express.json());

app.use("/notifications", notificationRoutes);

app.get("/health", (req, res) => {
    res.json({
        status: "ok",
        service: "notification-service",
    });
});

const PORT = 3002;

const startServer = async () => {
    await createNotificationsTable();

    await connectRabbitMQ();

    await startUserCreatedConsumer();

    app.listen(PORT, () => {
        console.log(`Notification Service running on port ${PORT}`);
    });
};

startServer();