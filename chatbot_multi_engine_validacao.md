# Arquitetura Validada - Chatbot Multi-Engine

## Visão Geral

Este documento apresenta a **validação técnica detalhada** do projeto *Chatbot Multi-Engine*, que integra múltiplas engines de comunicação (WebSocket e WhatsApp) sob um protocolo unificado de mensagens. O foco é transformar a arquitetura atual em uma plataforma **resiliente, escalável e pronta para produção**, mantendo extensibilidade e qualidade de código.

---

## Pontos Fortes Identificados

1. **Protocolo padronizado (MessageProtocol)** bem estruturado (id, route, action, timestamp, source).
2. **Uso de design patterns adequados:** Strategy, Adapter, Observer e Factory.
3. **Engines isoladas e intercambiáveis**, favorecendo extensibilidade.
4. **Alto nível de cobertura de testes unitários e de integração**.
5. **Codebase limpa e tipada em TypeScript**, com boas práticas de organização.

---

## Riscos Críticos e Oportunidades de Melhoria

| Categoria | Risco | Impacto | Prioridade |
|------------|--------|----------|-------------|
| **Persistência** | Não há mecanismo confiável de persistência e reprocessamento de mensagens | Alta | Imediata |
| **Mensageria / Orquestração** | Falta de broker (Kafka, RabbitMQ, Redis Streams) | Alta | Imediata |
| **WhatsApp Engine** | Uso de `whatsapp-web.js` com Puppeteer é instável em produção | Alta | Imediata |
| **Observabilidade** | Ausência de logs estruturados, tracing e métricas | Alta | Curto Prazo |
| **CI/CD e Deploy** | Falta de pipeline automatizado e IaC | Média | Curto Prazo |
| **Segurança** | Ausência de gestão de secrets e criptografia definida | Alta | Curto Prazo |

---

## Recomendações Arquiteturais

### 1. Mensageria e Persistência

**Objetivo:** Garantir entrega, reprocessamento e rastreabilidade de mensagens.

#### Solução Recomendada
- Introduzir **Apache Kafka** como backbone de eventos.
- Engines agem como *producers* (publicam mensagens nos tópicos `incoming` e `outgoing`).
- Workers independentes consomem mensagens, processam e armazenam em um **PostgreSQL**.

#### Esquema de Fluxo
```
WhatsAppEngine ─┐
                 ├──> Topic: incoming-messages ──> Worker ──> DB (Postgres)
WebSocketEngine ┘

Worker ──> Topic: outgoing-messages ──> EngineManager ──> Engines
```

#### Exemplo de Tabela `messages`
```sql
CREATE TABLE messages (
  id UUID PRIMARY KEY,
  route VARCHAR(64),
  action VARCHAR(64),
  data JSONB,
  status VARCHAR(32),
  attempts INT DEFAULT 0,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);
```

---

### 2. Observabilidade e Monitoramento

**Objetivo:** Garantir visibilidade, rastreabilidade e diagnóstico em produção.

#### Recomendação Técnica
- **Tracing:** OpenTelemetry + Jaeger/Tempo
- **Logs estruturados:** JSON logs + ELK ou Loki Stack
- **Métricas:** Prometheus + Grafana
- **Correlação:** usar `MessageProtocol.id` como `trace_id`

---

### 3. Entrega Contínua e Infraestrutura

**Objetivo:** Automatizar entregas e garantir previsibilidade operacional.

#### Itens obrigatórios
- **CI/CD:** GitHub Actions (lint, test, build, image push, deploy Helm)
- **Infra como Código:** Terraform para provisionar Kafka, banco e k8s
- **Orquestração:** Kubernetes com HPA + PodDisruptionBudget

---

### 4. Segurança e Conformidade

- Criptografia em trânsito (TLS) e em repouso (dados sensíveis)
- Secrets armazenados em Vault/KMS
- Rate limiting + validação de payloads nas engines
- Auditoria de mensagens e logs para LGPD

---

## Especificação do `MessageProtocol`

```typescript
interface MessageProtocol {
  id: string;                // Identificador único
  route: 'chat' | 'system' | 'notification' | 'command';
  action: string;            // message:send | message:received | etc.
  data: Record<string, any>; // Dados da mensagem
  source: 'websocket' | 'whatsapp' | 'system';
  timestamp: Date;           // Data e hora
  correlationId?: string;    // ID de correlação (para tracing)
  retries?: number;          // Tentativas de reenvio
  status?: 'queued' | 'processing' | 'sent' | 'failed';
}
```

---

## Exemplo de Worker (Kafka → PostgreSQL)

```typescript
import { Kafka } from 'kafkajs';
import { Pool } from 'pg';

const kafka = new Kafka({ brokers: ['kafka:9092'] });
const consumer = kafka.consumer({ groupId: 'chatbot-workers' });
const db = new Pool({ connectionString: process.env.DATABASE_URL });

await consumer.connect();
await consumer.subscribe({ topic: 'incoming-messages' });

await consumer.run({
  eachMessage: async ({ message }) => {
    const protocol = JSON.parse(message.value.toString());
    try {
      await db.query('INSERT INTO messages(id, route, action, data, status) VALUES($1,$2,$3,$4,$5)', [
        protocol.id, protocol.route, protocol.action, protocol.data, 'queued'
      ]);
      console.log('✅ Message stored:', protocol.id);
    } catch (err) {
      console.error('❌ Error storing message', err);
    }
  }
});
```

---

## Roadmap de Adoção

| Etapa | Entrega | Duração Estimada |
|-------|----------|------------------|
| 1 | PoC com Kafka + Persistência Postgres | 2 semanas |
| 2 | Observabilidade (OTel + Prometheus) | 1 semana |
| 3 | Migração WhatsApp para Business API | 3 semanas |
| 4 | CI/CD + Deploy automatizado | 1 semana |
| 5 | Testes de carga e resiliência | 1 semana |

---

## Conclusão

A arquitetura atual é tecnicamente sólida, modular e bem testada, mas precisa incorporar elementos de **mensageria, persistência, observabilidade e segurança** para atingir o nível de confiabilidade exigido em produção.

Com a introdução do Kafka, persistência transacional e infraestrutura observável, o *Chatbot Multi-Engine* se torna uma plataforma altamente escalável e pronta para monetização real.

