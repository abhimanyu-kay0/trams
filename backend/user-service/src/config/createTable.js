import {
    CreateTableCommand,
    DescribeTableCommand,
} from "@aws-sdk/client-dynamodb";

import { DynamoDBClient } from "@aws-sdk/client-dynamodb";

const client = new DynamoDBClient({
    region: process.env.AWS_REGION,
    endpoint: process.env.DYNAMODB_ENDPOINT,
    credentials: {
        accessKeyId: process.env.AWS_ACCESS_KEY_ID,
        secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
    },
});

const TABLE_NAME = process.env.DYNAMODB_TABLE_NAME;

export const createUsersTable = async () => {
    try {
        await client.send(
            new DescribeTableCommand({
                TableName: TABLE_NAME,
            })
        );

        console.log(`DynamoDB table '${TABLE_NAME}' already exists.`);
    } catch (error) {
        if (error.name !== "ResourceNotFoundException") {
            throw error;
        }

        await client.send(
            new CreateTableCommand({
                TableName: TABLE_NAME,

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
            })
        );

        console.log(`DynamoDB table '${TABLE_NAME}' created.`);
    }
};