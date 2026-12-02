import { Module } from '@nestjs/common';
import { PayrollWalletController } from './payroll-wallet.controller.js';
import { PayrollWalletService } from './payroll-wallet.service.js';
import { WorkforceController } from './workforce.controller.js';
import { WorkforceService } from './workforce.service.js';

@Module({
  controllers: [WorkforceController, PayrollWalletController],
  providers: [WorkforceService, PayrollWalletService],
  exports: [WorkforceService, PayrollWalletService],
})
export class WorkforceModule {}
