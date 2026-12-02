import { Module } from '@nestjs/common';
import { OrganizationsController } from './organizations.controller.js';
import { OrganizationsService } from './organizations.service.js';
import { RoleRequestsController } from './role-requests.controller.js';
import { RoleRequestsService } from './role-requests.service.js';

@Module({
  controllers: [OrganizationsController, RoleRequestsController],
  providers: [OrganizationsService, RoleRequestsService],
  exports: [OrganizationsService, RoleRequestsService],
})
export class AccessModule {}
