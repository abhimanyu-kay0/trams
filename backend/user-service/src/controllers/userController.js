import { registerUser } from "../services/userService.js";
import { registerUserSchema } from "../validators/userValidator.js";

export const register = async (req, res) => {
    try {
        const validationResult = registerUserSchema.safeParse(req.body);

        if (!validationResult.success) {
            return res.status(400).json({
                message: "Validation failed",
                errors: validationResult.error.issues,
            });
        }

        const user = await registerUser(validationResult.data);

        res.status(201).json({
            message: "User registered successfully",
            user,
        });
    } catch (error) {
        console.error("Registration error:", error);

        res.status(error.statusCode || 500).json({
            message: error.message || "Failed to register user",
        });
    }
};