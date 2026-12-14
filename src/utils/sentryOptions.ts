import * as Sentry from '@sentry/node';

/** their urls contain secrets: the private `icsLocator` and the tokens of the login */
const PRIVATE_PATHS = ['/ical/', '/api/auth/'];

const isPrivateTransaction = (event: Sentry.Event) => {
    // not every transaction has a request: look up the url in the attributes of the span too
    const urls = [event.transaction, event.request?.url, ...Object.values(event.contexts?.trace?.data ?? {})];
    return urls.some((url) => PRIVATE_PATHS.some((path) => `${url}`.includes(path)));
};

/** Keeps credentials and personal data (cookies, request bodies, private urls) out of sentry. */
export const createSentryOptions = (dsn: string, tracesSampleRate: number) => {
    return {
        dsn,
        tracesSampleRate,
        integrations: [
            Sentry.requestDataIntegration({ include: { cookies: false, data: false } }),
            Sentry.prismaIntegration()
        ],
        beforeSendTransaction: (event) => (isPrivateTransaction(event) ? null : event)
    } satisfies Sentry.NodeOptions;
};
