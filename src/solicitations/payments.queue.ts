import {
  Injectable,
  Logger,
  OnApplicationShutdown,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AmqpConnectionManager, ChannelWrapper, connect } from 'amqp-connection-manager';
import type { ConfirmChannel } from 'amqplib';

const QUEUE = 'payments.queue';
const DEAD_LETTER_QUEUE = `${QUEUE}.dlq`;
const PUBLISH_TIMEOUT_MS = 5_000;

/** Contrato da fila, consumido pelo payments-service. */
export interface PaymentRequestedMessage {
  id: string;
  payerId: string;
  payeeId: string;
  amountInCents: number;
  description?: string;
  requestedAt: string;
}

@Injectable()
export class PaymentsQueue implements OnApplicationShutdown {
  private readonly logger = new Logger(PaymentsQueue.name);
  private readonly connection: AmqpConnectionManager;
  private readonly channel: ChannelWrapper;

  constructor(config: ConfigService) {
    this.connection = connect([config.getOrThrow<string>('RABBITMQ_URL')]);
    this.connection.on('connect', () => this.logger.log('Conectado ao RabbitMQ'));
    this.connection.on('disconnect', ({ err }) =>
      this.logger.warn(`Sem conexão com o RabbitMQ: ${err.message}`),
    );
    this.channel = this.connection.createChannel({
      json: true,
      publishTimeout: PUBLISH_TIMEOUT_MS,
      // Declarar aqui garante que nada se perca se o consumidor ainda não subiu.
      // Os argumentos precisam ser iguais aos declarados pelo payments-service.
      setup: async (channel: ConfirmChannel) => {
        await channel.assertQueue(DEAD_LETTER_QUEUE, { durable: true });
        await channel.assertQueue(QUEUE, {
          durable: true,
          deadLetterExchange: '',
          deadLetterRoutingKey: DEAD_LETTER_QUEUE,
        });
      },
    });
  }

  /** Só retorna depois que o broker confirma que guardou a mensagem. */
  async publish(message: PaymentRequestedMessage): Promise<void> {
    try {
      await this.channel.sendToQueue(QUEUE, message, {
        persistent: true,
        contentType: 'application/json',
        messageId: message.id,
      });
    } catch (error) {
      this.logger.error(`Falha ao publicar o pagamento ${message.id}: ${String(error)}`);
      throw new ServiceUnavailableException('Fila de pagamentos indisponível');
    }
  }

  async onApplicationShutdown(): Promise<void> {
    await this.channel.close();
    await this.connection.close();
  }
}
