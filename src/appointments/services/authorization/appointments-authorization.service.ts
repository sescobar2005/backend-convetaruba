import {
    ForbiddenException,
    Injectable,
    UnauthorizedException,
} from '@nestjs/common';

import type { AuthenticatedRequest } from '../../../common/types/authenticated-request.js';

import { StaffBranchService } from '../../../staff/branches/staff-branch.service.js';
import { AppointmentsService } from '../appointments.service.js';

@Injectable()
export class AppointmentsAuthorizationService {
    constructor(
        private readonly staffBranchService: StaffBranchService,
        private readonly appointmentsService: AppointmentsService,
    ) {}

    getAuthenticatedUserId(request: AuthenticatedRequest): string {
        const userId = request.user?.sub;
        if (!userId) {
            throw new UnauthorizedException('User identity is missing');
        }
        return userId;
    }

    isStaff(request: AuthenticatedRequest): boolean {
        const role = request.user?.role;
        return role === 'STAFF' || role === 'ADMIN';
    }

    authorizeStaffAccess(request: AuthenticatedRequest): void {
        if (!this.isStaff(request)) {
            throw new ForbiddenException(
                'Only staff and administrators can perform this operation',
            );
        }
    }

    async hasBranchAccess(
        request: AuthenticatedRequest,
        branchId: string,
    ): Promise<boolean> {
        if (request.user?.role === 'ADMIN') {
            return true;
        }
        return this.staffBranchService.hasActiveBranchAssignment(
            this.getAuthenticatedUserId(request),
            branchId,
        );
    }

    async authorizeBranchAccess(
        request: AuthenticatedRequest,
        branchId: string,
    ): Promise<void> {
        this.authorizeStaffAccess(request);
        if (request.user?.role === 'ADMIN') {
            return;
        }
        const hasAccess = await this.hasBranchAccess(request, branchId);
        if (!hasAccess) {
            throw new ForbiddenException(
                'You do not have an active assignment to this branch',
            );
        }
    }

    async getAuthorizedAppointment(
        request: AuthenticatedRequest,
        appointmentId: string,
    ) {
        const userId = this.getAuthenticatedUserId(request);
        const staff = this.isStaff(request);

        const appointment =
            await this.appointmentsService.getAppointmentById(
                appointmentId,
                userId,
                staff,
            );

        if (request.user?.role === 'STAFF') {
            await this.authorizeBranchAccess(request, appointment.branchId);
        }

        return appointment;
    }

    async getStaffAppointment(
        request: AuthenticatedRequest,
        appointmentId: string,
    ) {
        this.authorizeStaffAccess(request);
        return this.getAuthorizedAppointment(request, appointmentId);
    }
}
