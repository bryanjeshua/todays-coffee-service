const express = require("express");
const path = require("path");
const { Kafka } = require("kafkajs");

const PORT = 3000;
const TOPIC_NAME = "coffee_orders";

const kafka = new Kafka({
  clientId: "coffee-app",
  brokers: ["localhost:9092"],
});

const producer = kafka.producer();
const admin = kafka.admin();
const app = express();
let orderSequence = 1;

app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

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

function buildOrderEvent(order) {
  return {
    event_type: "order_created",
    order_id: order.order_id,
    customer_name: order.customer_name,
    coffee_type: order.coffee_type,
    size: order.size,
    timestamp: new Date().toISOString(),
  };
}

function generateOrderId() {
  const nextOrderId = `ORD-${String(orderSequence).padStart(3, "0")}`;
  orderSequence += 1;
  return nextOrderId;
}

app.post("/orders", async (req, res) => {
  const { customer_name, coffee_type, size } = req.body;

  if (!customer_name || !coffee_type || !size) {
    return res.status(400).json({
      message: "customer_name, coffee_type, and size are required",
    });
  }

  const event = buildOrderEvent({
    ...req.body,
    order_id: generateOrderId(),
  });

  try {
    await producer.send({
      topic: TOPIC_NAME,
      messages: [
        {
          key: event.order_id,
          value: JSON.stringify(event),
        },
      ],
    });

    console.log("[Order Service] Order received from API");
    console.log("[Order Service -> Kafka] Published event:", event);

    return res.status(201).json({
      message: "Order published to Kafka",
      event,
    });
  } catch (error) {
    console.error("[Order Service] Failed to publish event:", error.message);
    return res.status(500).json({
      message: "Failed to publish order event",
    });
  }
});

async function startServer() {
  try {
    await ensureTopic();
    await producer.connect();

    app.listen(PORT, () => {
      console.log(`[Order Service] Running on http://localhost:${PORT}`);
      console.log(`[Order Service] Frontend available on http://localhost:${PORT}`);
      console.log(`[Order Service] Publishing events to topic "${TOPIC_NAME}"`);
    });
  } catch (error) {
    console.error("[Order Service] Startup failed:", error.message);
    process.exit(1);
  }
}

async function shutdown() {
  await producer.disconnect();
  process.exit(0);
}

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);

startServer();
