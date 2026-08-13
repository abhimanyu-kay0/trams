import amqp from "amqplib";

const RABBITMQ_URL = process.env.RABBITMQ_URL;

let connection;
let channel;

export const connectRabbitMQ = async () => {
    try {
        connection = await amqp.connect(RABBITMQ_URL);
        channel = await connection.createChannel();

        // Create durable exchange
        await channel.assertExchange(
            "user.events",
            "direct",
            { durable: true }
        );

        console.log("User Service connected to RabbitMQ");

        return channel;
    } catch (error) {
        console.error("RabbitMQ Connection Failed:", error);
        throw error;
    }
};

export const getRabbitChannel = () => {
    if (!channel) {
        throw new Error("RabbitMQ channel not initialized");
    }

    return channel;
};