import { createProxyMiddleware } from "http-proxy-middleware";

const authRoutes = createProxyMiddleware({
    target: process.env.USER_SERVICE_URL,
    changeOrigin: true,
});

export default authRoutes;