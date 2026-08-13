import { ScanCommand } from "@aws-sdk/lib-dynamodb";
import { db } from "../config/dynamodb.js";

export const getNotifications = async (req, res) => {
    try {
        const result = await db.send(
            new ScanCommand({
                TableName: "notifications",
            })
        );

        res.json({
            notifications: result.Items || [],
        });
    } catch (error) {
        console.error("Failed to fetch notifications:", error);

        res.status(500).json({
            message: "Failed to fetch notifications",
        });
    }
};