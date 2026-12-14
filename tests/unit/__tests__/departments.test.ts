import _ from 'lodash';
import { Prisma } from 'prisma/generated/client.js';
import Departments from '../../../src/models/department.js';
import prisma from 'src/prisma.js';
import { createUser } from './users.test.js';
import { HTTP400Error, HTTP403Error } from '../../../src/utils/errors/Errors.js';
import { generateDepartment } from '../../factories/department.js';
import { Role } from 'src/models/user.js';

export const createDepartment = async (props: Partial<Prisma.DepartmentUncheckedCreateInput>) => {
    return await prisma.department.create({
        data: generateDepartment(props)
    });
};

describe('Departments', () => {
    test('find department', async () => {
        const department = await prisma.department.create({ data: { name: 'test' } });
        await expect(Departments.findModel(department.id)).resolves.toEqual(department);
    });
    test('find all', async () => {
        await expect(Departments.all()).resolves.toHaveLength(0);
        const department1 = await prisma.department.create({ data: { name: 'd1' } });
        const department2 = await prisma.department.create({ data: { name: 'd2' } });
        const departments = await Departments.all();
        expect(_.orderBy(departments, ['id'])).toEqual(_.orderBy([department1, department2], ['id']));
    });
    describe('update department', () => {
        test('user can not update department', async () => {
            const user = await createUser({});
            const department = await createDepartment({});
            await expect(Departments.updateModel(user, department.id, { name: 'new name' })).rejects.toEqual(
                new HTTP403Error('Not authorized')
            );
        });
        test('admin can update department', async () => {
            const admin = await createUser({ role: Role.ADMIN });
            const department = await createDepartment({});
            await expect(
                Departments.updateModel(admin, department.id, { name: 'new name', classLetters: ['B', 'A'] })
            ).resolves.toEqual({
                ...department,
                name: 'new name',
                classLetters: ['B', 'A'],
                updatedAt: expect.any(Date)
            });
        });

        test('admin can update belonging departments', async () => {
            const admin = await createUser({ role: Role.ADMIN });
            const department = await createDepartment({});
            const parent1 = await createDepartment({});
            const parent2 = await createDepartment({});
            await expect(
                Departments.updateModel(admin, department.id, {
                    department1_Id: parent1.id,
                    department2_Id: parent2.id
                })
            ).resolves.toEqual({
                ...department,
                department1_Id: parent1.id,
                department2_Id: parent2.id,
                updatedAt: expect.any(Date)
            });
        });

        test('department can not belong two times to the same department', async () => {
            const admin = await createUser({ role: Role.ADMIN });
            const department = await createDepartment({});
            const parent1 = await createDepartment({});
            await expect(
                Departments.updateModel(admin, department.id, {
                    department1_Id: parent1.id,
                    department2_Id: parent1.id
                })
            ).rejects.toEqual(new HTTP400Error('Cannot belong to the same department twice'));
        });

        test('detects invalid letter combinations', async () => {
            const admin = await createUser({ role: Role.ADMIN });
            const depAB = await createDepartment({ name: 'depAB-', letter: 'm', classLetters: ['A', 'B'] });
            const depCD = await createDepartment({ name: 'depCD-', letter: 'm', classLetters: ['C', 'D'] });
            await expect(
                Departments.updateModel(admin, depCD.id, { classLetters: ['B', 'C', 'D'] })
            ).rejects.toEqual(new HTTP400Error('Unique Letters Constraint Error: invalid combinations: mB'));
        });
    });
    describe('create department', () => {
        test('user can not create department', async () => {
            const user = await createUser({});
            await expect(Departments.createModel(user, { name: 'new name' })).rejects.toEqual(
                new HTTP403Error('Not authorized')
            );
        });
        test('admin can create department', async () => {
            const admin = await createUser({ role: Role.ADMIN });
            await expect(Departments.createModel(admin, { name: 'new name' })).resolves.toEqual({
                id: expect.any(String),
                color: '#306cce',
                description: '',
                schoolYears: 4,
                semesterTransitionDay: 14,
                semesterTransitionMonth: 7,
                name: 'new name',
                classLetters: [],
                letter: '',
                displayLetter: null,
                department1_Id: null,
                department2_Id: null,
                updatedAt: expect.any(Date),
                createdAt: expect.any(Date)
            });
        });
    });

    describe('destroy department', () => {
        test('user can not destroy', async () => {
            const user = await createUser({});
            const department = await createDepartment({});
            await expect(Departments.destroy(user, department.id)).rejects.toEqual(
                new HTTP403Error('Not authorized')
            );
        });
        test('admin can destroy unassigned department', async () => {
            const admin = await createUser({ role: Role.ADMIN });
            const department = await createDepartment({});
            await expect(Departments.destroy(admin, department.id)).resolves.toEqual({
                ...department
            });
        });
        test('admin can not destroy assigned department', async () => {
            const admin = await createUser({ role: Role.ADMIN });
            const department = await createDepartment({
                classes: { create: { name: '25h', sf: 'E', year: 2025 } }
            });
            await expect(Departments.destroy(admin, department.id)).rejects.toEqual(
                new HTTP400Error('Cannot delete department with classes or events')
            );
        });
    });
});
