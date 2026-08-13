import { PutCommand, GetCommand, ScanCommand } from "@aws-sdk/lib-dynamodb";
import { db } from "../config/dynamodb.js";

const TABLE_NAME = process.env.DYNAMODB_TABLE_NAME;

export const createUser = async (user) => {
    const command = new PutCommand({
        TableName: TABLE_NAME,
        Item: user,
    });

    await db.send(command);

    return user;
};

export const getUserById = async (id) => {
    const command = new GetCommand({
        TableName: TABLE_NAME,
        Key: {
            id,
        },
    });

    const result = await db.send(command);

    return result.Item || null;
};

export const getUserByEmail = async (email) => {
    const command = new ScanCommand({
        TableName: TABLE_NAME,
        FilterExpression: "email = :email",
        ExpressionAttributeValues: {
            ":email": email,
        },
    });

    const result = await db.send(command);

    return result.Items?.[0] || null;
};