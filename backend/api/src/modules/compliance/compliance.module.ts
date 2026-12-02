import { Module } from '@nestjs/common';
import { InspectionsController } from './inspections.controller.js';
import { InspectionsService } from './inspections.service.js';
import { OversightController } from './oversight.controller.js';
import { OversightService } from './oversight.service.js';
import { SiteReportsController } from './site-reports.controller.js';
import { SiteReportsService } from './site-reports.service.js';
import { SitesController } from './sites.controller.js';
import { SitesService } from './sites.service.js';

@Module({
  controllers: [
    SitesController,
    InspectionsController,
    SiteReportsController,
    OversightController,
  ],
  providers: [
    SitesService,
    InspectionsService,
    SiteReportsService,
    OversightService,
  ],
  exports: [
    SitesService,
    InspectionsService,
    SiteReportsService,
    OversightService,
  ],
})
export class ComplianceModule {}
