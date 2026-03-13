const express = require("express");
const path = require("path");
const { Kafka } = require("kafkajs");

const PORT = 3001;
const TOPIC_NAME = "coffee_orders";

const kafka = new Kafka({
  clientId: "coffee-app",
  brokers: ["localhost:9092"],
});

const consumer = kafka.consumer({ groupId: "notification-group" });
const admin = kafka.admin();
const app = express();
const notifications = [];
let serviceStatus = "Waiting for events";

app.use(express.static(path.join(__dirname, "public")));

app.get("/api/notifications", (req, res) => {
  res.json({
    service: "notification-service",
    status: serviceStatus,
    notifications,
  });
});

async function ensureTopic() {
  await admin.connect();
  await admin.createTopics({
    waitForLeaders: true,
    topics: [
      {
        topic: TOPIC_NAME,
        numPartitions: 1,
        replicationFactor: 1,
      },
    ],
  });
  await admin.disconnect();
}

async function startConsumer() {
  app.listen(PORT, () => {
    console.log(`[Notification Service] Frontend available on http://localhost:${PORT}`);
  });

  await ensureTopic();
  await consumer.connect();
  await consumer.subscribe({ topic: TOPIC_NAME, fromBeginning: true });

  console.log('[Notification Service] Waiting for events from "coffee_orders"');
  serviceStatus = 'Connected to topic "coffee_orders"';

  await consumer.run({
    eachMessage: async ({ message }) => {
      const event = JSON.parse(message.value.toString());

      if (event.event_type !== "order_created") {
        return;
      }

      console.log("[Kafka -> Notification Service] New coffee order received");
      console.log(`Order ID: ${event.order_id}`);
      console.log(`Coffee: ${event.coffee_type}`);
      console.log(`Customer: ${event.customer_name}`);
      console.log("");

      serviceStatus = `Last event received: ${event.order_id}`;
      notifications.unshift({
        order_id: event.order_id,
        customer_name: event.customer_name,
        coffee_type: event.coffee_type,
        size: event.size,
        timestamp: event.timestamp,
      });
      notifications.splice(8);
    },
  });
}

async function shutdown() {
  await consumer.disconnect();
  process.exit(0);
}

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);

startConsumer().catch((error) => {
  console.error("[Notification Service] Startup failed:", error.message);
  process.exit(1);
});
