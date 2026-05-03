import { API_URL } from "./utils";

const publicVapidKey = "BPvvbYFYczd-5pgdA_o4ldU7JaujmxF9uXFaP0szQKYc3oZPObqpTc4ofOPtV4YJJafIuYbMKKRnJ0Bd5X7tnYM";

function urlBase64ToUint8Array(base64String: string) {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");

  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);

  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

export async function subscribeToPush() {
  if (!('serviceWorker' in navigator) || !('Notification' in window)) return;

  try {
    // Check current permission state
    if (Notification.permission === 'denied') {
      console.warn("Push notifications are blocked by the user.");
      return 'denied';
    }

    // Request permission if not already granted
    if (Notification.permission !== 'granted') {
      const permission = await Notification.requestPermission();
      if (permission !== 'granted') {
        console.warn("User did not grant notification permission.");
        return 'denied';
      }
    }

    const registration = await navigator.serviceWorker.ready;
    
    // Check if we already have a subscription
    const existingSubscription = await registration.pushManager.getSubscription();
    if (existingSubscription) return 'subscribed';

    const subscription = await registration.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: urlBase64ToUint8Array(publicVapidKey)
    });

    await fetch(`${API_URL}/notifications/subscribe`, {
      method: "POST",
      body: JSON.stringify(subscription),
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${localStorage.getItem('token')}`
      }
    });

    console.log("Push subscription successful");
    return 'subscribed';
  } catch (error: any) {
    if (error.name === 'NotAllowedError') {
      console.warn("Push permission denied by user browser settings.");
      return 'denied';
    }
    console.error("Failed to subscribe to push notifications", error);
    return 'error';
  }
}
