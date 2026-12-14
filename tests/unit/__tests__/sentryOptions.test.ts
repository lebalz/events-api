import type { Event } from '@sentry/node';
import { createSentryOptions } from 'src/utils/sentryOptions.js';

type TransactionEvent = Parameters<ReturnType<typeof createSentryOptions>['beforeSendTransaction']>[0];

const transaction = (props: Partial<Event>) => ({ ...props, type: 'transaction' }) as TransactionEvent;

describe('sentry options: beforeSendTransaction', () => {
    const { beforeSendTransaction } = createSentryOptions('https://public@sentry.invalid/1', 1);

    test('keeps the transactions of the api', () => {
        const event = transaction({
            transaction: 'GET /api/v1/events/:id',
            request: { url: 'https://api.example.com/api/v1/events/1' }
        });
        expect(beforeSendTransaction(event)).toBe(event);
    });

    test.each([
        'https://api.example.com/ical/de/locator.ics',
        'https://api.example.com/api/auth/callback?code=1'
    ])('drops the transaction of %s', (url) => {
        expect(beforeSendTransaction(transaction({ request: { url } }))).toBeNull();
        const trace = { trace_id: '1', span_id: '1', data: { 'http.url': url } };
        expect(beforeSendTransaction(transaction({ contexts: { trace } }))).toBeNull();
    });
});
