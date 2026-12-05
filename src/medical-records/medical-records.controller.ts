import {
    Controller,
    Get,
    Patch,
    Param,
    Query,
    Body,
    Req,
    UseGuards,
    ParseUUIDPipe,
    UnauthorizedException,
} from '@nestjs/common';

import { JwtAuthGuard } from '../auth/guards/jwt-auth/jwt-auth.guard.js';

import { MedicalRecordsService } from './medical-records.service.js';
import { MedicalRecordQueryDto } from './dto/medical-record-query.dto.js';
import { UpdateMedicalRecordDto } from './dto/update-medical-record.dto.js';
import type { AuthenticatedRequest } from '../common/types/authenticated-request.js';

@Controller('medical-records')
@UseGuards(JwtAuthGuard)
export class MedicalRecordsController {
    constructor(
        private readonly medicalRecordsService: MedicalRecordsService,
    ) {}

    @Get(':idMedicalRecord')
    async findById(
        @Param('idMedicalRecord', ParseUUIDPipe) idMedicalRecord: string,
        @Req() request: AuthenticatedRequest,
    ) {
        if (!request.user) {
            throw new UnauthorizedException('User identity is missing');
        }
        return this.medicalRecordsService.findById(
            idMedicalRecord,
            request.user.sub,
            request.user.role,
        );
    }

    @Get('pet/:petId')
    async findByPetId(
        @Param('petId', ParseUUIDPipe) petId: string,
        @Query() filters: MedicalRecordQueryDto,
        @Req() request: AuthenticatedRequest,
    ) {
        if (!request.user) {
            throw new UnauthorizedException('User identity is missing');
        }
        return this.medicalRecordsService.findByPetId(
            petId,
            request.user.sub,
            request.user.role,
            filters,
        );
    }

    @Patch(':idMedicalRecord')
    async update(
        @Param('idMedicalRecord', ParseUUIDPipe) idMedicalRecord: string,
        @Body() dto: UpdateMedicalRecordDto,
        @Req() request: AuthenticatedRequest,
    ) {
        if (!request.user) {
            throw new UnauthorizedException('User identity is missing');
        }
        return this.medicalRecordsService.update(
            idMedicalRecord,
            request.user.sub,
            request.user.role,
            dto,
        );
    }
}