import "dotenv/config";
import express from "express";
import helmet from "helmet";
import cors from "cors";
import { createProxyMiddleware } from "http-proxy-middleware";
import notificationRoutes from "./routes/notificationRoutes.js";

import userRoutes from "./routes/userRoutes.js";

const app = express();

app.use(helmet());
app.use(cors());

app.get("/health", (req, res) => {
    res.json({
        status: "ok",
        service: "api-gateway",
    });
});

// Authentication routes
app.use(
    "/auth",
    createProxyMiddleware({
        target: process.env.USER_SERVICE_URL,
        changeOrigin: true,
        pathRewrite: (path) => {
            return `/auth${path}`;
        },
    })
);

// Protected user routes
app.use("/users", userRoutes);
app.use("/notifications", notificationRoutes);

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
    console.log(`API Gateway running on port ${PORT}`);
});