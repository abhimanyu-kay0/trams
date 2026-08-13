import { getRabbitChannel } from "../config/rabbitmq.js";

const EXCHANGE_NAME = "user.events";

export const publishUserCreated = (user) => {
    const channel = getRabbitChannel();

    const message = {
        event: "user.created",
        data: user,
        timestamp: new Date().toISOString(),
    };

    const published = channel.publish(
        EXCHANGE_NAME,
        "user.created",
        Buffer.from(JSON.stringify(message)),
        {
            persistent: true,
            contentType: "application/json",
        }
    );

    if (!published) {
        console.warn("RabbitMQ write buffer is full");
    }

    console.log("Published event:", message);
};