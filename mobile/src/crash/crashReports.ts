import * as Sentry from '@sentry/react-native';
import { cleanEvent } from './privacy';

/** Crashes only: no screen recordings, performance tracking, usage counts or history of what was tapped. */
export function startCrashReports() {
  const dsn = process.env.EXPO_PUBLIC_SENTRY_DSN;
  if (__DEV__ || !dsn) return;
  Sentry.init({
    dsn,
    sendDefaultPii: false, // also tells Sentry not to work out the phone's internet (IP) address
    beforeSend: cleanEvent,
    // The history before a crash could contain searches and links. The phone's own part is switched off as well.
    maxBreadcrumbs: 0,
    beforeBreadcrumb: () => null,
    enableActivityLifecycleBreadcrumbs: false,
    enableAppLifecycleBreadcrumbs: false,
    enableSystemEventBreadcrumbs: false,
    enableAppComponentBreadcrumbs: false,
    enableNetworkEventBreadcrumbs: false,
    enableAutoSessionTracking: false,
    enableAutoPerformanceTracing: false,
    enableAppStartTracking: false,
    enableNativeFramesTracking: false,
    enableStallTracking: false,
    enableCaptureFailedRequests: false,
    enableMetrics: false,
    enableLogs: false,
    sendClientReports: false,
    attachScreenshot: false,
    attachViewHierarchy: false,
  });
}
