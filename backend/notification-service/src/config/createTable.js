import { CreateTableCommand } from "@aws-sdk/client-dynamodb";
import { db } from "./dynamodb.js";

export const createNotificationsTable = async () => {
    const command = new CreateTableCommand({
        TableName: "notifications",

        KeySchema: [
            {
                AttributeName: "id",
                KeyType: "HASH",
            },
        ],

        AttributeDefinitions: [
            {
                AttributeName: "id",
                AttributeType: "S",
            },
        ],

        BillingMode: "PAY_PER_REQUEST",
    });

    try {
        await db.send(command);

        console.log("DynamoDB table 'notifications' created.");
    } catch (error) {
        if (error.name === "ResourceInUseException") {
            console.log("DynamoDB table 'notifications' already exists.");
        } else {
            throw error;
        }
    }
};