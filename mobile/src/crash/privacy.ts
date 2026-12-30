import type { ErrorEvent } from '@sentry/react-native';

/** Removes web and phone links (an order message is inside the WhatsApp link), email addresses and long numbers. */
export const removePersonal = (text: string): string =>
  text
    .replace(/\b(?:https?|whatsapp|tel|mailto|intent|market):\S+/gi, '[link]')
    .replace(/[\w.+-]+@[\w-]+\.[\w.-]+/g, '[email]')
    .replace(/\+?\d[\d\s-]{6,}\d/g, '[number]');

/** Keeps what is needed to fix a crash: the error, where it happened, the app version and the phone model. */
export function cleanEvent(event: ErrorEvent): ErrorEvent {
  const { user, request, breadcrumbs, extra, server_name, logentry, transaction, ...kept } = event;
  const { device, os, app, ota_updates } = event.contexts ?? {};
  const { name, ...deviceKept } = device ?? {}; // people often name their phone after themselves
  return {
    ...kept,
    ...(event.message !== undefined && { message: removePersonal(event.message) }),
    contexts: { device: deviceKept, os, app, ota_updates },
    exception: {
      values: event.exception?.values?.map((error) => ({
        ...error, value: error.value === undefined ? undefined : removePersonal(error.value),
      })),
    },
  };
}
