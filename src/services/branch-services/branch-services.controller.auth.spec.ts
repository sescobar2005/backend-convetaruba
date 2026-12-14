import {
    INestApplication,
} from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { Reflector } from '@nestjs/core';
import request from 'supertest';
import { App } from 'supertest/types.js';

import { BranchServicesController } from './branch-services.controller.js';
import { BranchServicesService } from './branch-services.service.js';

import { JwtAuthGuard } from '../../auth/guards/jwt-auth/jwt-auth.guard.js';
import type { AuthenticatedRequest } from '../../common/types/authenticated-request.js';
import type { UserRole } from '../../common/types/user-role.type.js';
import type { ExecutionContext } from '@nestjs/common';

describe('BranchServicesController - authorization', () => {
    let app: INestApplication<App>;
    let moduleFixture: TestingModule;

    let currentUserRole: UserRole = 'ADMIN';

    const jwtAuthGuardMock = {
        canActivate: vi.fn((context: ExecutionContext) => {
            const request = context
                .switchToHttp()
                .getRequest<AuthenticatedRequest>();
            request.user = {
                sub: 'user-1',
                role: currentUserRole,
                tokenVersion: 0,
            };
            return true;
        }),
    };

    const branchId = 'e5f6a7b8-c9d0-4123-8567-89abcdef0321';

    beforeEach(async () => {
        currentUserRole = 'ADMIN';

        moduleFixture = await Test.createTestingModule({
            controllers: [BranchServicesController],
            providers: [
                {
                    provide: BranchServicesService,
                    useValue: {
                        findBranchServices: vi.fn().mockResolvedValue([]),
                        findServiceBranches: vi.fn().mockResolvedValue([]),
                        assignServiceToBranch: vi.fn().mockResolvedValue({}),
                        updateBranchServiceStatus: vi.fn().mockResolvedValue({}),
                        updateBranchServicePrice: vi.fn().mockResolvedValue({}),
                        findBranchServicePriceHistory: vi
                            .fn()
                            .mockResolvedValue([]),
                    },
                },
                { provide: Reflector, useValue: new Reflector() },
            ],
        })
            .overrideGuard(JwtAuthGuard)
            .useValue(jwtAuthGuardMock)
            .compile();

        app = moduleFixture.createNestApplication();
        await app.init();
    });

    afterEach(async () => {
        await app.close();
    });

    function setRole(role: UserRole) {
        currentUserRole = role;
    }

    describe('GET /branches/:branchId/services (read)', () => {
        it('should allow CUSTOMER', async () => {
            setRole('CUSTOMER');
            await request(app.getHttpServer())
                .get(`/branches/${branchId}/services`)
                .expect(200);
        });

        it('should allow STAFF', async () => {
            setRole('STAFF');
            await request(app.getHttpServer())
                .get(`/branches/${branchId}/services`)
                .expect(200);
        });

        it('should allow ADMIN', async () => {
            setRole('ADMIN');
            await request(app.getHttpServer())
                .get(`/branches/${branchId}/services`)
                .expect(200);
        });
    });

    describe('GET /services/:serviceId/branches (read)', () => {
        it('should allow CUSTOMER', async () => {
            setRole('CUSTOMER');
            await request(app.getHttpServer())
                .get(`/services/${branchId}/branches`)
                .expect(200);
        });

        it('should allow STAFF', async () => {
            setRole('STAFF');
            await request(app.getHttpServer())
                .get(`/services/${branchId}/branches`)
                .expect(200);
        });

        it('should allow ADMIN', async () => {
            setRole('ADMIN');
            await request(app.getHttpServer())
                .get(`/services/${branchId}/branches`)
                .expect(200);
        });
    });

    describe('POST /branches/:branchId/services (write)', () => {
        it('should reject CUSTOMER with 403', async () => {
            setRole('CUSTOMER');
            await request(app.getHttpServer())
                .post(`/branches/${branchId}/services`)
                .send({ serviceId: branchId })
                .expect(403);
        });

        it('should reject STAFF with 403', async () => {
            setRole('STAFF');
            await request(app.getHttpServer())
                .post(`/branches/${branchId}/services`)
                .send({ serviceId: branchId })
                .expect(403);
        });

        it('should allow ADMIN', async () => {
            setRole('ADMIN');
            await request(app.getHttpServer())
                .post(`/branches/${branchId}/services`)
                .send({ serviceId: branchId })
                .expect(201);
        });
    });

    describe('PATCH /branches/:branchId/services/:branchServiceId/status (write)', () => {
        it('should reject CUSTOMER with 403', async () => {
            setRole('CUSTOMER');
            await request(app.getHttpServer())
                .patch(
                    `/branches/${branchId}/services/${branchId}/status`,
                )
                .send({ isActive: false })
                .expect(403);
        });

        it('should reject STAFF with 403', async () => {
            setRole('STAFF');
            await request(app.getHttpServer())
                .patch(
                    `/branches/${branchId}/services/${branchId}/status`,
                )
                .send({ isActive: false })
                .expect(403);
        });

        it('should allow ADMIN', async () => {
            setRole('ADMIN');
            await request(app.getHttpServer())
                .patch(
                    `/branches/${branchId}/services/${branchId}/status`,
                )
                .send({ isActive: false })
                .expect(200);
        });
    });

    describe('PATCH /branches/:branchId/services/:branchServiceId/price (write)', () => {
        it('should reject CUSTOMER with 403', async () => {
            setRole('CUSTOMER');
            await request(app.getHttpServer())
                .patch(
                    `/branches/${branchId}/services/${branchId}/price`,
                )
                .send({ amount: 10000 })
                .expect(403);
        });

        it('should reject STAFF with 403', async () => {
            setRole('STAFF');
            await request(app.getHttpServer())
                .patch(
                    `/branches/${branchId}/services/${branchId}/price`,
                )
                .send({ amount: 10000 })
                .expect(403);
        });

        it('should allow ADMIN', async () => {
            setRole('ADMIN');
            await request(app.getHttpServer())
                .patch(
                    `/branches/${branchId}/services/${branchId}/price`,
                )
                .send({ amount: 10000 })
                .expect(200);
        });
    });
});
