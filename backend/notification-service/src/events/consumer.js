import { getRabbitChannel } from "../config/rabbitmq.js";
import { createWelcomeNotification } from "../services/notificationService.js";

const EXCHANGE_NAME = "user.events";
const RETRY_EXCHANGE = "user.events.retry";
const DLX_EXCHANGE = "user.events.dlx";

const QUEUE_NAME = "notification.queue";
const ROUTING_KEY = "user.created";

const MAX_RETRIES = 3;

export const startUserCreatedConsumer = async () => {
    const channel = getRabbitChannel();

    await channel.assertExchange(EXCHANGE_NAME, "direct", {
        durable: true,
    });

    const queue = await channel.assertQueue(QUEUE_NAME, {
        durable: true,
    });

    await channel.bindQueue(
        queue.queue,
        EXCHANGE_NAME,
        ROUTING_KEY
    );

    console.log("Notification Service listening for user.created events");

    channel.prefetch(1);

    channel.consume(queue.queue, async (message) => {
        if (!message) return;

        try {
            const event = JSON.parse(message.content.toString());

            console.log("Received event:", event);

            await createWelcomeNotification(event.data);

            channel.ack(message);

        } catch (error) {
            console.error("Error processing message:", error);

            const retryCount =
                Number(message.properties.headers?.["x-retry-count"]) || 0;

            if (retryCount < MAX_RETRIES) {
                console.log(
                    `Retrying message (${retryCount + 1}/${MAX_RETRIES})`
                );

                channel.publish(
                    RETRY_EXCHANGE,
                    "user.created.retry",
                    message.content,
                    {
                        persistent: true,
                        contentType: "application/json",
                        headers: {
                            "x-retry-count": retryCount + 1,
                        },
                    }
                );

                channel.ack(message);

            } else {
                console.log("Max retries reached. Sending to DLQ.");

                channel.publish(
                    DLX_EXCHANGE,
                    "user.created",
                    message.content,
                    {
                        persistent: true,
                        contentType: "application/json",
                        headers: {
                            "x-retry-count": retryCount,
                        },
                    }
                );

                channel.ack(message);
            }
        }
    });
};