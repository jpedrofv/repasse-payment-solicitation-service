# repasse-payment-solicitation-service

[![CI](https://github.com/jpedrofv/repasse-payment-solicitation-service/actions/workflows/ci.yml/badge.svg)](https://github.com/jpedrofv/repasse-payment-solicitation-service/actions/workflows/ci.yml)

Porta de entrada dos novos pagamentos do Repasse: transforma cada solicitação em uma mensagem na fila.

**Tecnologias:** NestJS e RabbitMQ.

## Responsabilidade

- Validar a solicitação de pagamento.
- Gerar o `id` e a data, que acompanham o pagamento até o fim.
- Publicar na `payments.queue` e só responder depois que o RabbitMQ confirmar que guardou a mensagem.

Este serviço **não** tem banco nem processa pagamentos. O consumo, o contrato da mensagem e o próprio RabbitMQ ficam no [repasse-payments-service](https://github.com/jpedrofv/repasse-payments-service#fila).

## API

| Rota | Descrição |
| --- | --- |
| `POST /payment-solicitations` | Recebe `payerId`, `payeeId`, `amountInCents` e `description` (opcional) |

Respostas:

- **202:** solicitação aceita, com `id` e `requestedAt`.
- **400:** dados inválidos, ou pagador igual ao recebedor.
- **503:** o RabbitMQ não confirmou em 5 segundos. Nada foi publicado.

## Como rodar

O RabbitMQ precisa estar no ar. Ele sobe com o `docker compose` do [repasse-payments-service](https://github.com/jpedrofv/repasse-payments-service#como-rodar).

Com Docker:

```bash
docker network create repasse   # só na primeira vez
docker compose up --build
```

Ou com Node 22: copie `.env.example` para `.env` e rode

```bash
npm ci
npm run start:dev
```

O serviço responde em http://localhost:3003.

| Variável | Exemplo | Descrição |
| --- | --- | --- |
| `PORT` | `3003` | Porta HTTP |
| `RABBITMQ_URL` | `amqp://repasse:repasse@localhost:5672` | Endereço do RabbitMQ (obrigatória) |

## Testes

```bash
npm test
```

## Ecossistema Repasse

O Repasse é um ecossistema de pagamentos para demonstração. Cada componente tem o próprio repositório:

| Repositório | Responsabilidade |
| --- | --- |
| [repasse-web-client](https://github.com/jpedrofv/repasse-web-client) | Interface web em React |
| [repasse-bff-users](https://github.com/jpedrofv/repasse-bff-users) | BFF do domínio de usuários: cadastro, login e perfil |
| [repasse-users-service](https://github.com/jpedrofv/repasse-users-service) | CRUD de usuários e contas, com banco H2 |
| [repasse-bff-payments](https://github.com/jpedrofv/repasse-bff-payments) | BFF do domínio de pagamentos: consulta e solicitação |
| **repasse-payment-solicitation-service** (este) | Publica as solicitações de pagamento na fila |
| [repasse-payments-service](https://github.com/jpedrofv/repasse-payments-service) | Consome a fila e guarda os pagamentos, com banco H2 e RabbitMQ |

Para subir tudo de uma vez, siga o README do [repasse-web-client](https://github.com/jpedrofv/repasse-web-client#como-rodar-o-ecossistema-completo).

> Projeto de estudo. Não movimenta dinheiro real e não controla saldo.
