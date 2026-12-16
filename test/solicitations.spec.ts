import { INestApplication, ServiceUnavailableException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { setupApp } from '../src/app.setup';
import { PaymentsQueue } from '../src/solicitations/payments.queue';

const solicitation = {
  payerId: '11111111-1111-4111-8111-111111111111',
  payeeId: '22222222-2222-4222-8222-222222222222',
  amountInCents: 1990,
};

describe('Payment Solicitation Service', () => {
  const queue = { publish: jest.fn() };
  let app: INestApplication;

  beforeAll(async () => {
    const module = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(PaymentsQueue)
      .useValue(queue)
      .compile();
    app = module.createNestApplication();
    setupApp(app);
    await app.init();
  });

  beforeEach(() => jest.resetAllMocks());
  afterAll(() => app.close());

  const solicit = (body: object) =>
    request(app.getHttpServer()).post('/payment-solicitations').send(body);

  it('publica a solicitação e devolve o id gerado', async () => {
    const response = await solicit(solicitation).expect(202);

    expect(queue.publish).toHaveBeenCalledWith({ ...solicitation, ...response.body });
    expect(response.body.id).toMatch(/^[0-9a-f-]{36}$/);
  });

  it('não publica solicitações inválidas', async () => {
    await solicit({ ...solicitation, amountInCents: 0 }).expect(400);
    await solicit({ ...solicitation, payeeId: solicitation.payerId }).expect(400);
    expect(queue.publish).not.toHaveBeenCalled();
  });

  it('avisa quando a fila está fora do ar', async () => {
    queue.publish.mockRejectedValueOnce(new ServiceUnavailableException());
    await solicit(solicitation).expect(503);
  });
});
