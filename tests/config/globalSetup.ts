import { execFileSync } from 'child_process';
import * as dotenv from 'dotenv';

// Jest runs this file without its module mapping: do not import project files here.

/** Creates the test database if it does not exist and applies pending migrations. */
const globalSetup = () => {
    execFileSync('yarn', ['-s', 'prisma', 'migrate', 'deploy'], {
        env: { ...process.env, DATABASE_URL: getTestDatabaseUrl() },
        stdio: ['ignore', 'ignore', 'inherit']
    });
};

/**
 * The tests delete all records of their database: use only the dedicated test database
 * and never fall back to `DATABASE_URL`, which points to the development database.
 */
export const getTestDatabaseUrl = () => {
    dotenv.config({ quiet: true });
    const url = process.env.TEST_DATABASE_URL;
    if (!url) {
        throw new Error('TEST_DATABASE_URL is not set: refusing to run the tests (see README, "Test DB")');
    }
    return url;
};

export default globalSetup;
