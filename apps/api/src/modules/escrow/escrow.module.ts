import { Module } from '@nestjs/common';
import { EscrowController } from './escrow.controller';
import { EscrowService } from './escrow.service';
import { PaymentGatewayService } from './payment-gateway.service';

@Module({
  controllers: [EscrowController],
  providers: [EscrowService, PaymentGatewayService],
  exports: [EscrowService],
})
export class EscrowModule {}
