import type Echo from "laravel-echo";
import { tokenStorage } from "./tokenStorage";

let echoInstance: Echo<"reverb"> | null = null;
let EchoConstructor: (new (options: Record<string, unknown>) => Echo<"reverb">) | null = null;
let PusherRuntime: unknown = null;
let preloadPromise: Promise<void> | null = null;

/**
 * Lazily loads `laravel-echo` and `pusher-js` so importing `disconnectEcho`
 * in global auth/axios modules never bloats initial First Load JS bundles.
 */
export const preloadEchoDeps = (): Promise<void> => {
  if (typeof window === "undefined") {
    return Promise.resolve();
  }
  if (EchoConstructor && PusherRuntime) {
    return Promise.resolve();
  }
  if (!preloadPromise) {
    preloadPromise = Promise.all([import("laravel-echo"), import("pusher-js")])
      .then(([echoMod, pusherMod]) => {
        EchoConstructor = echoMod.default as unknown as new (
          options: Record<string, unknown>
        ) => Echo<"reverb">;
        PusherRuntime = pusherMod.default;
      })
      .catch((err) => {
        preloadPromise = null;
        console.warn("[Echo] Failed to load WebSocket client dependencies:", err);
      });
  }
  return preloadPromise;
};

/**
 * Get or initialize the singleton Laravel Echo instance configured for Laravel Reverb.
 */
export const getEcho = (): Echo<"reverb"> | null => {
  if (typeof window === "undefined") {
    return null;
  }

  const token = tokenStorage.getToken();

  if (echoInstance) {
    // Update authorization header if token changed
    if (token && echoInstance.connector?.options?.auth?.headers) {
      echoInstance.connector.options.auth.headers.Authorization = `Bearer ${token}`;
    }
    return echoInstance;
  }

  if (!EchoConstructor || !PusherRuntime) {
    void preloadEchoDeps();
    return null;
  }

  const key = process.env.NEXT_PUBLIC_REVERB_APP_KEY || "taj-reverb-key";
  const host =
    process.env.NEXT_PUBLIC_REVERB_HOST ||
    (window.location.hostname === "localhost" ? "127.0.0.1" : window.location.hostname);
  const port = parseInt(process.env.NEXT_PUBLIC_REVERB_PORT || "8080", 10);
  const scheme =
    process.env.NEXT_PUBLIC_REVERB_SCHEME ||
    (window.location.protocol === "https:" ? "https" : "http");
  const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api/v1";
  const authEndpoint = `${apiUrl.replace(/\/v1\/?$/, "")}/broadcasting/auth`;

  // Attach Pusher to window to satisfy Echo requirements
  (window as unknown as { Pusher: unknown }).Pusher = PusherRuntime;

  try {
    echoInstance = new EchoConstructor({
      broadcaster: "reverb",
      key,
      wsHost: host,
      wsPort: port,
      wssPort: port,
      forceTLS: scheme === "https",
      enabledTransports: ["ws", "wss"],
      authEndpoint,
      auth: {
        headers: {
          Authorization: token ? `Bearer ${token}` : "",
          Accept: "application/json",
        },
      },
    });
  } catch (err) {
    console.warn("[Echo] Failed to initialize Laravel Reverb WebSocket client:", err);
    return null;
  }

  return echoInstance;
};

/**
 * Disconnect and tear down the Echo WebSocket connection.
 */
export const disconnectEcho = (): void => {
  if (echoInstance) {
    try {
      echoInstance.disconnect();
    } catch {
      // Ignored
    }
    echoInstance = null;
  }
};
