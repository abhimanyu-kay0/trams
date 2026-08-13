import amqp from "amqplib";

const RABBITMQ_URL = process.env.RABBITMQ_URL;

let connection;
let channel;

export const connectRabbitMQ = async () => {
    try {
        connection = await amqp.connect(RABBITMQ_URL);
        channel = await connection.createChannel();

        // Main exchange
        await channel.assertExchange("user.events", "direct", {
            durable: true,
        });

        // Retry exchange
        await channel.assertExchange("user.events.retry", "direct", {
            durable: true,
        });

        // Dead-letter exchange
        await channel.assertExchange("user.events.dlx", "direct", {
            durable: true,
        });

        // Main queue
        await channel.assertQueue("notification.queue", {
            durable: true,
        });

        await channel.bindQueue(
            "notification.queue",
            "user.events",
            "user.created"
        );

        // Retry queue
        await channel.assertQueue("notification.retry.queue", {
            durable: true,
            arguments: {
                "x-message-ttl": 5000,
                "x-dead-letter-exchange": "user.events",
                "x-dead-letter-routing-key": "user.created",
            },
        });

        await channel.bindQueue(
            "notification.retry.queue",
            "user.events.retry",
            "user.created.retry"
        );

        // Dead-letter queue
        await channel.assertQueue("notification.dlq", {
            durable: true,
        });

        await channel.bindQueue(
            "notification.dlq",
            "user.events.dlx",
            "user.created"
        );

        console.log("Notification Service connected to RabbitMQ");

        return channel;
    } catch (error) {
        console.error("RabbitMQ connection failed:", error);
        throw error;
    }
};

export const getRabbitChannel = () => {
    if (!channel) {
        throw new Error("RabbitMQ channel not initialized");
    }

    return channel;
};