export const META_PIXEL_ID = "30517697297833055";

declare global {
  interface Window {
    fbq?: (...args: unknown[]) => void;
    _fbq?: unknown;
  }
}

export function trackMetaEvent(
  eventName: string,
  params?: Record<string, unknown>,
  options?: { eventID?: string },
  attempt = 0
) {
  if (typeof window === "undefined") {
    return;
  }

  if (typeof window.fbq !== "function") {
    if (attempt < 15) {
      window.setTimeout(() => {
        trackMetaEvent(eventName, params, options, attempt + 1);
      }, 200);
    }
    return;
  }

  if (options?.eventID) {
    window.fbq("track", eventName, params || {}, { eventID: options.eventID });
  } else if (params) {
    window.fbq("track", eventName, params);
  } else {
    window.fbq("track", eventName);
  }
}
