const form = document.getElementById("order-form");
const statusPanel = document.getElementById("status");

function setStatus(message, kind) {
  statusPanel.className = "status-panel";

  if (kind) {
    statusPanel.classList.add(kind);
  }

  statusPanel.innerHTML = message;
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();

  const formData = new FormData(form);
  const payload = {
    customer_name: formData.get("customer_name"),
    coffee_type: formData.get("coffee_type"),
    size: formData.get("size"),
  };

  setStatus("Publishing order event to Kafka...", "");

  try {
    const response = await fetch("/orders", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    });

    const result = await response.json();

    if (!response.ok) {
      throw new Error(result.message || "Request failed");
    }

    setStatus(
      `Order created successfully.<br>Order ID: <strong>${result.event.order_id}</strong><br>Customer: ${result.event.customer_name}<br>Coffee: ${result.event.coffee_type} (${result.event.size})`,
      "success"
    );

    form.reset();
  } catch (error) {
    setStatus(`Failed to create order.<br>${error.message}`, "error");
  }
});
