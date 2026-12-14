import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
  Headers,
} from '@nestjs/common';
import type {
  DepositDecisionResponseDto,
  DepositDto,
  LedgerEntryDto,
} from '@drivex/shared';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Public } from '../../common/decorators/public.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { PaginatedResult } from '../../common/http/paginated';
import type { AuthenticatedUser } from '../../common/types/request';
import { AdminEscrowQueryDto, CreateDepositDto, DepositsQueryDto, RefundDepositDto } from './escrow.dto';
import { EscrowService } from './escrow.service';

@Controller()
export class EscrowController {
  constructor(private readonly escrow: EscrowService) {}

  /** `POST /listings/:id/deposits` — #66. */
  @Post('listings/:id/deposits')
  @Roles('BUYER')
  @HttpCode(HttpStatus.CREATED)
  create(
    @Param('id', new ParseUUIDPipe()) listingId: string,
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateDepositDto,
  ): Promise<DepositDto> {
    return this.escrow.createHold(user.sub, listingId, dto);
  }

  /** `GET /deposits` — #67. */
  @Get('deposits')
  @Roles('BUYER')
  list(@CurrentUser() user: AuthenticatedUser, @Query() query: DepositsQueryDto) {
    return this.escrow.listBuyer(user.sub, query.status, query.page, query.limit);
  }

  /** `GET /deposits/:id` — #68. */
  @Get('deposits/:id')
  @Roles('BUYER', 'INDIVIDUAL_SELLER', 'DEALER', 'ADMIN')
  getById(
    @Param('id', new ParseUUIDPipe()) id: string,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<DepositDto> {
    return this.escrow.getById(user, id);
  }

  /** `POST /deposits/:id/release` — #69. */
  @Post('deposits/:id/release')
  @Roles('ADMIN')
  @HttpCode(HttpStatus.OK)
  release(
    @Param('id', new ParseUUIDPipe()) id: string,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<DepositDecisionResponseDto> {
    return this.escrow.release(user.sub, id);
  }

  /** `POST /deposits/:id/refund` — #70. */
  @Post('deposits/:id/refund')
  @Roles('ADMIN')
  @HttpCode(HttpStatus.OK)
  refund(
    @Param('id', new ParseUUIDPipe()) id: string,
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: RefundDepositDto,
  ): Promise<DepositDecisionResponseDto> {
    return this.escrow.refund(user.sub, id, dto.reason);
  }

  /** `POST /payments/webhook` — #71 (sandbox signature, exactly-once). */
  @Public()
  @Post('payments/webhook')
  @HttpCode(HttpStatus.OK)
  webhook(
    @Body() body: unknown,
    @Headers('x-sandbox-signature') signature?: string,
  ): Promise<{ processed: boolean; duplicate: boolean }> {
    return this.escrow.handleWebhook(body, signature);
  }

  /** `GET /admin/escrow` — #82. */
  @Get('admin/escrow')
  @Roles('ADMIN')
  adminQueue(@Query() query: AdminEscrowQueryDto): Promise<PaginatedResult<DepositDto>> {
    return this.escrow.adminQueue(query.status, query.page, query.limit);
  }

  /** `GET /admin/escrow/ledger` — #83. */
  @Get('admin/escrow/ledger')
  @Roles('ADMIN')
  ledger(@Query('depositId') depositId?: string): Promise<LedgerEntryDto[]> {
    return this.escrow.ledger(depositId ?? '');
  }
}
