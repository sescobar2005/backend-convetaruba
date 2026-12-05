import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { createPetsServiceTestContext } from './pets.service.test-utils.js';

describe('PetsService.findByIdForStaff', () => {
    const { service, prismaMock } = createPetsServiceTestContext();

    const idPet = '660e8400-e29b-41d4-a716-446655440000';
    const userId = '770e8400-e29b-41d4-a716-446655440000';

    const pet = {
        idPet,
        ownerId: '550e8400-e29b-41d4-a716-446655440000',
        name: 'Luna',
        isActive: true,
    };

    beforeEach(() => {
        vi.clearAllMocks();

        prismaMock.client.pet.findUnique.mockResolvedValue(pet);
        prismaMock.client.appointment = {
            findFirst: vi.fn(),
        };
        prismaMock.client.appointment.findFirst.mockResolvedValue({
            idAppointment: 'appointment-uuid',
            petId: idPet,
            branchId: 'branch-uuid',
        });
    });

    it('should return a pet when staff has an active branch assignment with an appointment for that pet', async () => {
        const result = await service.findByIdForStaff(idPet, userId);

        expect(prismaMock.client.pet.findUnique).toHaveBeenCalledWith({
            where: { idPet },
        });

        expect(prismaMock.client.appointment.findFirst).toHaveBeenCalledWith({
            where: {
                petId: idPet,
                branch: {
                    staffBranches: {
                        some: {
                            staff: {
                                userId,
                                isActive: true,
                            },
                            isActive: true,
                            startDate: {
                                lte: expect.any(Date),
                            },
                            OR: [
                                { endDate: null },
                                { endDate: { gte: expect.any(Date) } },
                            ],
                        },
                    },
                },
            },
        });

        expect(result).toEqual(pet);
    });

    it('should return an inactive pet when staff has authorization', async () => {
        prismaMock.client.pet.findUnique.mockResolvedValue({
            ...pet,
            isActive: false,
        });

        const result = await service.findByIdForStaff(idPet, userId);

        expect(result).toEqual({ ...pet, isActive: false });
    });

    it('should throw NotFoundException when the pet does not exist', async () => {
        prismaMock.client.pet.findUnique.mockResolvedValue(null);

        await expect(
            service.findByIdForStaff(idPet, userId),
        ).rejects.toThrow(NotFoundException);
    });

    it('should throw ForbiddenException when staff has no appointment in an assigned branch', async () => {
        prismaMock.client.appointment.findFirst.mockResolvedValue(null);

        await expect(
            service.findByIdForStaff(idPet, userId),
        ).rejects.toThrow(ForbiddenException);
    });

    it('should throw ForbiddenException when there are no appointments for the pet', async () => {
        prismaMock.client.appointment.findFirst.mockResolvedValue(null);

        await expect(
            service.findByIdForStaff(idPet, userId),
        ).rejects.toThrow(ForbiddenException);
    });
});
