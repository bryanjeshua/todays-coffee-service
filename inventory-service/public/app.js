const statusElement = document.getElementById("service-status");
const lastOrderElement = document.getElementById("last-order");
const inventoryGrid = document.getElementById("inventory-grid");
const activityList = document.getElementById("activity-list");

function renderInventory(data) {
  statusElement.textContent = data.status;
  lastOrderElement.textContent = data.lastProcessedOrder
    ? `Last processed order: ${data.lastProcessedOrder}`
    : "No orders processed yet.";

  inventoryGrid.innerHTML = Object.entries(data.inventory)
    .map(
      ([name, value]) => `
        <article class="inventory-tile">
          <p>${name.replace("_", " ")}</p>
          <strong>${value}</strong>
        </article>
      `
    )
    .join("");

  if (!data.recentActivity.length) {
    activityList.innerHTML =
      '<article class="empty-state">No inventory activity yet.</article>';
    return;
  }

  activityList.innerHTML = data.recentActivity
    .map(
      (item) => `
        <article class="activity-item">
          <p><strong>${item.order_id}</strong></p>
          <p>${item.status}</p>
          <p>${new Date(item.timestamp).toLocaleString()}</p>
        </article>
      `
    )
    .join("");
}

async function loadInventory() {
  try {
    const response = await fetch("/api/inventory");
    const data = await response.json();
    renderInventory(data);
  } catch (error) {
    statusElement.textContent = "Failed to load inventory data.";
  }
}

loadInventory();
setInterval(loadInventory, 2000);
