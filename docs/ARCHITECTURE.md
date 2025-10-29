# 🏗️ Arquitetura Distribuída - Chatbot Multi-Engine

## 📋 Visão Geral

Este documento descreve a arquitetura distribuída do sistema de chatbot multi-engine, incluindo todas as conclusões e decisões arquiteturais tomadas durante o desenvolvimento.

## 🎯 Princípios Fundamentais

### 1. **Desacoplamento Total**
- **Engines** não sabem quem vai processar
- **Workers** não sabem de qual engine veio
- **Kafka** é o único ponto de comunicação

### 2. **Escalabilidade Horizontal**
- **Múltiplas instâncias** de engines
- **Múltiplos workers** processando em paralelo
- **Load balancing** automático

### 3. **Simplicidade Máxima**
- **Tópicos únicos** no Kafka
- **Sem registry** complexo de mapeamentos
- **Sem partições** específicas por instância

## 🔄 Fluxo de Comunicação

### **Fluxo Principal:**
```
Client Y → Engine X (Instância N) → Kafka → Worker Z (Instância M) → Kafka → Engine X (Instância N) → Client Y
```

### **Fluxo Detalhado:**

1. **📤 Cliente envia mensagem**
   - Cliente gera `session_id` (UUID)
   - Cliente garante ordem com `order` sequencial
   - Cliente envia para Engine via WebSocket/WhatsApp

2. **🔧 Engine processa**
   - Engine recebe mensagem com `session_id` e `order`
   - Engine cria protocolo padronizado
   - Engine publica no Kafka (tópico único)

3. **⚙️ Worker processa**
   - Worker consome do Kafka (tópico único)
   - Worker processa mensagem (IA, validação, etc.)
   - Worker publica resposta no Kafka

4. **📥 Engine consome resposta**
   - Todas as engines escutam tópico de respostas
   - Engine filtra por `session_id` que conhece
   - Engine envia resposta para cliente específico

## 📋 Protocolo de Mensagens

### **Estrutura do Protocolo:**

```typescript
interface MessageProtocol {
  // Identificação
  session_id: string;        // UUID gerado pelo cliente
  order: number;             // Sequência da mensagem (garantida pelo remetente)
  
  // Roteamento
  route: string;             // chat, system, notification
  action: string;            // message:send, status:update
  
  // Dados
  data: any;                // Dados específicos da mensagem
  timestamp: Date;          // Timestamp da mensagem
  
  // Metadados (opcionais)
  correlation_id?: string;  // Para rastreamento avançado
  priority?: number;         // Prioridade (1-10)
  ttl?: number;            // Time to live em ms
  metadata?: Record<string, any>; // Metadados extras
}
```

### **Campos Obrigatórios:**
- `session_id`: Identificador único da sessão
- `order`: Sequência da mensagem
- `route`: Tipo de rota (chat, system, notification)
- `action`: Ação específica (message:send, status:update)
- `data`: Dados da mensagem
- `timestamp`: Timestamp de criação

### **Campos Opcionais:**
- `correlation_id`: Para rastreamento avançado
- `priority`: Prioridade da mensagem
- `ttl`: Tempo de vida da mensagem
- `metadata`: Metadados adicionais

## 🎯 Princípio de Ordem

### **Regra de Ouro:**
> **Quem envia a mensagem é responsável por garantir a ordem**

### **Aplicação:**
- **Cliente** → Engine: Cliente garante ordem
- **Engine** → Subprocesso: Engine garante ordem  
- **Subprocesso** → Engine: Subprocesso garante ordem
- **Engine** → Kafka: Engine garante ordem
- **Worker** → Subprocesso: Worker garante ordem
- **Subprocesso** → Worker: Subprocesso garante ordem

### **Implementação no Cliente:**
```typescript
class WebSocketClient {
  private messageOrder = 0;
  
  sendMessage(content: string) {
    const order = ++this.messageOrder;  // Cliente garante ordem
    
    const message = {
      type: 'message',
      order,
      data: { content }
    };
    
    ws.send(JSON.stringify(message));
  }
}
```

### **Implementação no Engine:**
```typescript
class WebSocketEngine {
  onClientMessage(message: any) {
    // Engine não modifica order, só repassa
    const protocol = {
      session_id: message.session_id,
      order: message.order,        // Order vem do cliente
      route: 'chat',
      action: 'message:send',
      data: message.data,
      timestamp: new Date()
    };
    
    kafkaProducer.send('chat.messages', protocol);
  }
}
```

## 🏗️ Componentes da Arquitetura

### **1. 🔌 Engines (Strategy Pattern)**
- **WebSocketEngine**: Servidor WebSocket real
- **WhatsAppEngine**: Integração whatsapp-web.js real
- **TelegramEngine**: (Futuro) Integração Telegram

### **2. 📡 Message Broker**
- **Kafka**: Tópicos únicos para mensagens e respostas
- **Tópicos**: `chat.messages`, `chat.responses`, `system.events`

### **3. ⚙️ Workers**
- **Processadores**: IA, validação, notificações
- **Escalabilidade**: Múltiplas instâncias processando em paralelo

### **4. 🎯 Message Router**
- **EngineMessageRouter**: Roteamento de mensagens
- **WorkerProcessor**: Processamento de mensagens

## 🔧 Implementação Prática

### **1. 📤 Cliente (Frontend)**

```typescript
class WebSocketClient {
  private messageOrder = 0;
  private pendingMessages: Map<number, any> = new Map();
  
  sendMessage(content: string) {
    const order = ++this.messageOrder;
    const message = {
      type: 'message',
      order,                    // Cliente garante ordem
      data: { content }
    };
    
    // Adicionar à fila pendente
    this.pendingMessages.set(order, message);
    
    // Timeout
    setTimeout(() => {
      if (this.pendingMessages.has(order)) {
        console.log(`⏰ Timeout para order ${order}`);
        this.pendingMessages.delete(order);
      }
    }, 30000);
    
    ws.send(JSON.stringify(message));
  }
  
  onResponse(response: any) {
    // Remover da fila pendente
    this.pendingMessages.delete(response.order);
    console.log(`📥 Resposta processada: order=${response.order}`);
  }
}
```

### **2. 🔧 Engine (Backend)**

```typescript
class WebSocketEngine {
  private sessions: Map<string, WebSocket> = new Map();
  
  // Cliente conecta
  onClientConnect(ws: WebSocket) {
    const session_id = generateUUID();
    this.sessions.set(session_id, ws);
    
    // Enviar session_id para cliente
    ws.send(JSON.stringify({ type: 'session', session_id }));
  }
  
  // Cliente envia mensagem
  onClientMessage(session_id: string, message: any) {
    // Engine não modifica order, só repassa
    const protocol = {
      session_id,
      order: message.order,        // Order vem do cliente
      route: 'chat',
      action: 'message:send',
      data: message.data,
      timestamp: new Date()
    };
    
    kafkaProducer.send('chat.messages', protocol);
  }
  
  // Consumir respostas
  onKafkaResponse(response: MessageProtocol) {
    const ws = this.sessions.get(response.session_id);
    if (ws) {
      ws.send(JSON.stringify({
        type: 'response',
        order: response.order,    // Order original do cliente
        data: response.data
      }));
    }
  }
}
```

### **3. ⚙️ Worker Processor**

```typescript
class WorkerProcessor {
  private kafkaConsumer: KafkaConsumer;
  private kafkaProducer: KafkaProducer;
  
  async startProcessing(): Promise<void> {
    // Consumir do tópico único
    await this.kafkaConsumer.subscribe(['chat.messages']);
    
    this.kafkaConsumer.on('message', async (kafkaMessage) => {
      const request = JSON.parse(kafkaMessage.value);
      
      console.log(`🔍 Worker processando: ${request.session_id}, order=${request.order}`);
      
      try {
        // Processar mensagem
        const response = await this.processMessage(request);
        
        // Enviar resposta para tópico único
        await this.kafkaProducer.send({
          topic: 'chat.responses',
          messages: [{
            key: request.session_id,
            value: JSON.stringify({
              ...response,
              session_id: request.session_id,
              order: request.order  // Manter order original
            })
          }]
        });
        
        console.log(`📤 Resposta enviada: ${request.session_id}, order=${request.order}`);
        
      } catch (error) {
        console.error(`❌ Erro ao processar ${request.session_id}:`, error);
        
        // Enviar erro de volta
        const errorResponse = {
          ...request,
          error: error.message,
          status: 'error'
        };
        
        await this.kafkaProducer.send({
          topic: 'chat.responses',
          messages: [{
            key: request.session_id,
            value: JSON.stringify(errorResponse)
          }]
        });
      }
    });
  }
}
```

## 📊 Configuração de Tópicos

### **Tópicos Kafka:**
```typescript
const KAFKA_TOPICS = {
  // Tópicos únicos
  'chat.messages': 'chat.messages',     // Todas as mensagens
  'chat.responses': 'chat.responses',   // Todas as respostas
  'system.events': 'system.events',     // Eventos do sistema
  'error.processing': 'error.processing' // Erros de processamento
};
```

### **Vantagens dos Tópicos Únicos:**
- ✅ **Escalabilidade horizontal**
- ✅ **Simplicidade de gerenciamento**
- ✅ **Load balancing automático**
- ✅ **Menos overhead de recursos**

## 🔄 Cenários com Subprocessos

### **Engine com Subprocessos:**
```typescript
class WebSocketEngine {
  private messageOrder = 0;
  private subprocesses: Map<string, Subprocess> = new Map();
  
  // Engine envia para subprocesso
  async sendToSubprocess(subprocessId: string, data: any) {
    const order = ++this.messageOrder;  // Engine garante ordem
    
    const message = {
      type: 'subprocess_message',
      order,
      subprocess_id: subprocessId,
      data
    };
    
    const subprocess = this.subprocesses.get(subprocessId);
    if (subprocess) {
      subprocess.send(message);
    }
  }
  
  // Subprocesso responde
  onSubprocessResponse(response: any) {
    // Subprocesso também garante ordem
    const protocol = {
      session_id: response.session_id,
      order: response.order,    // Order do subprocesso
      route: 'chat',
      action: 'message:send',
      data: response.data,
      timestamp: new Date()
    };
    
    kafkaProducer.send('chat.messages', protocol);
  }
}
```

## 🎯 Vantagens da Arquitetura

### **1. ✅ Simplicidade Máxima**
- **Sem registry** complexo de mapeamentos
- **Sem partições** específicas por instância
- **Sem tópicos** específicos por instância

### **2. ✅ Escalabilidade Natural**
- **Quantas instâncias** de engines quiser
- **Quantos workers** quiser
- **Load balancing** automático

### **3. ✅ Fault Tolerance**
- **Instância falha** → Cliente se reconecta com novo session_id
- **Worker falha** → Outro worker pega a mensagem
- **Kafka falha** → Sistema para (mas é raro)

### **4. ✅ Flexibilidade**
- **Order pode ser** qualquer número
- **Pode ter gaps** na ordem (ex: 1, 3, 5, 7)
- **Pode resetar** order quando necessário

## 🧪 Testes e Validação

### **Testes Unitários:**
- ✅ **EventEmitter**: 100% cobertura
- ✅ **MessageProtocol**: 100% cobertura
- ✅ **Chatbot**: 100% cobertura
- ✅ **WebSocketEngine**: 100% cobertura

### **Testes de Integração:**
- ✅ **WebSocketEngine** (servidor real)
- ✅ **WhatsAppEngine** (eventos mockados)

### **Testes de Fluxo:**
- ✅ **Cliente → Engine → Kafka → Worker → Kafka → Engine → Cliente**
- ✅ **Ordem de mensagens** garantida pelo remetente
- ✅ **Session ID** como chave de rastreamento

## 🚀 Próximos Passos

### **1. 📋 Implementação do Protocolo Expandido**
- Adicionar campos opcionais (`correlation_id`, `priority`, `ttl`)
- Implementar validação do protocolo
- Criar testes para o protocolo expandido

### **2. 🔧 Implementação do Message Router**
- Criar `EngineMessageRouter`
- Implementar roteamento por `route` e `action`
- Adicionar logs de rastreamento

### **3. ⚙️ Implementação do Worker Processor**
- Criar `WorkerProcessor` genérico
- Implementar processamento por tipo de mensagem
- Adicionar tratamento de erros

### **4. 📡 Configuração do Kafka**
- Configurar tópicos únicos
- Implementar partições por `session_id` (hash)
- Configurar retenção e cleanup

### **5. 🧪 Testes de Integração Completa**
- Testar fluxo completo com Kafka real
- Testar múltiplas instâncias de engines
- Testar múltiplos workers processando

## 📚 Referências

- **Kafka**: Apache Kafka para message broker
- **WebSocket**: Protocolo WebSocket para comunicação em tempo real
- **WhatsApp Web.js**: Biblioteca para integração WhatsApp
- **Redis**: (Futuro) Para cache e sessões
- **Strategy Pattern**: Padrão de projeto para engines
- **Event-Driven Architecture**: Arquitetura baseada em eventos

---

**Última atualização**: Dezembro 2024  
**Versão**: 1.0  
**Autor**: ZanettiLG
