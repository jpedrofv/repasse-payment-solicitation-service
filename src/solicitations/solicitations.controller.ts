import { randomUUID } from 'node:crypto';
import { BadRequestException, Body, Controller, HttpCode, Post } from '@nestjs/common';
import { IsInt, IsOptional, IsString, IsUUID, MaxLength, Min } from 'class-validator';
import { PaymentsQueue } from './payments.queue';

export class CreateSolicitationDto {
  @IsUUID()
  payerId: string;

  @IsUUID()
  payeeId: string;

  @IsInt()
  @Min(1)
  amountInCents: number;

  @IsOptional()
  @IsString()
  @MaxLength(140)
  description?: string;
}

@Controller('payment-solicitations')
export class SolicitationsController {
  constructor(private readonly queue: PaymentsQueue) {}

  @Post()
  @HttpCode(202)
  async create(@Body() dto: CreateSolicitationDto): Promise<{ id: string; requestedAt: string }> {
    if (dto.payerId === dto.payeeId) {
      throw new BadRequestException('Pagador e recebedor devem ser diferentes');
    }
    const id = randomUUID();
    const requestedAt = new Date().toISOString();
    await this.queue.publish({ ...dto, id, requestedAt });
    return { id, requestedAt };
  }
}
