import {
    Body,
    Controller,
    Get,
    Patch,
    Param,
    Post,
    Query,
    UseGuards,
    Req,
    ParseUUIDPipe,
    UnauthorizedException,
} from '@nestjs/common';

import { NotificationsService } from './notifications.service.js';
import { NotificationQueryDto } from './dto/notification-query.dto.js';
import { CreateNotificationDto } from './dto/create-notification.dto.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth/jwt-auth.guard.js';
import type { AuthenticatedRequest } from '../common/types/authenticated-request.js';

@Controller('notifications')
@UseGuards(JwtAuthGuard)
export class NotificationsController {
    constructor(
        private readonly notificationsService: NotificationsService,
    ) {}

    @Post()
    async createNotification(
        @Body() dto: CreateNotificationDto,
        @Req() request: AuthenticatedRequest,
    ) {
        const userId = this.getAuthenticatedUserId(request);

        return this.notificationsService.createNotification(
            userId,
            dto.type,
            dto.title,
            dto.message,
        );
    }

    @Get()
    findAll(
        @Query() query: NotificationQueryDto,
        @Req() request: AuthenticatedRequest,
    ) {
        const userId = this.getAuthenticatedUserId(request);

        return this.notificationsService.findAll(
            userId,
            query.page,
            query.limit,
            query.onlyUnread,
        );
    }

    @Patch('read-all')
    markAllAsRead(
        @Req() request: AuthenticatedRequest,
    ) {
        const userId = this.getAuthenticatedUserId(request);

        return this.notificationsService.markAllAsRead(userId);
    }

    @Patch(':idNotification/read')
    markAsRead(
        @Param('idNotification', new ParseUUIDPipe()) idNotification: string,
        @Req() request: AuthenticatedRequest,
    ) {
        const userId = this.getAuthenticatedUserId(request);

        return this.notificationsService.markAsRead(
            idNotification,
            userId,
        );
    }

    private getAuthenticatedUserId(
        request: AuthenticatedRequest,
    ): string {
        const userId = request.user?.sub;

        if (!userId) {
            throw new UnauthorizedException('User identity is missing');
        }

        return userId;
    }
}