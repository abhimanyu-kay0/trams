import express from "express";
import { GetCommand } from "@aws-sdk/lib-dynamodb";
import { db } from "../config/dynamodb.js";
import { register } from "../controllers/userController.js";

const router = express.Router();

router.post("/", register);

router.get("/me", async (req, res) => {
    try {
        const userId = req.headers["x-user-id"];

        if (!userId) {
            return res.status(401).json({
                message: "User ID missing",
            });
        }

        const result = await db.send(
            new GetCommand({
                TableName: "users",
                Key: {
                    id: userId,
                },
            })
        );

        if (!result.Item) {
            return res.status(404).json({
                message: "User not found",
            });
        }

        // Never send the password back to the client
        const { passwordHash, ...user } = result.Item;

        res.json(user);
    } catch (error) {
        console.error("Failed to fetch user:", error);

        res.status(500).json({
            message: "Failed to fetch user",
        });
    }
});

export default router;