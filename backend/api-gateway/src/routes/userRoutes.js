import express from "express";
import { authenticate } from "../middleware/auth.js";
import { createProxyMiddleware } from "http-proxy-middleware";

const router = express.Router();

router.use(
    authenticate,
    createProxyMiddleware({
        target: process.env.USER_SERVICE_URL,
        changeOrigin: true,
        pathRewrite: (path) => {
            return `/users${path}`;
        },
    })
);

export default router;