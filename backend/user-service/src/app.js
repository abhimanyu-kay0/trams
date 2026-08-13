import "dotenv/config";
import express from "express";

import { createUsersTable } from "./config/createTable.js";
import { connectRabbitMQ } from "./config/rabbitmq.js";

import userRoutes from "./routes/userRoutes.js";
import authRoutes from "./routes/authRoutes.js";

const app = express();

app.use(express.json());

// Health check
app.get("/health", (req, res) => {
    res.json({
        status: "ok",
        service: "user-service",
    });
});

// Routes
app.use("/users", userRoutes);
app.use("/auth", authRoutes);

const PORT = process.env.PORT || 3001;

const startServer = async () => {
    try {
        await createUsersTable();

        await connectRabbitMQ();

        app.listen(PORT, () => {
            console.log(`User Service running on port ${PORT}`);
        });
    } catch (error) {
        console.error("Failed to start User Service:", error);
        process.exit(1);
    }
};

startServer();