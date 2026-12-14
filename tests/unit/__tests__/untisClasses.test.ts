import _ from 'lodash';
import { Prisma } from 'prisma/generated/client.js';
import UntisClasses from '../../../src/models/untisClass.js';
import prisma from 'src/prisma.js';
import { generateUntisClass } from '../../factories/untisClass.js';

export const createUntisClass = async (props: Partial<Prisma.UntisClassUncheckedCreateInput>) => {
    return await prisma.untisClass.create({
        data: generateUntisClass(props)
    });
};

describe('UntisClass', () => {
    describe('all', () => {
        test('returns all untisClasses', async () => {
            // const teacherA = await createUntisTeacher({ name: 'fba' });
            // const teacherB = await createUntisTeacher({ name: 'fbb' });
            // const teacherC = await createUntisTeacher({ name: 'fbc' });
            const c24i = await createUntisClass({
                name: '24i'
                // teachers: {
                // connect: [
                //     { id: teacherA.id },
                //     { id: teacherC.id },
                // ]
                // }
            });
            const c25h = await createUntisClass({
                name: '25h'
                // teachers: {
                // connect: [
                //     { id: teacherA.id },
                //     { id: teacherB.id },
                // ]
                // }
            });
            const untisClasses = await UntisClasses.all();
            expect(_.orderBy(untisClasses, ['name'])).toEqual([
                {
                    ...c24i,
                    lessonIds: [],
                    teacherIds: []
                },
                {
                    ...c25h,
                    lessonIds: [],
                    teacherIds: []
                }
            ]);
        });
    });
});
