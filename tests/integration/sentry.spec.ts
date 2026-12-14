import express from 'express';
import request from 'supertest';
import * as Sentry from '@sentry/node';
import { jest } from '@jest/globals';
import { createSentryOptions } from '../../src/utils/sentryOptions.js';
import { configure } from '../../src/app.js';
import { HTTP404Error } from '../../src/utils/errors/Errors.js';

const beforeSend = jest.fn((event: Sentry.ErrorEvent) => null);

beforeAll(() => {
    Sentry.init({
        ...createSentryOptions('https://public@sentry.invalid/1', 0),
        defaultIntegrations: false,
        skipOpenTelemetrySetup: true,
        registerEsmLoaderHooks: false,
        beforeSend
    });
});

beforeEach(() => {
    beforeSend.mockClear();
    // without the http instrumentation, all requests share one scope, which keeps the first request
    Sentry.getIsolationScope().setSDKProcessingMetadata({ normalizedRequest: undefined });
});

afterAll(async () => {
    await Sentry.close();
});

const createFailingApp = (error: Error) => {
    const app = express();
    app.get('/fail', () => {
        throw error;
    });
    configure(app);
    return app;
};

describe('error reporting to sentry', () => {
    it('reports unexpected errors and still sends the error response', async () => {
        const result = await request(createFailingApp(new Error('unexpected'))).get('/fail');

        expect(result.statusCode).toEqual(500);
        expect(result.body).toEqual({ errors: [{ name: 'Error', message: 'unexpected' }] });
        await Sentry.flush();
        expect(beforeSend).toHaveBeenCalledTimes(1);
        expect(beforeSend.mock.calls[0][0].exception?.values?.[0].value).toEqual('unexpected');
    });

    it('does not send cookies', async () => {
        await request(createFailingApp(new Error('unexpected')))
            .get('/fail')
            .set('cookie', 'better-auth.session_token=secret-session');

        await Sentry.flush();
        const [event] = beforeSend.mock.calls[0];
        expect(event.request?.url).toContain('/fail');
        expect(JSON.stringify(event.request)).not.toContain('secret-session');
    });

    it('does not report expected http errors', async () => {
        const result = await request(createFailingApp(new HTTP404Error('Event not found'))).get('/fail');

        expect(result.statusCode).toEqual(404);
        await Sentry.flush();
        expect(beforeSend).toHaveBeenCalledTimes(0);
    });
});
