import { EngineManager, EngineConfig } from './managers/engine-manager';
import { MessageProtocol, MessageProtocolBuilder } from './types/message-protocol';

interface ChatbotConfig {
  engines: EngineConfig[];
}

class Chatbot {
  private config: ChatbotConfig;
  private engineManager: EngineManager;

  constructor(config: ChatbotConfig) {
    this.config = config;
    this.engineManager = new EngineManager();
    this.setupEventListeners();
  }

  private setupEventListeners(): void {
    // Listener para mensagens do protocolo
    this.engineManager.onMessage((protocol: MessageProtocol) => {
      this.handleProtocolMessage(protocol);
    });
  }

  private handleProtocolMessage(protocol: MessageProtocol): void {
    console.log(`📨 Processando mensagem: ${protocol.action} de ${protocol.source}`);

    switch (protocol.action) {
      case 'message:received':
        this.handleMessageReceived(protocol);
        break;
      case 'connection:open':
        console.log(`🎉 ${protocol.source} conectado!`);
        break;
      case 'connection:close':
        console.log(`🔴 ${protocol.source} desconectado!`);
        break;
      case 'error:occurred':
        console.error(`❌ Erro em ${protocol.source}:`, protocol.data);
        break;
      default:
        console.log(`📊 Evento ${protocol.action} de ${protocol.source}`);
    }
  }

  private handleMessageReceived(protocol: MessageProtocol): void {
    const { data, source } = protocol;
    
    console.log(`💬 Nova mensagem de ${source}:`, data);

    // Gerar resposta automática
    setTimeout(() => {
      this.generateResponse(protocol);
    }, 1000);
  }

  private generateResponse(originalProtocol: MessageProtocol): void {
    const { data, source } = originalProtocol;
    
    let responseContent: string;
    let responseData: any;

    // Gerar resposta baseada na fonte
    if (source === 'whatsapp') {
      responseContent = this.generateWhatsAppResponse(data.body);
      responseData = {
        to: data.from,
        body: responseContent,
        type: 'text'
      };
    } else if (source === 'websocket') {
      responseContent = this.generateWebSocketResponse(data.content);
      responseData = {
        userId: data.userId,
        username: data.username,
        content: responseContent,
        type: 'text'
      };
    } else {
      responseContent = 'Resposta automática do sistema';
      responseData = { message: responseContent };
    }

    // Criar protocolo de resposta
    const responseProtocol = MessageProtocolBuilder.create(
      'chat',
      'message:send',
      responseData,
      source
    );

    // Enviar resposta
    this.engineManager.sendMessage(responseProtocol);
  }

  private generateWhatsAppResponse(message: string): string {
    const responses = [
      'Olá! Como posso ajudá-lo hoje?',
      'Interessante! Conte-me mais sobre isso.',
      'Entendo perfeitamente o que você quer dizer.',
      'Isso é muito interessante!',
      'Você tem razão sobre isso.',
      'Que legal! Continue falando.',
      'Posso ajudá-lo com mais alguma coisa?',
      'Obrigado pela sua mensagem!',
    ];

    return responses[Math.floor(Math.random() * responses.length)] || 'Desculpe, não entendi.';
  }

  private generateWebSocketResponse(message: string): string {
    const responses = [
      'Interessante! Conte-me mais sobre isso.',
      'Entendo perfeitamente o que você quer dizer.',
      'Isso é muito interessante!',
      'Você tem razão sobre isso.',
      'Que legal! Continue falando.',
    ];

    return responses[Math.floor(Math.random() * responses.length)] || 'Desculpe, não entendi.';
  }

  public async start(): Promise<void> {
    console.log('🚀 Chatbot iniciando...');
    
    try {
      await this.engineManager.initialize(this.config.engines);
      console.log('✅ Chatbot iniciado com sucesso!');
    } catch (error) {
      console.error('❌ Erro ao iniciar chatbot:', error);
      throw error;
    }
  }

  public async stop(): Promise<void> {
    console.log('🛑 Chatbot parando...');
    
    try {
      await this.engineManager.close();
      console.log('✅ Chatbot parado com sucesso!');
    } catch (error) {
      console.error('❌ Erro ao parar chatbot:', error);
      throw error;
    }
  }

  // Método para simular mensagem (para testes)
  public simulateMessage(source: 'websocket' | 'whatsapp', content: string, additionalData: any = {}): void {
    let protocol: MessageProtocol;

    if (source === 'whatsapp') {
      protocol = MessageProtocolBuilder.create(
        'chat',
        'message:received',
        {
          from: '+5511999999999',
          to: '+5511888888888',
          body: content,
          type: 'text',
          contactName: 'Test User',
          isGroup: false,
          ...additionalData
        },
        'whatsapp'
      );
    } else {
      protocol = MessageProtocolBuilder.create(
        'chat',
        'message:received',
        {
          userId: 'user_123',
          username: 'TestUser',
          content: content,
          type: 'text',
          ...additionalData
        },
        'websocket'
      );
    }

    this.handleProtocolMessage(protocol);
  }

  public isReady(): boolean {
    return this.engineManager.isReady();
  }
}

// Exemplo de uso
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
      enabled: false // Desabilitado por enquanto
    }
  ]
});

// Iniciar chatbot
chatbot.start().catch(console.error);

// Simular algumas mensagens após 2 segundos
setTimeout(() => {
  console.log('\n--- Simulando mensagens ---');
  chatbot.simulateMessage('websocket', 'Olá! Como você está?');
}, 2000);

setTimeout(() => {
  chatbot.simulateMessage('whatsapp', 'Oi! Você pode me ajudar?');
}, 4000);

setTimeout(() => {
  chatbot.simulateMessage('websocket', 'Obrigado pela ajuda!');
}, 6000);

export { Chatbot, ChatbotConfig };