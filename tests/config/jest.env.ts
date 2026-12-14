import { jest } from '@jest/globals';
import { fetchUntis as mockFetchUntis } from '../../src/services/__mocks__/fetchUntis.js';
import { getTestDatabaseUrl } from './globalSetup.js';

// must be set before a test imports the prisma client
process.env.DATABASE_URL = getTestDatabaseUrl();

await jest.unstable_mockModule('../../src/services/fetchUntis.js', () => ({
    fetchUntis: mockFetchUntis
}));

await jest.unstable_mockModule('../../src/middlewares/notify.nop.js', () => ({
    notify: jest.fn()
}));

await jest.unstable_mockModule('../../src/socketIoServer.js', () => ({
    notifyChangedRecord: jest.fn(),
    notify: jest.fn(),
    getIo: jest.fn(),
    initialize: jest.fn()
}));
