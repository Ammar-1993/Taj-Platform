const isEnabled =
  process.env.NODE_ENV === "production" ||
  process.env.NEXT_PUBLIC_ENABLE_SENTRY_DEV === "true";

type SentryModule = typeof import("@sentry/nextjs");

let sentryInitPromise: Promise<SentryModule> | null = null;
let coreInitialized = false;
const earlyExceptions: unknown[] = [];

// Two-stage Sentry client initialization:
// Stage 1 (Core error + trace telemetry, WITHOUT heavy rrweb Session Replay) is deferred
// until first user interaction or a 6s post-load quiet window (or immediately if an early
// unhandled error occurs), keeping initial FCP/LCP/TBT 100% unblocked on mobile CPUs.
// Stage 2 (Session Replay integration) attaches lazily during idle time after interaction.
const initCoreSentry = (): Promise<SentryModule> => {
  if (sentryInitPromise) {
    return sentryInitPromise;
  }

  sentryInitPromise = import("@sentry/nextjs").then((Sentry) => {
    Sentry.init({
      dsn: process.env.NEXT_PUBLIC_SENTRY_DSN,
      environment: process.env.NEXT_PUBLIC_VERCEL_ENV ?? process.env.NODE_ENV,

      // Route through the Next.js same-origin tunnel to circumvent ad-blockers & regional ISP timeouts
      tunnel: "/monitoring",

      // Ignore client network timeouts and ad-blocker sinkholes to avoid capturing them as application errors
      ignoreErrors: [
        "ERR_CONNECTION_TIMED_OUT",
        "Failed to fetch",
        "NetworkError",
        "Network request failed",
        "Load failed",
        "ERR_BLOCKED_BY_CLIENT",
        "net::ERR_FAILED",
      ],

      // 20% sampling in production to control costs
      tracesSampleRate: process.env.NODE_ENV === "production" ? 0.2 : 0.05,

      // Capture session replays only on errors in production (attached lazily in Stage 2)
      replaysOnErrorSampleRate: process.env.NODE_ENV === "production" ? 1.0 : 0.0,
      replaysSessionSampleRate: 0.0,

      integrations: (defaults) => {
        // Exclude Replay from initial boot so rrweb DOM serialization never runs during page load
        const filteredDefaults = defaults.filter(
          (integration) => integration.name !== "Replay"
        );

        return [
          ...filteredDefaults,
          Sentry.consoleLoggingIntegration({ levels: ["warn", "error"] }),
        ];
      },

      enableLogs: process.env.NODE_ENV === "production",
      enabled: true,

      beforeSendLog(log) {
        const msg = typeof log.message === "string" ? log.message : "";
        if (
          msg.includes("sentry.io") ||
          msg.includes("envelope") ||
          msg.includes("/monitoring") ||
          msg.includes("ERR_CONNECTION_TIMED_OUT") ||
          msg.includes("ERR_BLOCKED_BY_CLIENT")
        ) {
          return null;
        }
        return log;
      },

      beforeSend(event) {
        const msg = event.exception?.values?.[0]?.value ?? "";
        if (msg.includes("WS_ABORT") || msg.includes("OPERATION_ABORTED")) {
          return null;
        }

        if (
          msg.includes("sentry.io") ||
          msg.includes("envelope") ||
          msg.includes("/monitoring") ||
          msg.includes("ERR_CONNECTION_TIMED_OUT") ||
          msg.includes("ERR_BLOCKED_BY_CLIENT")
        ) {
          return null;
        }

        if (
          event.logger === "console" &&
          (msg.includes("sentry") || msg.includes("ingest"))
        ) {
          return null;
        }

        return event;
      },
    });

    coreInitialized = true;

    // Flush any early unhandled errors captured before core init finished
    while (earlyExceptions.length > 0) {
      const err = earlyExceptions.shift();
      if (err) {
        Sentry.captureException(err);
      }
    }

    return Sentry;
  });

  return sentryInitPromise;
};

const attachLazyReplay = () => {
  if (process.env.NODE_ENV !== "production" || typeof window === "undefined") {
    return;
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const win = window as any;
  if (win.__sentryReplayAdded) {
    return;
  }

  const loadReplay = () => {
    initCoreSentry().then((Sentry) => {
      if (win.__sentryReplayAdded) return;
      win.__sentryReplayAdded = true;
      if (typeof Sentry.addIntegration === "function") {
        Sentry.addIntegration(
          Sentry.replayIntegration({
            maskAllText: false,
            blockAllMedia: false,
          })
        );
      }
    });
  };

  if ("requestIdleCallback" in window) {
    window.requestIdleCallback(loadReplay, { timeout: 5000 });
  } else {
    setTimeout(loadReplay, 2500);
  }
};

if (isEnabled && typeof window !== "undefined") {
  let interactionTriggered = false;
  let fallbackTimer: ReturnType<typeof setTimeout> | null = null;

  const onEarlyError = (event: ErrorEvent) => {
    if (coreInitialized) return;
    if (event.error) {
      earlyExceptions.push(event.error);
    }
    void initCoreSentry();
    attachLazyReplay();
  };

  const onEarlyRejection = (event: PromiseRejectionEvent) => {
    if (coreInitialized) return;
    if (event.reason) {
      earlyExceptions.push(event.reason);
    }
    void initCoreSentry();
    attachLazyReplay();
  };

  window.addEventListener("error", onEarlyError);
  window.addEventListener("unhandledrejection", onEarlyRejection);

  const interactionEvents = ["pointerdown", "keydown", "touchstart", "wheel"] as const;

  const cleanupEarlyHooks = () => {
    interactionEvents.forEach((evt) => {
      window.removeEventListener(evt, handleFirstInteraction);
    });
    if (fallbackTimer) {
      clearTimeout(fallbackTimer);
      fallbackTimer = null;
    }
  };

  function handleFirstInteraction() {
    if (interactionTriggered) return;
    interactionTriggered = true;
    cleanupEarlyHooks();

    const boot = () => {
      initCoreSentry().then(() => {
        window.removeEventListener("error", onEarlyError);
        window.removeEventListener("unhandledrejection", onEarlyRejection);
      });
      attachLazyReplay();
    };

    if ("requestIdleCallback" in window) {
      window.requestIdleCallback(boot, { timeout: 2000 });
    } else {
      setTimeout(boot, 100);
    }
  }

  interactionEvents.forEach((evt) => {
    window.addEventListener(evt, handleFirstInteraction, {
      once: true,
      passive: true,
    });
  });

  const schedulePostLoadFallback = () => {
    fallbackTimer = setTimeout(() => {
      initCoreSentry().then(() => {
        window.removeEventListener("error", onEarlyError);
        window.removeEventListener("unhandledrejection", onEarlyRejection);
      });
    }, 6000);
  };

  if (document.readyState === "complete") {
    schedulePostLoadFallback();
  } else {
    window.addEventListener("load", schedulePostLoadFallback, { once: true });
  }
}

export const onRouterTransitionStart = (...args: [string, ...unknown[]]) => {
  if (isEnabled && coreInitialized && sentryInitPromise) {
    sentryInitPromise.then((Sentry) => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (Sentry.captureRouterTransitionStart as any)?.(...args);
    });
  }
};
