/**
 * Firebase Configuration & Initialization
 * CSC583 - Realtime Notification System Demo
 * 
 * ==========================================================
 * ARCHITECTURE NOTE:
 * This file serves as the "Infrastructure Layer" of our app.
 * It initializes the connection to Firebase services, which
 * act as our serverless backend.
 * 
 * In a microservices architecture, this would be analogous to
 * configuring connections to message brokers or databases.
 * ==========================================================
 */

// Import Firebase SDK modules (using CDN for simplicity - no build step needed)
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";

/**
 * ============================================================
 * TODO: PASTE YOUR FIREBASE CONFIG HERE
 * ============================================================
 * 
 * Steps to get your config:
 * 1. Go to https://console.firebase.google.com/
 * 2. Create a new project (or select existing one)
 * 3. Click the gear icon ⚙️ → Project Settings
 * 4. Scroll to "Your apps" → Click "Add app" → Choose Web (</>)
 * 5. Register app (no need for Firebase Hosting yet)
 * 6. Copy the firebaseConfig object and paste below
 * 
 * IMPORTANT: Also enable Firestore in the Firebase Console:
 * 1. Go to Build → Firestore Database
 * 2. Click "Create database"
 * 3. Start in TEST MODE (for demo purposes)
 * 4. Choose a location close to you
 * ============================================================
 */
// const firebaseConfig = {
//     apiKey: "YOUR_API_KEY_HERE",
//     authDomain: "YOUR_PROJECT_ID.firebaseapp.com",
//     projectId: "YOUR_PROJECT_ID",
//     storageBucket: "YOUR_PROJECT_ID.appspot.com",
//     messagingSenderId: "YOUR_SENDER_ID",
//     appId: "YOUR_APP_ID"
//     // measurementId is optional, you can omit it
// };
const firebaseConfig = {
    apiKey: "AIzaSyARkkezvh5c9pJkdSpDffReWh8kGcDhLZk",
    authDomain: "csc583-notification-system.firebaseapp.com",
    projectId: "csc583-notification-system",
    storageBucket: "csc583-notification-system.firebasestorage.app",
    messagingSenderId: "138174343674",
    appId: "1:138174343674:web:0f2b2b202b74df13d8dc43",
    measurementId: "G-8X7S1GTSVS"
  };
  
// ============================================================
// Initialize Firebase
// ============================================================

// Initialize the Firebase app instance
const app = initializeApp(firebaseConfig);

// Get Firestore database instance
// This is the core of our realtime data layer
const db = getFirestore(app);

// Export the database instance for use in other modules
export { db };

// Log initialization status (helpful for debugging)
console.log("🔥 Firebase initialized successfully");
console.log("📊 Firestore database ready");

