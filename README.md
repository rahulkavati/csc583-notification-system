# 📡 Realtime Notification System

**CSC583 - Architecture Tradeoff Analysis Demo**

A web-based demonstration of real-time notifications using Firebase, showcasing event-driven architecture patterns.

![Architecture Style](https://img.shields.io/badge/Architecture-Event--Driven-blue)
![Firebase](https://img.shields.io/badge/Backend-Firebase-orange)
![License](https://img.shields.io/badge/License-MIT-green)

---

## 🎯 Overview

This project demonstrates **Architecture A: Event-Driven/Realtime** for the CSC583 architecture tradeoff analysis. It shows how real-time notifications can be delivered across multiple channels (Email, SMS, In-App) using serverless Firebase services.

### Key Features

- ⚡ **Real-time updates** - No page refresh needed, uses WebSocket-based listeners
- 📧 **Multi-channel support** - Email, SMS, and In-App notification types
- 🔥 **Serverless** - No backend server required, runs entirely on Firebase
- 🎨 **Modern UI** - Clean, responsive interface with dark theme
- 🔍 **Client-side filtering** - Filter notifications by channel type

---

## 🏗️ Architecture

```
┌─────────────────┐      ┌─────────────────┐      ┌─────────────────┐
│   Browser UI    │      │    Firestore    │      │   Browser UI    │
│   (Client A)    │      │  (Event Store)  │      │   (Client B)    │
└────────┬────────┘      └────────┬────────┘      └────────┬────────┘
         │                        │                        │
         │  1. Write notification │                        │
         │ ─────────────────────► │                        │
         │                        │                        │
         │                        │  2. Push update        │
         │  3. Push update        │ ──────────────────────►│
         │ ◄───────────────────── │                        │
         │                        │                        │
         ▼                        ▼                        ▼
    [UI Update]            [Persistent]            [UI Update]
```

### Event-Driven Flow

1. **User Action** → User submits notification form
2. **Orchestrator** → `sendNotification()` writes document to Firestore
3. **Event Store** → Firestore acts as the message broker/event store
4. **Listeners** → All connected clients receive updates via `onSnapshot()`
5. **UI Update** → Each client renders the new notification

### Why This is Event-Driven

| Characteristic | Our Implementation |
|---------------|-------------------|
| **Decoupled producers/consumers** | Writer doesn't know about readers |
| **Push-based delivery** | Firestore pushes changes to subscribers |
| **Event persistence** | All notifications stored in Firestore |
| **Real-time** | Sub-second latency for updates |
| **Scalable** | Firebase handles connection management |

---

## 📁 Project Structure

```
csc583-notification-system/
├── public/
│   ├── index.html          # Main HTML page
│   ├── style.css           # Styling (dark theme, responsive)
│   ├── firebase-config.js  # Firebase initialization
│   └── app.js              # Application logic (orchestrator + listener)
├── README.md               # This file
├── firebase.json           # Firebase Hosting config (created during init)
└── .firebaserc             # Firebase project config (created during init)
```

---

## 🚀 Quick Start

### Prerequisites

- Node.js 16+ (for Firebase CLI)
- A Google account (for Firebase)

### 1. Firebase Setup

1. Go to [Firebase Console](https://console.firebase.google.com/)
2. Click **"Create a project"** (or use existing)
3. Name your project (e.g., `csc583-notifications`)
4. Disable Google Analytics (not needed for demo)
5. Click **Create project**

### 2. Enable Firestore

1. In Firebase Console, go to **Build → Firestore Database**
2. Click **"Create database"**
3. Select **"Start in test mode"** (important for demo!)
4. Choose a location (e.g., `us-central`)
5. Click **Enable**

### 3. Get Firebase Config

1. Go to **Project Settings** (gear icon ⚙️)
2. Scroll to **"Your apps"** section
3. Click **"Add app"** → Select **Web** (`</>`)
4. Register app name (e.g., "notification-demo")
5. **Copy the `firebaseConfig` object**

### 4. Configure the App

Open `public/firebase-config.js` and replace the placeholder config:

```javascript
const firebaseConfig = {
    apiKey: "AIza...",           // Your actual key
    authDomain: "your-project.firebaseapp.com",
    projectId: "your-project",
    storageBucket: "your-project.appspot.com",
    messagingSenderId: "123456789",
    appId: "1:123456789:web:abc123"
};
```

### 5. Run Locally

**Option A: Using Firebase CLI (Recommended)**

```bash
# Install Firebase CLI globally
npm install -g firebase-tools

# Login to Firebase
firebase login

# Initialize Firebase in your project
cd csc583-notification-system
firebase init hosting

# When prompted:
# - Select your Firebase project
# - Public directory: public
# - Single-page app: No
# - Don't overwrite index.html

# Start local server
firebase emulators:start --only hosting

# Open http://localhost:5000
```

**Option B: Using any static server**

```bash
# Using Python 3
cd public
python -m http.server 8000

# Using Node's npx
npx serve public

# Open http://localhost:8000
```

### 6. Test It!

1. Open the app in **two browser tabs** (or two different browsers)
2. In Tab 1: Select a channel and send a notification
3. Watch it appear **instantly** in Tab 2!

---

## 🎮 Demo Script (For Class Presentation)

### Setup Before Demo
- Have the app open in two browser windows, side by side
- Both should show the notification feed

### Demo Steps

1. **Introduction** (30 sec)
   > "This is a real-time notification system built with Firebase. It demonstrates event-driven architecture."

2. **Show the Architecture** (1 min)
   > "When I send a notification, it goes to Firestore, which acts as our event store. All connected clients are subscribed to changes."

3. **Live Demo** (2 min)
   - Send an Email notification from Window 1
   - Point out how it appears in Window 2 **without refresh**
   - Send an SMS notification from Window 2
   - Show both windows updating simultaneously
   - Demonstrate the filter buttons

4. **Explain the Code** (1-2 min)
   - Show `sendNotification()` - the orchestrator
   - Show `listenForNotifications()` - the event listener
   - Explain the decoupling

5. **Architecture Tradeoffs** (1 min)
   > "This event-driven approach gives us: real-time updates, decoupled components, and scalability. The tradeoff is eventual consistency and debugging complexity."

---

## 📊 Firestore Security Rules (Production)

For the demo, test mode is fine. For production, use these rules:

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /notifications/{notificationId} {
      // Anyone can read notifications
      allow read: if true;
      
      // Anyone can create notifications (for demo)
      allow create: if request.resource.data.keys().hasAll(['channel', 'message', 'createdAt']);
      
      // No updates or deletes
      allow update, delete: if false;
    }
  }
}
```

---

## 🔧 Optional Enhancements

### Add Cloud Function for Real Notifications

Create `functions/index.js`:

```javascript
const functions = require("firebase-functions");
const admin = require("firebase-admin");

admin.initializeApp();

exports.processNotification = functions.firestore
    .document("notifications/{notificationId}")
    .onCreate(async (snap, context) => {
        const notification = snap.data();
        
        if (notification.channel === "email") {
            // Integrate with SendGrid
            console.log("Would send email:", notification.message);
        } else if (notification.channel === "sms") {
            // Integrate with Twilio
            console.log("Would send SMS:", notification.message);
        }
        
        // Update document with status
        return snap.ref.update({ status: "processed" });
    });
```

---

## 🆚 Architecture Comparison

| Aspect | Event-Driven (This Demo) | Request-Response (Traditional) |
|--------|-------------------------|-------------------------------|
| **Coupling** | Loose | Tight |
| **Updates** | Real-time push | Polling or refresh |
| **Scaling** | Automatic (Firebase) | Manual load balancing |
| **Consistency** | Eventual | Immediate |
| **Complexity** | Medium | Low |
| **Use Case** | Live feeds, chat | Forms, CRUD |

---

## 🐛 Troubleshooting

### "Permission denied" errors
- Make sure Firestore is in **test mode**
- Or update security rules (see above)

### Notifications not appearing
- Check browser console for errors
- Verify Firebase config is correct
- Ensure Firestore is enabled

### "Firebase not defined" error
- Check that script tags are `type="module"`
- Verify CDN URLs are accessible

---

## 📚 Resources

- [Firebase Documentation](https://firebase.google.com/docs)
- [Firestore Realtime Listeners](https://firebase.google.com/docs/firestore/query-data/listen)
- [Firebase Free Tier Limits](https://firebase.google.com/pricing)

---

## 📄 License

MIT License - Feel free to use for educational purposes.

---

**Built for CSC583 Architecture Tradeoff Analysis** 🎓

