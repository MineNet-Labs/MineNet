import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import {
  PaymentObligationState,
  TradeContractStatus,
  TradeOrderStatus,
} from '@prisma/client';
import {
  paginateArray,
  parsePagination,
} from '../../common/pagination.js';
import {
  CreatePaymentObligationDto,
  CreateTradeContractDto,
  CreateTradeOrderDto,
  RaiseContractDisputeDto,
  RecordOrderDeliveryDto,
  RecordPaymentDto,
  SignTradeContractDto,
} from './dto/trade-ops.dto.js';
import { TradeOpsService } from './trade-ops.service.js';

@ApiTags('trade-commerce')
@Controller('trade')
export class TradeOpsController {
  constructor(private readonly tradeOpsService: TradeOpsService) {}

  /* ------------------------------------------------------ Trade Contracts */

  @Post('contracts')
  @ApiOperation({ summary: 'Create a commercial mineral trade contract' })
  createContract(@Body() dto: CreateTradeContractDto) {
    return this.tradeOpsService.createContract(dto);
  }

  @Get('contracts')
  @ApiOperation({ summary: 'List trade contracts (optional ?page=&limit=)' })
  @ApiQuery({ name: 'status', enum: TradeContractStatus, required: false })
  @ApiQuery({ name: 'page', required: false, example: 1 })
  @ApiQuery({ name: 'limit', required: false, example: 6 })
  async findAllContracts(
    @Query('status') status?: TradeContractStatus,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    const rows = await this.tradeOpsService.findAllContracts(status);
    return paginateArray(rows, parsePagination(page, limit));
  }

  @Patch('contracts/:id/sign')
  @ApiOperation({
    summary:
      'Sign a trade contract as seller or buyer (moves to ACTIVE when both sign)',
  })
  signContract(@Param('id') id: string, @Body() dto: SignTradeContractDto) {
    return this.tradeOpsService.signContract(id, dto);
  }

  @Patch('contracts/:id/dispute')
  @ApiOperation({ summary: 'Raise a dispute on a trade contract' })
  disputeContract(
    @Param('id') id: string,
    @Body() dto: RaiseContractDisputeDto,
  ) {
    return this.tradeOpsService.disputeContract(id, dto);
  }

  /* --------------------------------------------------------- Trade Orders */

  @Post('orders')
  @ApiOperation({ summary: 'Create a fulfillment order under a trade contract' })
  createOrder(@Body() dto: CreateTradeOrderDto) {
    return this.tradeOpsService.createOrder(dto);
  }

  @Get('orders')
  @ApiOperation({ summary: 'List trade fulfillment orders (optional ?page=&limit=)' })
  @ApiQuery({ name: 'status', enum: TradeOrderStatus, required: false })
  @ApiQuery({ name: 'page', required: false, example: 1 })
  @ApiQuery({ name: 'limit', required: false, example: 6 })
  async findAllOrders(
    @Query('status') status?: TradeOrderStatus,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    const rows = await this.tradeOpsService.findAllOrders(status);
    return paginateArray(rows, parsePagination(page, limit));
  }

  @Post('orders/:id/deliveries')
  @ApiOperation({ summary: 'Record a partial or full delivery against an order' })
  recordDelivery(@Param('id') id: string, @Body() dto: RecordOrderDeliveryDto) {
    return this.tradeOpsService.recordDelivery(id, dto);
  }

  /* -------------------------------------------------- Payment Obligations */

  @Post('payments')
  @ApiOperation({ summary: 'Create a milestone payment obligation (Deposit / Delivery / Final)' })
  createPayment(@Body() dto: CreatePaymentObligationDto) {
    return this.tradeOpsService.createPayment(dto);
  }

  @Get('payments')
  @ApiOperation({ summary: 'List payment obligations (optional ?page=&limit=)' })
  @ApiQuery({ name: 'state', enum: PaymentObligationState, required: false })
  @ApiQuery({ name: 'page', required: false, example: 1 })
  @ApiQuery({ name: 'limit', required: false, example: 6 })
  async findAllPayments(
    @Query('state') state?: PaymentObligationState,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    const rows = await this.tradeOpsService.findAllPayments(state);
    return paginateArray(rows, parsePagination(page, limit));
  }

  @Patch('payments/:id/record')
  @ApiOperation({ summary: 'Record a bank/escrow payment toward an obligation' })
  recordPayment(@Param('id') id: string, @Body() dto: RecordPaymentDto) {
    return this.tradeOpsService.recordPayment(id, dto);
  }
}
