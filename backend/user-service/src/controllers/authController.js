import { loginUser } from "../services/authService.js";
import { loginSchema } from "../validators/authValidator.js";

export const login = async (req, res) => {
    try {
        const validationResult = loginSchema.safeParse(req.body);

        if (!validationResult.success) {
            return res.status(400).json({
                message: "Validation failed",
                errors: validationResult.error.issues,
            });
        }

        const result = await loginUser(validationResult.data);

        res.status(200).json({
            message: "Login successful",
            ...result,
        });
    } catch (error) {
        console.error("Login error:", error);

        res.status(error.statusCode || 500).json({
            message: error.message || "Login failed",
        });
    }
};