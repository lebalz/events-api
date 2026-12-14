import { execFileSync } from 'child_process';
import type { Department } from 'prisma/generated/client.js';
import { Role } from 'src/models/user.js';
import { getNameFromEmail } from 'src/helpers/email.js';
import { chunks } from 'src/services/helpers/splitInChunks.js';
import prisma from 'src/prisma.js';
import { Departments, fromDisplayClassName, toDepartmentName } from 'src/services/helpers/departmentNames.js';
import { KlassName } from 'src/services/helpers/klassNames.js';
import { rmUndefined } from 'src/utils/filterHelpers.js';
import { stringify } from 'src/utils/logger.js';
import { HTTP401Error, HTTP500Error } from 'src/utils/errors/Errors.js';
import { getDate, getDateLong, getDateTime, getDay, getTime } from 'src/services/helpers/time.js';
import { translate } from 'src/services/helpers/i18n.js';

describe('Split In Chunks', () => {
    test('fn chunks', async () => {
        const items = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20];
        const squares = [];
        const fn = (item: number) => {
            return Promise.resolve(item * item);
        };

        const result = await chunks(items, fn, 5);
        expect(result).toEqual([
            1, 4, 9, 16, 25, 36, 49, 64, 81, 100, 121, 144, 169, 196, 225, 256, 289, 324, 361, 400
        ]);
    });
});

describe('getNameFromEmail', () => {
    test('can extract user name from email', () => {
        const email = 'foo.bar@bazz.com';
        expect(getNameFromEmail(email)).toEqual({ firstName: 'Foo', lastName: 'Bar' });
    });
    test('ignores additional dot separated parts', () => {
        const email = 'foo.de.bar@bazz.com';
        expect(getNameFromEmail(email)).toEqual({ firstName: 'Foo', lastName: 'De' });
    });
    test('does not fail on single value name', () => {
        const email = 'foo@bazz.com';
        expect(getNameFromEmail(email)).toEqual({ firstName: 'Foo', lastName: '' });
    });
    test('does not fail on empty input', () => {
        const email = '';
        expect(getNameFromEmail(email)).toEqual({ firstName: '', lastName: '' });
    });
    test('does not fail on undefined input', () => {
        const email = undefined;
        expect(getNameFromEmail(email)).toEqual({ firstName: '', lastName: '' });
    });
    test('does not fail on wrong format', () => {
        const email = 'foobar';
        expect(getNameFromEmail(email)).toEqual({ firstName: 'Foobar', lastName: '' });
    });
});

describe('Department Names', () => {
    test('Nothing when too short', () => {
        expect(toDepartmentName(undefined as unknown as KlassName)).toEqual('');
        expect(toDepartmentName('' as KlassName)).toEqual('');
        expect(toDepartmentName('2' as KlassName)).toEqual('');
        expect(toDepartmentName('27' as KlassName)).toEqual('');
        expect(toDepartmentName('Eifach Öppis' as KlassName)).toEqual(undefined);
    });
    // abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ
    test('Wirtschaftsmittelschule [wms]', () => {
        'abc'.split('').forEach((letter) => {
            expect(toDepartmentName(`27W${letter}` as KlassName)).toEqual(Departments.WMS);
        });
        'defghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('').forEach((letter) => {
            expect(toDepartmentName(`27W${letter}` as KlassName)).not.toEqual(Departments.WMS);
        });
    });
    test('Fachmittelschule [fms]', () => {
        'abcdefghijklmno'.split('').forEach((letter) => {
            expect(toDepartmentName(`27F${letter}` as KlassName)).toEqual(Departments.FMS);
        });
        'pqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('').forEach((letter) => {
            expect(toDepartmentName(`27F${letter}` as KlassName)).not.toEqual(Departments.FMS);
        });
    });
    test('Fachmittelschule Bilingue [fms]', () => {
        'wxy'.split('').forEach((letter) => {
            expect(toDepartmentName(`27F${letter}` as KlassName)).toEqual(Departments.FMSBilingual);
        });
        'abcdefghijklmnopqrstuvzABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('').forEach((letter) => {
            expect(toDepartmentName(`27F${letter}` as KlassName)).not.toEqual(Departments.FMSBilingual);
        });
    });
    test('FM Päd', () => {
        'pqrs'.split('').forEach((letter) => {
            expect(toDepartmentName(`27F${letter}` as KlassName)).toEqual(Departments.FMPaed);
        });
        'abcdefghijklmnotuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('').forEach((letter) => {
            expect(toDepartmentName(`27F${letter}` as KlassName)).not.toEqual(Departments.FMPaed);
        });
    });
    test('Gymnasium de', () => {
        'abcdefghijklmnopqrs'.split('').forEach((letter) => {
            expect(toDepartmentName(`27G${letter}` as KlassName)).toEqual(Departments.GYMD);
        });
        'tuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('').forEach((letter) => {
            expect(toDepartmentName(`27G${letter}` as KlassName)).not.toEqual(Departments.GYMD);
        });
    });
    test('Gymnasium de Bilingue', () => {
        'wxy'.split('').forEach((letter) => {
            expect(toDepartmentName(`27G${letter}` as KlassName)).toEqual(Departments.GYMDBilingual);
        });
        'abcdefghijklmnopqrstuvzABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('').forEach((letter) => {
            expect(toDepartmentName(`27G${letter}` as KlassName)).not.toEqual(Departments.GYMDBilingual);
        });
    });
    test('Filière gymnasiale Maturité (gym fr)', () => {
        'ABCDEFGHIJKLMNOPQRS'.split('').forEach((letter) => {
            expect(toDepartmentName(`27m${letter}` as KlassName)).toEqual(Departments.GYMF);
        });
        'abcdefghijklmnopqrstuvwxyzTUVWXYZ'.split('').forEach((letter) => {
            expect(toDepartmentName(`27m${letter}` as KlassName)).not.toEqual(Departments.GYMF);
        });
    });
    test('Filière gymnasiale Maturité Bilingue (gym fr)', () => {
        'TUV'.split('').forEach((letter) => {
            expect(toDepartmentName(`27m${letter}` as KlassName)).toEqual(Departments.GYMFBilingual);
        });
        'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSWXYZ'.split('').forEach((letter) => {
            expect(toDepartmentName(`27m${letter}` as KlassName)).not.toEqual(Departments.GYMFBilingual);
        });
    });
    test('Ecole de Culture Générale [ecg]', () => {
        'ABCDEFGHIJKLMNO'.split('').forEach((letter) => {
            expect(toDepartmentName(`27s${letter}` as KlassName)).toEqual(Departments.ECG);
        });
        'abcdefghijklmnopqrstuvwxyzPQRSTUVWXYZ'.split('').forEach((letter) => {
            expect(toDepartmentName(`27s${letter}` as KlassName)).not.toEqual(Departments.ECG);
        });
    });
    test('Filière Passerelle [passerelle]', () => {
        'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('').forEach((letter) => {
            expect(toDepartmentName(`27p${letter}` as KlassName)).toEqual(Departments.PASSERELLE);
        });
        'abcdefghijklmnopqrstuvwxyz'.split('').forEach((letter) => {
            expect(toDepartmentName(`27p${letter}` as KlassName)).not.toEqual(Departments.PASSERELLE);
        });
    });
    test('Ecole Supérieure de Commerce [esc]', () => {
        'ABCD'.split('').forEach((letter) => {
            expect(toDepartmentName(`27c${letter}` as KlassName)).toEqual(Departments.ESC);
        });
        'abcdefghijklmnopqrstuvwxyzEFGHIJKLMNOPQRSTUVWXYZ'.split('').forEach((letter) => {
            expect(toDepartmentName(`27c${letter}` as KlassName)).not.toEqual(Departments.ESC);
        });
    });
});

describe('Department Letters: Display Letters', () => {
    test('fromDisplayClassName', () => {
        const departments: Department[] = [
            {
                name: Departments.FMPaed,
                classLetters: ['p', 'q', 'r', 's'],
                displayLetter: 'F',
                schoolYears: 1,
                semesterTransitionDay: 14,
                semesterTransitionMonth: 6,
                letter: 'E',
                color: '#FF0000',
                createdAt: new Date(),
                updatedAt: new Date(),
                id: '1',
                department1_Id: null,
                department2_Id: null,
                description: 'Fachmittelschule Pädagogik'
            },
            {
                name: Departments.MSOP,
                classLetters: ['P', 'Q', 'R', 'S'],
                displayLetter: 's',
                schoolYears: 1,
                semesterTransitionDay: 14,
                semesterTransitionMonth: 6,
                letter: 'e',
                color: '#FF0000',
                createdAt: new Date(),
                updatedAt: new Date(),
                id: '2',
                department1_Id: null,
                department2_Id: null,
                description: 'MSOP'
            }
        ];
        'pqrs'.split('').forEach((letter) => {
            expect(fromDisplayClassName(`28F${letter}` as KlassName, departments)).toEqual(`28E${letter}`);
        });
        'PQRS'.split('').forEach((letter) => {
            expect(fromDisplayClassName(`28s${letter}` as KlassName, departments)).toEqual(`28e${letter}`);
        });
        'abcdefghijklmnotuvwxyz'.split('').forEach((letter) => {
            expect(fromDisplayClassName(`27F${letter}` as KlassName, departments)).toEqual(`27F${letter}`);
        });
        'ABCDEFGHIJKLMNOTUVWXYZ'.split('').forEach((letter) => {
            expect(fromDisplayClassName(`27s${letter}` as KlassName, departments)).toEqual(`27s${letter}`);
        });
    });
});

describe('Helper Function', () => {
    test('rm undefined', () => {
        const arr = [1, 2, undefined, 3, 4, undefined, 5, 6, undefined];
        expect(rmUndefined(arr)).toEqual([1, 2, 3, 4, 5, 6]);
    });

    test('stringify logger json objects', () => {
        const objA = { name: 'Object A', reference: {} };
        const objB = { name: 'Object B', reference: objA };
        objA.reference = objB;
        // circular reference should throw error
        expect(() => JSON.stringify(objA)).toThrow('Converting circular structure to JSON');
        // the logger uses a cache to avoid circular references
        expect(stringify(objA)).toMatchInlineSnapshot(`
"{
  "name": "Object A",
  "reference": {
    "name": "Object B"
  }
}"
`);
    });

    test('Errors', () => {
        expect(() => {
            throw new HTTP401Error();
        }).toThrow(HTTP401Error);
        expect(() => {
            throw new HTTP500Error();
        }).toThrow(HTTP500Error);
    });
});

describe('Time Helpers', () => {
    test('getDate', () => {
        const date = new Date('2021-10-27T15:00:00Z');
        expect(getDate(date)).toEqual('27.10.21');
    });
    test('getDateLong', () => {
        const date = new Date('2021-10-27T15:00:00Z');
        expect(getDateLong(date)).toEqual('27.10.2021');
    });
    test('getTime', () => {
        const date = new Date('2021-10-27T15:00:00Z');
        expect(getTime(date)).toEqual('15:00');
    });
    test('getDateTime', () => {
        const date = new Date('2021-10-27T15:00:00Z');
        expect(getDateTime(date)).toEqual('27.10.21 15:00');
    });
    test('getDay', () => {
        expect(getDay(new Date('2024-04-01T00:00:00Z'), 'de')).toEqual('Mo');
        expect(getDay(new Date('2024-04-02T00:00:00Z'), 'de')).toEqual('Di');
        expect(getDay(new Date('2024-04-03T00:00:00Z'), 'de')).toEqual('Mi');
        expect(getDay(new Date('2024-04-04T00:00:00Z'), 'de')).toEqual('Do');
        expect(getDay(new Date('2024-04-05T00:00:00Z'), 'de')).toEqual('Fr');
        expect(getDay(new Date('2024-04-06T00:00:00Z'), 'de')).toEqual('Sa');
        expect(getDay(new Date('2024-04-07T00:00:00Z'), 'de')).toEqual('So');
    });
    test('getDay does not depend on the timezone of the process', () => {
        // the timezone of the jest process is fixed (TZ=UTC), so evaluate it in a separate process
        const script = `
            import { getDay } from './src/services/helpers/time.ts';
            const date = new Date('2026-12-14T23:30:00Z');
            console.log(date.getHours(), getDay(date, 'de'));
        `;
        const output = execFileSync(
            process.execPath,
            ['--import', 'tsx', '--input-type=module', '--eval', script],
            { env: { ...process.env, TZ: 'Europe/Zurich' }, encoding: 'utf-8' }
        );
        expect(output.trim()).toEqual('0 Mo');
    });
});

describe('i18n', () => {
    test('translates known keys', () => {
        expect(translate('NO', 'de')).toEqual('Nein');
        expect(translate('NO', 'fr')).toEqual('Non');
    });
    test('returns key when translation was missing', () => {
        expect(translate('FooBar' as any, 'de')).toEqual('FooBar');
        expect(translate('FooBar' as any, 'fr')).toEqual('FooBar');
    });
});
