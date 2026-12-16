import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { HealthController } from './health.controller';
import { PaymentsQueue } from './solicitations/payments.queue';
import { SolicitationsController } from './solicitations/solicitations.controller';

@Module({
  imports: [ConfigModule.forRoot({ isGlobal: true })],
  controllers: [SolicitationsController, HealthController],
  providers: [PaymentsQueue],
})
export class AppModule {}
