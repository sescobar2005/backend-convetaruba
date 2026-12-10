import { beforeEach, describe, expect, it, vi } from 'vitest';
import { UnauthorizedException } from '@nestjs/common';
import { Test, type TestingModule } from '@nestjs/testing';

import { NotificationsController } from './notifications.controller.js';
import { NotificationsService } from './notifications.service.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth/jwt-auth.guard.js';

describe('NotificationsController', () => {
    let controller: NotificationsController;

    const     notificationsServiceMock = {
        findAll: vi.fn(),
        markAsRead: vi.fn(),
        markAllAsRead: vi.fn(),
        createNotification: vi.fn(),
    };

    const userId = '7b8e3c2a-9f41-4d65-8a12-3e6f5c0b9a74';
    const notificationId = '8c9f4d3b-1a52-4e76-9b23-4f7a6d1c0b85';

    const customerRequest = {
        user: {
            sub: userId,
            role: 'CUSTOMER' as const,
            tokenVersion: 0,
        },
    };

    beforeEach(async () => {
        vi.clearAllMocks();

        const module: TestingModule = await Test.createTestingModule({
            controllers: [NotificationsController],
            providers: [
                {
                    provide: NotificationsService,
                    useValue: notificationsServiceMock,
                },
            ],
        })
            .overrideGuard(JwtAuthGuard)
            .useValue({
                canActivate: vi.fn(() => true),
            })
            .compile();

        controller = module.get<NotificationsController>(
            NotificationsController,
        );
    });

    describe('findAll', () => {
        it('should return the authenticated user notifications', async () => {
            const query = {
                page: 1,
                limit: 20,
                onlyUnread: false,
            };

            const expectedResult = {
                data: [],
                pagination: {
                    page: 1,
                    limit: 20,
                    total: 0,
                    totalPages: 0,
                },
                unreadCount: 0,
            };

            notificationsServiceMock.findAll.mockResolvedValue(
                expectedResult,
            );

            await expect(
                controller.findAll(query, customerRequest as never),
            ).resolves.toEqual(expectedResult);

            expect(notificationsServiceMock.findAll).toHaveBeenCalledWith(
                userId,
                1,
                20,
                false,
            );
        });

        it('should propagate service errors', async () => {
            notificationsServiceMock.findAll.mockRejectedValue(
                new Error('Notification lookup failed'),
            );

            await expect(
                controller.findAll(
                    { page: 1, limit: 20, onlyUnread: false },
                    customerRequest as never,
                ),
            ).rejects.toThrow('Notification lookup failed');
        });

        it('should forbid access when the user identity is missing', () => {
            expect(() =>
                controller.findAll(
                    { page: 1, limit: 20, onlyUnread: false },
                    {} as never,
                ),
            ).toThrow(
                new UnauthorizedException('User identity is missing'),
            );

            expect(notificationsServiceMock.findAll).not.toHaveBeenCalled();
        });
    });

    describe('markAsRead', () => {
        it('should mark the authenticated user notification as read', async () => {
            const expectedResult = {
                idNotification: notificationId,
                userId,
                isRead: true,
            };

            notificationsServiceMock.markAsRead.mockResolvedValue(
                expectedResult,
            );

            await expect(
                controller.markAsRead(
                    notificationId,
                    customerRequest as never,
                ),
            ).resolves.toEqual(expectedResult);

            expect(notificationsServiceMock.markAsRead).toHaveBeenCalledWith(
                notificationId,
                userId,
            );
        });

        it('should propagate service errors', async () => {
            notificationsServiceMock.markAsRead.mockRejectedValue(
                new Error('Notification update failed'),
            );

            await expect(
                controller.markAsRead(
                    notificationId,
                    customerRequest as never,
                ),
            ).rejects.toThrow('Notification update failed');
        });

        it('should forbid access when the user identity is missing', () => {
            expect(() =>
                controller.markAsRead(
                    notificationId,
                    {} as never,
                ),
            ).toThrow(
                new UnauthorizedException('User identity is missing'),
            );

            expect(notificationsServiceMock.markAsRead).not.toHaveBeenCalled();
        });
    });

    describe('markAllAsRead', () => {
        it('should mark all authenticated user notifications as read', async () => {
            const expectedResult = {
                updatedCount: 5,
            };

            notificationsServiceMock.markAllAsRead.mockResolvedValue(
                expectedResult,
            );

            await expect(
                controller.markAllAsRead(customerRequest as never),
            ).resolves.toEqual(expectedResult);

            expect(
                notificationsServiceMock.markAllAsRead,
            ).toHaveBeenCalledWith(userId);
        });

        it('should propagate service errors', async () => {
            notificationsServiceMock.markAllAsRead.mockRejectedValue(
                new Error('Notifications update failed'),
            );

            await expect(
                controller.markAllAsRead(customerRequest as never),
            ).rejects.toThrow('Notifications update failed');
        });

        it('should forbid access when the user identity is missing', () => {
            expect(() =>
                controller.markAllAsRead({} as never),
            ).toThrow(
                new UnauthorizedException('User identity is missing'),
            );

            expect(
                notificationsServiceMock.markAllAsRead,
            ).not.toHaveBeenCalled();
        });
    });

    describe('createNotification', () => {
        const dto = {
            type: 'APPOINTMENT_CONFIRMED' as const,
            title: 'Appointment confirmed',
            message: 'Your appointment has been confirmed.',
        };

        it('should create a notification for the authenticated user', async () => {
            const expectedResult = {
                idNotification: notificationId,
                userId,
                type: dto.type,
                title: dto.title,
                message: dto.message,
                isRead: false,
                createdAt: expect.any(Date),
            };

            notificationsServiceMock.createNotification.mockResolvedValue(
                expectedResult,
            );

            await expect(
                controller.createNotification(dto, customerRequest as never),
            ).resolves.toEqual(expectedResult);

            expect(notificationsServiceMock.createNotification).toHaveBeenCalledWith(
                userId,
                dto.type,
                dto.title,
                dto.message,
            );
        });

        it('should propagate service errors', async () => {
            notificationsServiceMock.createNotification.mockRejectedValue(
                new Error('Notification creation failed'),
            );

            await expect(
                controller.createNotification(dto, customerRequest as never),
            ).rejects.toThrow('Notification creation failed');
        });

        it('should forbid access when the user identity is missing', async () => {
            await expect(
                controller.createNotification(dto, {} as never),
            ).rejects.toThrow(
                new UnauthorizedException('User identity is missing'),
            );

            expect(notificationsServiceMock.createNotification).not.toHaveBeenCalled();
        });
    });
});