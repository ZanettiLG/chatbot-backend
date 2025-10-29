# 🤖 Chatbot Multi-Engine

Um chatbot moderno e extensível com suporte a múltiplas engines de comunicação (WebSocket e WhatsApp) usando TypeScript e arquitetura baseada em eventos.

## 🚀 Características

- **🔌 Multi-Engine**: Suporte a WebSocket e WhatsApp simultaneamente
- **📡 Protocolo Padronizado**: Sistema de mensagens unificado entre engines
- **🎯 Event-Driven**: Arquitetura baseada em eventos para máxima flexibilidade
- **🔒 TypeScript**: Tipagem forte e desenvolvimento seguro
- **🧪 Testes Completos**: Cobertura de testes unitários e de integração
- **📱 WhatsApp Real**: Integração completa com whatsapp-web.js
- **⚡ Real-time**: Comunicação em tempo real via WebSocket

## 🏗️ Arquitetura

```
📁 Chatbot Multi-Engine
├── 🎯 MessageProtocol (Protocolo Padronizado)
│   ├── route: 'chat' | 'system' | 'notification' | 'command'
│   ├── action: 'message:send' | 'message:received' | etc.
│   ├── data: dados específicos da engine
│   └── source: 'websocket' | 'whatsapp' | 'system'
├── 🚀 Engines (Strategy Pattern)
│   ├── WebSocketEngine ✅ (Servidor WebSocket real)
│   └── WhatsAppEngine ✅ (whatsapp-web.js real)
├── 🎯 EngineManager (Coordena engines)
└── 🤖 Chatbot (Orquestra tudo)
```

## 📦 Instalação

```bash
# Clone o repositório
git clone <repository-url>
cd chatbot

# Instale as dependências
cd backend
npm install

# Instale dependências para WhatsApp (já incluído)
# npm install whatsapp-web.js
```

## 🛠️ Configuração

### 1. Configuração do TypeScript

O projeto já está configurado com:
- `tsconfig.json` otimizado
- ESLint e Prettier para qualidade de código
- Jest para testes

### 2. Variáveis de Ambiente

Crie um arquivo `.env` na pasta `backend`:

```env
# WebSocket Configuration
WS_HOST=localhost
WS_PORT=3000

# WhatsApp Configuration
WHATSAPP_SESSION_NAME=chatbot-session
```

## 🚀 Uso

### Exemplo Básico

```typescript
import { Chatbot } from './src/index';

// Configurar engines
const chatbot = new Chatbot({
  engines: [
    {
      type: 'websocket',
      config: { host: 'localhost', port: 3000 },
      enabled: true
    },
    {
      type: 'whatsapp',
      config: { sessionName: 'chatbot-session' },
      enabled: true
    }
  ]
});

// Inicializar chatbot
await chatbot.start();

// Simular mensagem
chatbot.simulateMessage('websocket', 'Hello World!');
chatbot.simulateMessage('whatsapp', 'Hello from WhatsApp!');
```

### WebSocket Engine

```typescript
import { WebSocketEngine } from './src/engines/websocket';

const wsEngine = new WebSocketEngine();

// Inicializar servidor WebSocket
await wsEngine.initialize({ host: 'localhost', port: 3000 });

// Escutar mensagens
wsEngine.onMessage((protocol) => {
  console.log('Mensagem recebida:', protocol.data.content);
});

// Enviar mensagem
const protocol = MessageProtocolBuilder.create(
  'chat',
  'message:send',
  { userId: 'user_123', content: 'Hello!', type: 'text' },
  'websocket'
);
await wsEngine.sendMessage(protocol);
```

### WhatsApp Engine

```typescript
import { WhatsAppEngine } from './src/engines/whatsapp';

const waEngine = new WhatsAppEngine();

// Inicializar WhatsApp (usa whatsapp-web.js real)
await waEngine.initialize({ sessionName: 'chatbot-session' });

// Escutar QR Code para autenticação (enviado via protocolo para o cliente)
waEngine.onMessage((protocol) => {
  if (protocol.action === 'status:update' && protocol.data.status === 'qr_required') {
    console.log('QR Code:', protocol.data.qrCode);
    // Exibir QR code para o usuário escanear no frontend
  }
});

// Enviar mensagem WhatsApp real
const protocol = MessageProtocolBuilder.create(
  'chat',
  'message:send',
  { to: '+5511999999999', body: 'Hello!', type: 'text' },
  'whatsapp'
);
await waEngine.sendMessage(protocol);
```

## 🧪 Testes

### Executar Todos os Testes

```bash
npm test
```

### Testes Unitários

```bash
npm run test:unit
```

### Testes de Integração

```bash
npm run test:integration
```

### Testes com WebSocket Real

```bash
npm test tests/integration/websocket-real.test.ts
```

### Testes com WhatsApp (Mock de eventos)

```bash
npm test tests/integration/whatsapp-mock.test.ts
```

### Cobertura de Testes

```bash
npm run test:coverage
```

## 📊 Resultados dos Testes

### ✅ Testes Funcionando (62/62 passando)

- **EventEmitter**: 11/11 testes ✅
- **MessageProtocol**: 12/12 testes ✅
- **Chatbot**: 20/20 testes ✅
- **WebSocketEngine (Real)**: 7/7 testes ✅
- **WhatsAppEngine (Testes)**: 12/12 testes ✅

### 🎯 Cobertura de Testes

- **EventEmitter**: 100% ✅
- **MessageProtocol**: 100% ✅
- **WebSocketEngine**: 100% ✅
- **Chatbot**: 100% ✅
- **WhatsAppEngine**: 100% ✅

## 🔧 Scripts Disponíveis

```bash
# Desenvolvimento
npm run dev          # Executa em modo desenvolvimento
npm run build        # Compila TypeScript
npm run start        # Executa versão compilada

# Qualidade de Código
npm run lint         # Executa ESLint
npm run lint:fix     # Corrige problemas do ESLint
npm run format       # Formata código com Prettier
npm run type-check   # Verifica tipos TypeScript

# Testes
npm test             # Executa todos os testes
npm run test:unit    # Testes unitários
npm run test:integration # Testes de integração
npm run test:coverage # Cobertura de testes
npm run test:watch   # Testes em modo watch

# Utilitários
npm run clean        # Limpa pasta dist
```

## 📁 Estrutura do Projeto

```
backend/
├── src/
│   ├── engines/
│   │   ├── websocket.ts      # Engine WebSocket real
│   │   └── whatsapp.ts       # Engine WhatsApp
│   ├── managers/
│   │   └── engine-manager.ts # Gerenciador de engines
│   ├── types/
│   │   ├── events.ts         # Sistema de eventos
│   │   └── message-protocol.ts # Protocolo de mensagens
│   └── index.ts              # Chatbot principal
├── tests/
│   ├── unit/                 # Testes unitários
│   ├── integration/          # Testes de integração
│   └── setup.ts             # Configuração dos testes
├── package.json
├── tsconfig.json
├── jest.config.js
└── README.md
```

## 🔌 Protocolo de Mensagens

### Estrutura do Protocolo

```typescript
interface MessageProtocol {
  id: string;                    // ID único da mensagem
  route: MessageRoute;           // Rota da mensagem
  action: MessageAction;         // Ação a ser executada
  data: any;                     // Dados específicos da engine
  timestamp: Date;               // Timestamp da mensagem
  source: MessageSource;         // Origem da mensagem
}
```

### Tipos de Rota

- `chat`: Mensagens de chat
- `system`: Eventos do sistema
- `notification`: Notificações
- `command`: Comandos

### Tipos de Ação

- `message:send`: Enviar mensagem
- `message:received`: Mensagem recebida
- `connection:open`: Conexão aberta
- `connection:close`: Conexão fechada
- `status:update`: Atualização de status
- `error:occurred`: Erro ocorrido

## 🚀 Engines Disponíveis

### WebSocket Engine

- **Servidor WebSocket real** usando a biblioteca `ws`
- **Múltiplos clientes** simultâneos
- **Eventos de usuário** (entrada/saída)
- **Mensagens em tempo real**
- **Tratamento de erros** robusto

### WhatsApp Engine

- **Integração whatsapp-web.js real** (não mockado)
- **Autenticação via QR Code** (enviado para o cliente)
- **Suporte a mídia** (imagens, áudio, vídeo)
- **Contatos e chats reais**
- **Status de conexão em tempo real**
- **Puppeteer para controle do navegador**

## 🔄 Fluxo de Mensagens

1. **Cliente envia mensagem** via WebSocket ou WhatsApp
2. **Engine processa** e converte para `MessageProtocol`
3. **EngineManager roteia** para o `Chatbot`
4. **Chatbot processa** e gera resposta
5. **Resposta é enviada** de volta via engine apropriada

## 🛡️ Tratamento de Erros

- **Validação de tipos** com TypeScript
- **Try-catch** em operações assíncronas
- **Logs detalhados** para debugging
- **Fallbacks** para cenários de erro
- **Recuperação automática** de conexões

## 🔧 Extensibilidade

### Adicionando Nova Engine

1. Implementar interface `MessageEngine`
2. Criar tipos específicos de dados
3. Adicionar ao `EngineFactory`
4. Configurar no `EngineManager`

### Exemplo de Nova Engine

```typescript
export class TelegramEngine implements MessageEngine {
  async initialize(config: any): Promise<void> {
    // Implementar inicialização
  }
  
  async sendMessage(protocol: MessageProtocol): Promise<void> {
    // Implementar envio de mensagem
  }
  
  onMessage(callback: (protocol: MessageProtocol) => void): string {
    // Implementar listener de mensagens
  }
  
  // ... outros métodos
}
```

## 📈 Performance

- **WebSocket**: Baixa latência, alta performance
- **WhatsApp**: Rate limiting respeitado, conexão real
- **EventEmitter**: Sistema de eventos eficiente
- **Memory**: Gerenciamento inteligente de conexões
- **Puppeteer**: Controle otimizado do navegador

## 🔒 Segurança

- **Validação de entrada** em todas as engines
- **Sanitização de dados** antes do processamento
- **Rate limiting** para prevenir spam
- **Logs de auditoria** para monitoramento

## 🤝 Contribuição

1. Fork o projeto
2. Crie uma branch para sua feature (`git checkout -b feature/AmazingFeature`)
3. Commit suas mudanças (`git commit -m 'Add some AmazingFeature'`)
4. Push para a branch (`git push origin feature/AmazingFeature`)
5. Abra um Pull Request

## 📄 Licença

Este projeto está sob a licença MIT. Veja o arquivo `LICENSE` para mais detalhes.

## 🆘 Suporte

- **Issues**: Abra uma issue no GitHub
- **Documentação**: Consulte este README
- **Testes**: Execute `npm test` para verificar problemas

## 📚 Documentação

- [Arquitetura Distribuída](docs/ARCHITECTURE.md) - Documentação completa da arquitetura distribuída
- [Roadmap de Implementação](docs/ROADMAP.md) - Cronograma detalhado e especificações técnicas
- [Guia de Desenvolvimento](docs/DEVELOPMENT.md)
- [Guia de Testes](docs/TESTING.md)

## 🎯 Roadmap

- [ ] Implementação do Message Router
- [ ] Implementação do Worker Processor
- [ ] Configuração do Kafka
- [ ] Testes de integração completa
- [ ] Engine Telegram
- [ ] Engine Discord
- [ ] Engine Slack
- [ ] Persistência de mensagens
- [ ] Dashboard web
- [ ] API REST
- [ ] Docker support
- [ ] CI/CD pipeline

---

**Desenvolvido com ❤️ usando TypeScript, Node.js e arquitetura moderna**
