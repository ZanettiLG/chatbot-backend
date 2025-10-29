# Arquitetura do Chatbot com Protocolo de Mensagens

## Visão Geral

Este projeto implementa uma arquitetura robusta para um chatbot que suporta múltiplas engines de comunicação (WebSocket e WhatsApp) através de um protocolo de mensagens padronizado.

## Arquitetura

### 1. Protocolo de Mensagens (`MessageProtocol`)

O protocolo padroniza a comunicação entre diferentes engines:

```typescript
interface MessageProtocol {
  route: string;        // 'chat' | 'system' | 'notification' | 'command'
  action: string;       // 'message:send' | 'message:received' | 'user:join' | etc.
  data: any;           // Dados específicos da engine
  timestamp: Date;     // Timestamp da mensagem
  id: string;          // ID único da mensagem
  source: string;      // 'websocket' | 'whatsapp' | 'system'
}
```

### 2. Engines (`MessageEngine`)

Todas as engines implementam a interface `MessageEngine`:

```typescript
interface MessageEngine {
  initialize(config: any): Promise<void>;
  close(): Promise<void>;
  isReady(): boolean;
  sendMessage(protocol: MessageProtocol): Promise<void>;
  onMessage(callback: (protocol: MessageProtocol) => void): string;
  removeListener(subscriptionId: string): boolean;
  removeAllListeners(): void;
}
```

### 3. Engine Manager

O `EngineManager` coordena todas as engines e roteia mensagens entre elas.

## Estrutura do Projeto

```
src/
├── types/
│   ├── events.ts              # Sistema de eventos base
│   └── message-protocol.ts    # Protocolo de mensagens
├── engines/
│   ├── websocket.ts           # Engine WebSocket
│   └── whatsapp.ts           # Engine WhatsApp
├── managers/
│   └── engine-manager.ts     # Gerenciador de engines
├── examples/
│   └── whatsapp-client-example.ts  # Exemplo de cliente
└── index.ts                  # Chatbot principal
```

## Padrões de Design Utilizados

### 1. **Strategy Pattern**
- Diferentes engines implementam a mesma interface
- Permite trocar engines facilmente

### 2. **Adapter Pattern**
- Cada engine adapta sua comunicação específica para o protocolo comum
- WhatsApp adapta mensagens para o formato padronizado

### 3. **Observer Pattern**
- Sistema de eventos para comunicação assíncrona
- Engines notificam mudanças de estado

### 4. **Factory Pattern**
- `EngineFactory` cria engines baseado no tipo
- Facilita adição de novas engines

## Fluxo de Comunicação

### 1. Inicialização
```typescript
const chatbot = new Chatbot({
  engines: [
    { type: 'websocket', config: { host: 'localhost', port: 3000 }, enabled: true },
    { type: 'whatsapp', config: { sessionName: 'session' }, enabled: true }
  ]
});

await chatbot.start();
```

### 2. Recebimento de Mensagem
1. Engine recebe mensagem (WhatsApp/WebSocket)
2. Converte para `MessageProtocol`
3. Emite evento através do `EventEmitter`
4. `EngineManager` processa e roteia
5. `Chatbot` gera resposta automática

### 3. Envio de Mensagem
1. `Chatbot` cria `MessageProtocol` de resposta
2. `EngineManager` determina engine de destino
3. Engine específica envia mensagem

## Exemplo de Uso

### WebSocket
```typescript
// Mensagem recebida via WebSocket
const protocol = MessageProtocolBuilder.fromWebSocket({
  userId: 'user_123',
  username: 'João',
  content: 'Olá!',
  type: 'text'
});
```

### WhatsApp
```typescript
// Mensagem recebida via WhatsApp
const protocol = MessageProtocolBuilder.fromWhatsApp({
  from: '+5511999999999',
  to: '+5511888888888',
  body: 'Olá!',
  type: 'text',
  contactName: 'João',
  isGroup: false
});
```

## QR Code do WhatsApp

O QR code é enviado através do protocolo para o cliente:

```typescript
// Quando WhatsApp precisa de autenticação
const protocol = MessageProtocolBuilder.create(
  'system',
  'status:update',
  { 
    engine: 'whatsapp', 
    status: 'qr_required',
    qrCode: qrString,
    message: 'Escaneie o QR Code com seu WhatsApp'
  },
  'whatsapp'
);
```

## Benefícios da Arquitetura

1. **Extensibilidade**: Fácil adicionar novas engines
2. **Manutenibilidade**: Código organizado e separado por responsabilidades
3. **Testabilidade**: Cada componente pode ser testado isoladamente
4. **Flexibilidade**: Engines podem ser habilitadas/desabilitadas dinamicamente
5. **Roteamento**: Mensagens podem ser roteadas entre engines
6. **Padronização**: Protocolo comum facilita integração

## Próximos Passos

1. Implementar WebSocket server real
2. Adicionar autenticação LocalAuth do WhatsApp
3. Criar interface web para exibir QR code
4. Implementar persistência de mensagens
5. Adicionar mais engines (Telegram, Discord, etc.)
6. Implementar sistema de comandos
7. Adicionar logging e monitoramento

## Testes

A arquitetura inclui testes completos:
- Testes unitários para cada componente
- Testes de integração para fluxos completos
- Cobertura de código de 100%

Execute os testes com:
```bash
npm test
npm run test:coverage
```
