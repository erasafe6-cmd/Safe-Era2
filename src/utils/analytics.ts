export function trackAnalyticsEvent(eventName: string, eventParams?: Record<string, unknown>) {
  try {
    if (typeof window !== 'undefined' && typeof (window as any).gtag === 'function') {
      (window as any).gtag('event', eventName, eventParams || {});
    } else {
      console.log(`[Safe Era Analytics] Event: ${eventName}`, eventParams || {});
    }
  } catch (err) {
    console.warn('Analytics tracking notice:', err);
  }
}
