import {
    ForbiddenException,
    NotFoundException,
    UnauthorizedException,
} from '@nestjs/common';

import { AppointmentsAuthorizationService } from '../appointments-authorization.service.js';

import type { AuthenticatedRequest } from '../../../../common/types/authenticated-request.js';

describe('AppointmentsAuthorizationService', () => {
    let service: AppointmentsAuthorizationService;

    const staffBranchServiceMock = {
        hasActiveBranchAssignment: vi.fn(),
    };

    const appointmentsServiceMock = {
        getAppointmentById: vi.fn(),
    };

    const customerRequest = {
        user: {
            sub: 'customer-uuid-123',
            role: 'CUSTOMER' as const,
            tokenVersion: 0,
        },
    } as unknown as AuthenticatedRequest;

    const staffRequest = {
        user: {
            sub: 'staff-uuid-456',
            role: 'STAFF' as const,
            tokenVersion: 0,
        },
    } as unknown as AuthenticatedRequest;

    const adminRequest = {
        user: {
            sub: 'admin-uuid-789',
            role: 'ADMIN' as const,
            tokenVersion: 0,
        },
    } as unknown as AuthenticatedRequest;

    const noUserRequest = {} as unknown as AuthenticatedRequest;

    beforeEach(() => {
        vi.clearAllMocks();

        staffBranchServiceMock.hasActiveBranchAssignment.mockResolvedValue(
            true,
        );

        service = new AppointmentsAuthorizationService(
            staffBranchServiceMock as never,
            appointmentsServiceMock as never,
        );
    });

    describe('getAuthenticatedUserId', () => {
        it('should return the user sub when authenticated', () => {
            expect(service.getAuthenticatedUserId(customerRequest)).toBe(
                'customer-uuid-123',
            );
        });

        it('should throw UnauthorizedException when identity is missing', () => {
            expect(() =>
                service.getAuthenticatedUserId(noUserRequest),
            ).toThrow(UnauthorizedException);
        });
    });

    describe('isStaff', () => {
        it('should return true for STAFF', () => {
            expect(service.isStaff(staffRequest)).toBe(true);
        });

        it('should return true for ADMIN', () => {
            expect(service.isStaff(adminRequest)).toBe(true);
        });

        it('should return false for CUSTOMER', () => {
            expect(service.isStaff(customerRequest)).toBe(false);
        });
    });

    describe('authorizeStaffAccess', () => {
        it('should allow STAFF', () => {
            expect(() => service.authorizeStaffAccess(staffRequest)).not.toThrow();
        });

        it('should allow ADMIN', () => {
            expect(() => service.authorizeStaffAccess(adminRequest)).not.toThrow();
        });

        it('should throw ForbiddenException for CUSTOMER', () => {
            expect(() =>
                service.authorizeStaffAccess(customerRequest),
            ).toThrow(ForbiddenException);
        });
    });

    describe('hasBranchAccess', () => {
        it('should return true for ADMIN without checking staff branch', async () => {
            const result = await service.hasBranchAccess(
                adminRequest,
                'branch-uuid-123',
            );
            expect(result).toBe(true);
            expect(
                staffBranchServiceMock.hasActiveBranchAssignment,
            ).not.toHaveBeenCalled();
        });

        it('should delegate to staff branch service for STAFF', async () => {
            staffBranchServiceMock.hasActiveBranchAssignment.mockResolvedValue(
                true,
            );
            const result = await service.hasBranchAccess(
                staffRequest,
                'branch-uuid-123',
            );
            expect(result).toBe(true);
            expect(
                staffBranchServiceMock.hasActiveBranchAssignment,
            ).toHaveBeenCalledWith('staff-uuid-456', 'branch-uuid-123');
        });

        it('should return false when staff has no active assignment', async () => {
            staffBranchServiceMock.hasActiveBranchAssignment.mockResolvedValue(
                false,
            );
            const result = await service.hasBranchAccess(
                staffRequest,
                'branch-uuid-123',
            );
            expect(result).toBe(false);
        });
    });

    describe('authorizeBranchAccess', () => {
        it('should allow ADMIN', async () => {
            await expect(
                service.authorizeBranchAccess(adminRequest, 'branch-uuid-123'),
            ).resolves.toBeUndefined();
        });

        it('should allow STAFF with active assignment', async () => {
            staffBranchServiceMock.hasActiveBranchAssignment.mockResolvedValue(
                true,
            );
            await expect(
                service.authorizeBranchAccess(staffRequest, 'branch-uuid-123'),
            ).resolves.toBeUndefined();
        });

        it('should throw ForbiddenException for CUSTOMER', async () => {
            await expect(
                service.authorizeBranchAccess(customerRequest, 'branch-uuid-123'),
            ).rejects.toThrow(ForbiddenException);
        });

        it('should throw ForbiddenException when staff lacks assignment', async () => {
            staffBranchServiceMock.hasActiveBranchAssignment.mockResolvedValue(
                false,
            );
            await expect(
                service.authorizeBranchAccess(staffRequest, 'branch-uuid-123'),
            ).rejects.toThrow(ForbiddenException);
        });
    });

    describe('getAuthorizedAppointment', () => {
        const appointment = {
            idAppointment: 'appointment-uuid-123',
            branchId: 'branch-uuid-123',
            veterinarian: { userId: 'staff-uuid-456' },
        };

        it('should return the appointment for a customer', async () => {
            appointmentsServiceMock.getAppointmentById.mockResolvedValue(
                appointment,
            );
            const result = await service.getAuthorizedAppointment(
                customerRequest,
                'appointment-uuid-123',
            );
            expect(result).toBe(appointment);
            expect(
                appointmentsServiceMock.getAppointmentById,
            ).toHaveBeenCalledWith(
                'appointment-uuid-123',
                'customer-uuid-123',
                false,
            );
        });

        it('should throw NotFoundException when appointment does not exist', async () => {
            appointmentsServiceMock.getAppointmentById.mockRejectedValue(
                new NotFoundException('Appointment not found'),
            );
            await expect(
                service.getAuthorizedAppointment(
                    customerRequest,
                    'appointment-uuid-999',
                ),
            ).rejects.toThrow(NotFoundException);
        });

        it('should require staff to access staff-only appointments', async () => {
            appointmentsServiceMock.getAppointmentById.mockResolvedValue(
                appointment,
            );
            staffBranchServiceMock.hasActiveBranchAssignment.mockResolvedValue(
                true,
            );
            const result = await service.getStaffAppointment(
                staffRequest,
                'appointment-uuid-123',
            );
            expect(result).toBe(appointment);
        });

        it('should reject customer when trying to use getStaffAppointment', async () => {
            await expect(
                service.getStaffAppointment(
                    customerRequest,
                    'appointment-uuid-123',
                ),
            ).rejects.toThrow(ForbiddenException);
        });
    });
});
