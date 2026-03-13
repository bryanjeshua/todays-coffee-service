const statusElement = document.getElementById("service-status");
const notificationsElement = document.getElementById("notifications");

function renderNotifications(data) {
  statusElement.textContent = data.status;

  if (!data.notifications.length) {
    notificationsElement.innerHTML =
      '<article class="empty-state">No notifications received yet.</article>';
    return;
  }

  notificationsElement.innerHTML = data.notifications
    .map(
      (item) => `
        <article class="notification-item">
          <strong>${item.order_id} • ${item.coffee_type}</strong>
          <p>Customer: ${item.customer_name}</p>
          <p>Size: ${item.size}</p>
          <p>Timestamp: ${new Date(item.timestamp).toLocaleString()}</p>
        </article>
      `
    )
    .join("");
}

async function loadNotifications() {
  try {
    const response = await fetch("/api/notifications");
    const data = await response.json();
    renderNotifications(data);
  } catch (error) {
    statusElement.textContent = "Failed to load notification data.";
  }
}

loadNotifications();
setInterval(loadNotifications, 2000);
