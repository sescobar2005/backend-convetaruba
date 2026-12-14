import {
    Body,
    Controller,
    Get,
    Param,
    ParseUUIDPipe,
    Patch,
    Post,
    Req,
    UseGuards,
} from '@nestjs/common';

import { JwtAuthGuard } from '../../auth/guards/jwt-auth/jwt-auth.guard.js';
import { RolesGuard } from '../../auth/guards/roles/roles.guard.js';
import { Roles } from '../../auth/decorators/roles.decorator.js';
import type { AuthenticatedRequest } from '../../common/types/authenticated-request.js';

import { AssignBranchServiceDto } from './dto/assign-branch-service.dto.js';
import { UpdateBranchServicePriceDto } from './dto/update-branch-service-price.dto.js';
import { UpdateBranchServiceStatusDto } from './dto/update-branch-service-status.dto.js';

import { BranchServicesService } from './branch-services.service.js';

@Controller()
@UseGuards(JwtAuthGuard, RolesGuard)
export class BranchServicesController {
    constructor(
        private readonly branchServicesService: BranchServicesService,
    ) {}

    @Post('branches/:branchId/services')
    @Roles('ADMIN')
    assignServiceToBranch(
        @Param('branchId', ParseUUIDPipe) branchId: string,
        @Body() assignBranchServiceDto: AssignBranchServiceDto,
    ) {
        return this.branchServicesService.assignServiceToBranch(
            branchId,
            assignBranchServiceDto,
        );
    }

    @Get('branches/:branchId/services')
    @Roles('ADMIN', 'STAFF', 'CUSTOMER')
    findBranchServices(
        @Req() request: AuthenticatedRequest,
        @Param('branchId', ParseUUIDPipe) branchId: string,
    ) {
        return this.branchServicesService.findBranchServices(branchId, {
            public: request.user.role !== 'ADMIN',
        });
    }

    @Get('services/:serviceId/branches')
    @Roles('ADMIN', 'STAFF', 'CUSTOMER')
    findServiceBranches(
        @Req() request: AuthenticatedRequest,
        @Param('serviceId', ParseUUIDPipe) serviceId: string,
    ) {
        return this.branchServicesService.findServiceBranches(serviceId, {
            public: request.user.role !== 'ADMIN',
        });
    }

    @Patch('branches/:branchId/services/:branchServiceId/status')
    @Roles('ADMIN')
    updateBranchServiceStatus(
        @Param('branchId', ParseUUIDPipe) branchId: string,
        @Param('branchServiceId', ParseUUIDPipe) branchServiceId: string,
        @Body() updateBranchServiceStatusDto: UpdateBranchServiceStatusDto,
    ) {
        return this.branchServicesService.updateBranchServiceStatus(
            branchId,
            branchServiceId,
            updateBranchServiceStatusDto.isActive,
        );
    }

    @Patch('branches/:branchId/services/:branchServiceId/price')
    @Roles('ADMIN')
    updateBranchServicePrice(
        @Param('branchId', ParseUUIDPipe) branchId: string,
        @Param('branchServiceId', ParseUUIDPipe) branchServiceId: string,
        @Body() updateBranchServicePriceDto: UpdateBranchServicePriceDto,
    ) {
        return this.branchServicesService.updateBranchServicePrice(
            branchId,
            branchServiceId,
            updateBranchServicePriceDto,
        );
    }

    @Get('branches/:branchId/services/:branchServiceId/prices')
    @Roles('ADMIN')
    findBranchServicePriceHistory(
        @Param('branchId', ParseUUIDPipe) branchId: string,
        @Param('branchServiceId', ParseUUIDPipe) branchServiceId: string,
    ) {
        return this.branchServicesService.findBranchServicePriceHistory(
            branchId,
            branchServiceId,
        );
    }
}