/**
 * Main Application Logic
 * CSC583 - Realtime Notification System Demo
 * 
 * ==========================================================
 * ARCHITECTURE OVERVIEW:
 * 
 * This file implements two key architectural components:
 * 
 * 1. NOTIFICATION ORCHESTRATOR (sendNotification function)
 *    - Receives notification requests from the UI
 *    - Determines the channel (email/sms/inapp)
 *    - Writes to Firestore (our event store/message broker)
 *    - In a real system, this might trigger Cloud Functions
 *      to actually send emails/SMS
 * 
 * 2. REALTIME EVENT LISTENER (listenForNotifications function)
 *    - Subscribes to Firestore collection changes
 *    - Uses onSnapshot for push-based updates (not polling!)
 *    - Updates UI reactively when events arrive
 *    - This is the "In-App Channel" consumer
 * 
 * EVENT-DRIVEN FLOW:
 * [User] → [Orchestrator] → [Firestore] → [Listener] → [UI]
 *                              ↓
 *                    (Could trigger Cloud Functions
 *                     for Email/SMS in production)
 * ==========================================================
 */

// Import Firestore functions for database operations
import { 
    collection,      // Reference to a collection
    addDoc,          // Add a new document
    serverTimestamp, // Server-side timestamp
    onSnapshot,      // Realtime listener
    query,           // Build queries
    orderBy,         // Order results
    limit            // Limit results
} from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";

// Import our initialized Firestore instance
import { db } from "./firebase-config.js";

// ============================================================
// CONSTANTS & CONFIGURATION
// ============================================================

// Collection name in Firestore
const NOTIFICATIONS_COLLECTION = "notifications";

// Maximum notifications to display (prevents UI overload)
const MAX_NOTIFICATIONS = 50;

// Channel display configuration
const CHANNEL_CONFIG = {
    email: { icon: "📧", label: "Email" },
    sms: { icon: "💬", label: "SMS" },
    inapp: { icon: "🔔", label: "In-App" }
};

// ============================================================
// DOM ELEMENT REFERENCES
// ============================================================

const notifyForm = document.getElementById("notifyForm");
const channelSelect = document.getElementById("channel");
const senderInput = document.getElementById("sender");
const messageInput = document.getElementById("message");
const feedContainer = document.getElementById("feed");
const feedEmpty = document.getElementById("feedEmpty");
const connectionStatus = document.getElementById("connectionStatus");
const filterButtons = document.querySelectorAll(".filter-btn");

// Current filter state
let currentFilter = "all";

// ============================================================
// NOTIFICATION ORCHESTRATOR
// ============================================================

/**
 * Sends a notification to Firestore.
 * 
 * This function acts as our "Notification Orchestrator" - 
 * the central point that handles notification creation.
 * 
 * In a production system, this might:
 * - Validate the notification
 * - Enrich it with user data
 * - Trigger different downstream services based on channel
 * 
 * For this demo, it simply writes to Firestore, which then
 * triggers realtime updates to all connected clients.
 * 
 * @param {string} channel - The notification channel (email/sms/inapp)
 * @param {string} message - The notification message content
 * @param {string} sender - Optional sender identifier
 * @returns {Promise<string>} - The ID of the created document
 */
async function sendNotification(channel, message, sender = "System") {
    console.log(`📤 Orchestrator: Sending ${channel} notification...`);
    
    try {
        // Create the notification document
        // serverTimestamp() ensures consistent time across clients
        const notificationData = {
            channel: channel,
            message: message,
            sender: sender || "System",
            createdAt: serverTimestamp(),
            // In production, you might add:
            // - userId (who should receive it)
            // - status (pending, sent, delivered)
            // - priority (high, normal, low)
        };
        
        // Write to Firestore - this is the "event publication"
        const docRef = await addDoc(
            collection(db, NOTIFICATIONS_COLLECTION), 
            notificationData
        );
        
        console.log(`✅ Notification created with ID: ${docRef.id}`);
        
        // Simulate channel-specific actions (for demo purposes)
        simulateChannelDelivery(channel, message);
        
        return docRef.id;
        
    } catch (error) {
        console.error("❌ Error sending notification:", error);
        throw error;
    }
}

/**
 * Simulates what would happen in a real notification system.
 * In production, this logic would be in Cloud Functions.
 * 
 * @param {string} channel - The channel type
 * @param {string} message - The message content
 */
function simulateChannelDelivery(channel, message) {
    switch (channel) {
        case "email":
            console.log(`📧 [SIMULATED] Email would be sent via SendGrid/SES`);
            console.log(`   Subject: New Notification`);
            console.log(`   Body: ${message}`);
            break;
        case "sms":
            console.log(`💬 [SIMULATED] SMS would be sent via Twilio`);
            console.log(`   Message: ${message}`);
            break;
        case "inapp":
            console.log(`🔔 [SIMULATED] In-app notification delivered via realtime listener`);
            break;
    }
}

// ============================================================
// REALTIME EVENT LISTENER (In-App Channel Consumer)
// ============================================================

/**
 * Sets up a realtime listener for notifications.
 * 
 * This is the core of our event-driven architecture:
 * - Uses Firestore's onSnapshot for PUSH-based updates
 * - No polling needed - Firebase handles the WebSocket connection
 * - All connected clients receive updates simultaneously
 * 
 * This represents our "In-App Notification Channel" - the browser
 * is a subscriber to the notification event stream.
 */
function listenForNotifications() {
    console.log("📡 Setting up realtime listener...");
    
    // Build a query: get notifications ordered by creation time (newest first)
    const notificationsQuery = query(
        collection(db, NOTIFICATIONS_COLLECTION),
        orderBy("createdAt", "desc"),
        limit(MAX_NOTIFICATIONS)
    );
    
    // Subscribe to realtime updates
    // onSnapshot returns an unsubscribe function (useful for cleanup)
    const unsubscribe = onSnapshot(
        notificationsQuery,
        (snapshot) => {
            // Success callback - called on every change
            handleNotificationUpdate(snapshot);
            updateConnectionStatus("connected");
        },
        (error) => {
            // Error callback
            console.error("❌ Listener error:", error);
            updateConnectionStatus("error", error.message);
        }
    );
    
    // Return unsubscribe function (could be used for cleanup)
    return unsubscribe;
}

/**
 * Handles updates from the Firestore listener.
 * Called whenever the notifications collection changes.
 * 
 * @param {QuerySnapshot} snapshot - Firestore query snapshot
 */
function handleNotificationUpdate(snapshot) {
    console.log(`📥 Received ${snapshot.docs.length} notifications`);
    
    // Clear existing notifications (simple approach for demo)
    clearFeed();
    
    if (snapshot.empty) {
        showEmptyState();
        return;
    }
    
    hideEmptyState();
    
    // Render each notification
    snapshot.docs.forEach((doc) => {
        const data = doc.data();
        renderNotification(doc.id, data);
    });
    
    // Apply current filter
    applyFilter(currentFilter);
}

// ============================================================
// UI RENDERING FUNCTIONS
// ============================================================

/**
 * Renders a single notification card to the feed.
 * 
 * @param {string} id - Document ID
 * @param {Object} data - Notification data
 */
function renderNotification(id, data) {
    const { channel, message, sender, createdAt } = data;
    
    // Get channel config
    const channelInfo = CHANNEL_CONFIG[channel] || { icon: "📌", label: channel };
    
    // Format timestamp
    const timeString = formatTimestamp(createdAt);
    
    // Create notification card HTML
    const card = document.createElement("div");
    card.className = "notification-card";
    card.dataset.channel = channel;
    card.dataset.id = id;
    
    card.innerHTML = `
        <div class="notification-card-header">
            <span class="channel-badge ${channel}">
                ${channelInfo.icon} ${channelInfo.label}
            </span>
            <span class="notification-time">${timeString}</span>
        </div>
        <p class="notification-message">${escapeHtml(message)}</p>
        ${sender ? `<p class="notification-sender">— ${escapeHtml(sender)}</p>` : ""}
    `;
    
    // Add to feed
    feedContainer.appendChild(card);
}

/**
 * Formats a Firestore timestamp for display.
 * 
 * @param {Timestamp} timestamp - Firestore timestamp
 * @returns {string} - Formatted time string
 */
function formatTimestamp(timestamp) {
    if (!timestamp) return "Just now";
    
    const date = timestamp.toDate();
    const now = new Date();
    const diffMs = now - date;
    const diffSec = Math.floor(diffMs / 1000);
    const diffMin = Math.floor(diffSec / 60);
    const diffHour = Math.floor(diffMin / 60);
    
    if (diffSec < 60) return "Just now";
    if (diffMin < 60) return `${diffMin}m ago`;
    if (diffHour < 24) return `${diffHour}h ago`;
    
    return date.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit"
    });
}

/**
 * Escapes HTML to prevent XSS.
 * 
 * @param {string} text - Raw text
 * @returns {string} - Escaped text
 */
function escapeHtml(text) {
    const div = document.createElement("div");
    div.textContent = text;
    return div.innerHTML;
}

/**
 * Clears all notifications from the feed.
 */
function clearFeed() {
    const cards = feedContainer.querySelectorAll(".notification-card");
    cards.forEach(card => card.remove());
}

/**
 * Shows the empty state message.
 */
function showEmptyState() {
    feedEmpty.classList.remove("hidden");
}

/**
 * Hides the empty state message.
 */
function hideEmptyState() {
    feedEmpty.classList.add("hidden");
}

/**
 * Updates the connection status indicator.
 * 
 * @param {string} status - Status type (connected/connecting/error)
 * @param {string} message - Optional message
 */
function updateConnectionStatus(status, message = "") {
    connectionStatus.className = "connection-status " + status;
    const statusText = connectionStatus.querySelector(".status-text");
    
    switch (status) {
        case "connected":
            statusText.textContent = "🟢 Connected - Listening for updates";
            break;
        case "error":
            statusText.textContent = `🔴 Error: ${message}`;
            break;
        default:
            statusText.textContent = "🟡 Connecting...";
    }
}

// ============================================================
// FILTER FUNCTIONALITY
// ============================================================

/**
 * Applies a channel filter to the notification feed.
 * This is a simple client-side filter for demo purposes.
 * 
 * @param {string} channel - Channel to filter by, or "all"
 */
function applyFilter(channel) {
    currentFilter = channel;
    
    const cards = feedContainer.querySelectorAll(".notification-card");
    let visibleCount = 0;
    
    cards.forEach(card => {
        if (channel === "all" || card.dataset.channel === channel) {
            card.classList.remove("hidden");
            visibleCount++;
        } else {
            card.classList.add("hidden");
        }
    });
    
    // Show empty state if no visible notifications
    if (visibleCount === 0 && cards.length > 0) {
        // No matching notifications for this filter
        // Could show a "No X notifications" message here
    }
    
    // Update active button state
    filterButtons.forEach(btn => {
        btn.classList.toggle("active", btn.dataset.channel === channel);
    });
}

/**
 * Sets up filter button click handlers.
 */
function setupFilterButtons() {
    filterButtons.forEach(btn => {
        btn.addEventListener("click", () => {
            applyFilter(btn.dataset.channel);
        });
    });
}

// ============================================================
// FORM HANDLING
// ============================================================

/**
 * Handles form submission.
 * Extracts values and calls the orchestrator.
 * 
 * @param {Event} event - Form submit event
 */
async function handleFormSubmit(event) {
    event.preventDefault();
    
    // Get form values
    const channel = channelSelect.value;
    const message = messageInput.value.trim();
    const sender = senderInput.value.trim();
    
    if (!message) {
        alert("Please enter a message");
        return;
    }
    
    // Disable form during submission
    const submitBtn = notifyForm.querySelector("button[type='submit']");
    submitBtn.disabled = true;
    submitBtn.textContent = "Sending...";
    
    try {
        // Call the orchestrator
        await sendNotification(channel, message, sender);
        
        // Clear form on success
        messageInput.value = "";
        
        // Visual feedback
        submitBtn.textContent = "✓ Sent!";
        setTimeout(() => {
            submitBtn.innerHTML = '<span class="btn-icon">🚀</span> Send Notification';
            submitBtn.disabled = false;
        }, 1000);
        
    } catch (error) {
        alert("Failed to send notification. Check console for details.");
        submitBtn.innerHTML = '<span class="btn-icon">🚀</span> Send Notification';
        submitBtn.disabled = false;
    }
}

// ============================================================
// INITIALIZATION
// ============================================================

/**
 * Initializes the application.
 * Sets up event listeners and starts the realtime subscription.
 */
function init() {
    console.log("🚀 Initializing Realtime Notification System...");
    
    // Setup form submission handler
    notifyForm.addEventListener("submit", handleFormSubmit);
    
    // Setup filter buttons
    setupFilterButtons();
    
    // Start listening for notifications (this is the key part!)
    // The listener will automatically receive updates when
    // any client writes to the notifications collection
    listenForNotifications();
    
    console.log("✅ Application initialized");
    console.log("📖 Open this page in multiple tabs to see realtime sync!");
}

// Start the app when DOM is ready
if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
} else {
    init();
}

