const express = require("express");
const path = require("path");
const { Kafka } = require("kafkajs");
const {
  printInventory,
  hasEnoughInventory,
  deductIngredients,
  getInventorySnapshot,
} = require("./inventory");

const PORT = 3002;
const TOPIC_NAME = "coffee_orders";

const kafka = new Kafka({
  clientId: "coffee-app",
  brokers: ["localhost:9092"],
});

const consumer = kafka.consumer({ groupId: "inventory-group" });
const admin = kafka.admin();
const app = express();
let serviceStatus = "Waiting for events";
let lastProcessedOrder = null;
let recentActivity = [];

app.use(express.static(path.join(__dirname, "public")));

app.get("/api/inventory", (req, res) => {
  res.json({
    service: "inventory-service",
    status: serviceStatus,
    lastProcessedOrder,
    recentActivity,
    inventory: getInventorySnapshot(),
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
    console.log(`[Inventory Service] Frontend available on http://localhost:${PORT}`);
  });

  console.log("[Inventory Service] Initial inventory");
  printInventory();
  console.log("");

  await ensureTopic();
  await consumer.connect();
  await consumer.subscribe({ topic: TOPIC_NAME, fromBeginning: true });

  console.log('[Inventory Service] Waiting for events from "coffee_orders"');
  serviceStatus = 'Connected to topic "coffee_orders"';

  await consumer.run({
    eachMessage: async ({ message }) => {
      const event = JSON.parse(message.value.toString());

      if (event.event_type !== "order_created") {
        return;
      }

      console.log(`[Kafka -> Inventory Service] Processing order ${event.order_id}`);

      if (!hasEnoughInventory()) {
        console.log("Not enough inventory");
        console.log("");
        serviceStatus = `Inventory shortage for ${event.order_id}`;
        recentActivity.unshift({
          order_id: event.order_id,
          status: "Not enough inventory",
          timestamp: event.timestamp,
        });
        recentActivity.splice(8);
        return;
      }

      deductIngredients();
      console.log(`Inventory updated for order ${event.order_id}`);
      printInventory();
      console.log("");

      lastProcessedOrder = event.order_id;
      serviceStatus = `Inventory updated for ${event.order_id}`;
      recentActivity.unshift({
        order_id: event.order_id,
        status: "Inventory updated",
        timestamp: event.timestamp,
      });
      recentActivity.splice(8);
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
  console.error("[Inventory Service] Startup failed:", error.message);
  process.exit(1);
});
