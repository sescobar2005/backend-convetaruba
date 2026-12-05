import {
    Body,
    Controller,
    ForbiddenException,
    Get,
    NotFoundException,
    Param,
    ParseUUIDPipe,
    Patch,
    Post,
    Query,
    Req,
    UseGuards,
} from '@nestjs/common';

import { JwtAuthGuard } from '../auth/guards/jwt-auth/jwt-auth.guard.js';
import type { AuthenticatedRequest } from '../common/types/authenticated-request.js';
import { AppointmentsAuthorizationService } from './services/authorization/appointments-authorization.service.js';

import { CreateAppointmentDto } from './dto/create-appointment.dto.js';
import { GetAppointmentAvailabilityDto } from './dto/get-appointment-availability.dto.js';
import { GetBranchAppointmentsDto } from './dto/get-branch-appointments.dto.js';
import { ConfirmAppointmentDto } from './dto/confirm-appointment.dto.js';
import { RejectAppointmentDto } from './dto/reject-appointment.dto.js';
import { CancelAppointmentDto } from './dto/cancel-appointment.dto.js';
import { CompleteAppointmentDto } from './dto/complete-appointment.dto.js';
import { RescheduleAppointmentDto } from './dto/reschedule-appointment.dto.js';
import { ChangeVeterinarianDto } from './dto/change-veterinarian.dto.js';

import { AppointmentsService } from './services/appointments.service.js';

@Controller('appointments')
@UseGuards(JwtAuthGuard)
export class AppointmentsController {
    constructor(
        private readonly appointmentsService: AppointmentsService,
        private readonly authzService: AppointmentsAuthorizationService,
    ) {}

    @Get('availability')
    getAvailability(
        @Query() query: GetAppointmentAvailabilityDto,
    ) {
        return this.appointmentsService.getAvailability(query);
    }

    @Get('mine')
    getMyAppointments(
        @Req() request: AuthenticatedRequest,
    ) {
        const customerId = this.authzService.getAuthenticatedUserId(request);

        if (request.user?.role !== 'CUSTOMER') {
            throw new ForbiddenException(
                'Only customers can access their appointments',
            );
        }

        return this.appointmentsService.getCustomerAppointments(
            customerId,
            customerId,
            false,
        );
    }

    @Get('customer/:customerId')
    async getCustomerAppointments(
        @Param('customerId', new ParseUUIDPipe()) customerId: string,
        @Req() request: AuthenticatedRequest,
    ) {
        this.authzService.authorizeStaffAccess(request);

        const requestingUserId = this.authzService.getAuthenticatedUserId(request);

        const appointments =
            await this.appointmentsService.getCustomerAppointments(
                customerId,
                requestingUserId,
                true,
            );

        if (request.user?.role === 'ADMIN') {
            return appointments;
        }

        const authorizedAppointments = [];

        for (const appointment of appointments) {
            const hasAccess =
                await this.authzService.hasBranchAccess(
                    request,
                    appointment.branchId,
                );

            if (hasAccess) {
                authorizedAppointments.push(appointment);
            }
        }

        return authorizedAppointments;
    }

    @Get('branch/:branchId')
    async getBranchAppointments(
        @Param('branchId', new ParseUUIDPipe()) branchId: string,
        @Query() filters: GetBranchAppointmentsDto,
        @Req() request: AuthenticatedRequest,
    ) {
        await this.authzService.authorizeBranchAccess(request, branchId);

        return this.appointmentsService.getBranchAppointments(
            branchId,
            filters,
        );
    }

    @Post()
    createAppointment(
        @Body() dto: CreateAppointmentDto,
        @Req() request: AuthenticatedRequest,
    ) {
        const customerId = this.authzService.getAuthenticatedUserId(request);

        if (request.user?.role !== 'CUSTOMER') {
            throw new ForbiddenException(
                'Only customers can create appointments through this endpoint',
            );
        }

        return this.appointmentsService.createAppointment(
            customerId,
            customerId,
            dto,
        );
    }

    @Post('customer/:customerId')
    async createAppointmentForCustomer(
        @Param('customerId', new ParseUUIDPipe()) customerId: string,
        @Body() dto: CreateAppointmentDto,
        @Req() request: AuthenticatedRequest,
    ) {
        await this.authzService.authorizeBranchAccess(request, dto.branchId);

        return this.appointmentsService.createAppointment(
            customerId,
            this.authzService.getAuthenticatedUserId(request),
            dto,
        );
    }

    @Get(':appointmentId/history')
    async getAppointmentHistory(
        @Param('appointmentId', new ParseUUIDPipe()) appointmentId: string,
        @Req() request: AuthenticatedRequest,
    ) {
        const appointment = await this.authzService.getAuthorizedAppointment(
            request,
            appointmentId,
        );

        return this.appointmentsService.getAppointmentHistory(
            appointment.idAppointment,
            this.authzService.getAuthenticatedUserId(request),
            this.authzService.isStaff(request),
        );
    }

    @Patch(':appointmentId/confirm')
    async confirmAppointment(
        @Param('appointmentId', new ParseUUIDPipe()) appointmentId: string,
        @Body() dto: ConfirmAppointmentDto,
        @Req() request: AuthenticatedRequest,
    ) {
        await this.authzService.getStaffAppointment(request, appointmentId);

        return this.appointmentsService.confirmAppointment(
            appointmentId,
            this.authzService.getAuthenticatedUserId(request),
            dto,
        );
    }

    @Patch(':appointmentId/reject')
    async rejectAppointment(
        @Param('appointmentId', new ParseUUIDPipe()) appointmentId: string,
        @Body() dto: RejectAppointmentDto,
        @Req() request: AuthenticatedRequest,
    ) {
        await this.authzService.getStaffAppointment(request, appointmentId);

        return this.appointmentsService.rejectAppointment(
            appointmentId,
            this.authzService.getAuthenticatedUserId(request),
            dto,
        );
    }

    @Patch(':appointmentId/cancel')
    async cancelAppointment(
        @Param('appointmentId', new ParseUUIDPipe()) appointmentId: string,
        @Body() dto: CancelAppointmentDto,
        @Req() request: AuthenticatedRequest,
    ) {
        await this.authzService.getAuthorizedAppointment(request, appointmentId);

        return this.appointmentsService.cancelAppointment(
            appointmentId,
            this.authzService.getAuthenticatedUserId(request),
            dto,
        );
    }

    @Patch(':appointmentId/start')
    async startAppointment(
        @Param('appointmentId', new ParseUUIDPipe()) appointmentId: string,
        @Req() request: AuthenticatedRequest,
    ) {
        const appointment = await this.authzService.getStaffAppointment(
            request,
            appointmentId,
        );

        const userId = this.authzService.getAuthenticatedUserId(request);

        if (appointment.veterinarian.userId !== userId) {
            throw new ForbiddenException(
                'Only the assigned veterinarian can start this appointment',
            );
        }

        return this.appointmentsService.startAppointment(
            appointmentId,
            userId,
        );
    }

    @Patch(':appointmentId/complete')
    async completeAppointment(
        @Param('appointmentId', new ParseUUIDPipe()) appointmentId: string,
        @Body() dto: CompleteAppointmentDto,
        @Req() request: AuthenticatedRequest,
    ) {
        await this.authzService.getStaffAppointment(request, appointmentId);

        return this.appointmentsService.completeAppointment(
            appointmentId,
            this.authzService.getAuthenticatedUserId(request),
            dto,
        );
    }

    @Patch(':appointmentId/reschedule')
    async rescheduleAppointment(
        @Param('appointmentId', new ParseUUIDPipe()) appointmentId: string,
        @Body() dto: RescheduleAppointmentDto,
        @Req() request: AuthenticatedRequest,
    ) {
        await this.authzService.getAuthorizedAppointment(request, appointmentId);

        if (request.user?.role === 'STAFF') {
            await this.authzService.authorizeBranchAccess(request, dto.branchId);
        }

        return this.appointmentsService.rescheduleAppointment(
            appointmentId,
            this.authzService.getAuthenticatedUserId(request),
            this.authzService.isStaff(request),
            dto,
        );
    }

    @Patch(':appointmentId/veterinarian')
    async changeVeterinarian(
        @Param('appointmentId', new ParseUUIDPipe()) appointmentId: string,
        @Body() dto: ChangeVeterinarianDto,
        @Req() request: AuthenticatedRequest,
    ) {
        await this.authzService.getStaffAppointment(request, appointmentId);

        return this.appointmentsService.changeVeterinarian(
            appointmentId,
            this.authzService.getAuthenticatedUserId(request),
            dto,
        );
    }

    @Get(':appointmentId')
    getAppointmentById(
        @Param('appointmentId', new ParseUUIDPipe()) appointmentId: string,
        @Req() request: AuthenticatedRequest,
    ) {
        return this.authzService.getAuthorizedAppointment(
            request,
            appointmentId,
        );
    }
}