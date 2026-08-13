import { PutCommand } from "@aws-sdk/lib-dynamodb";
import { db } from "../config/dynamodb.js";
import { randomUUID } from "crypto";

export const createWelcomeNotification = async (user) => {
    const notification = {
        id: randomUUID(),
        userId: user.id,
        type: "WELCOME",
        message: `Welcome, ${user.name}! Your account has been created successfully.`,
        createdAt: new Date().toISOString(),
        read: false,
    };

    await db.send(
        new PutCommand({
            TableName: "notifications",
            Item: notification,
        })
    );

    console.log("Notification created:", notification);

    return notification;
};