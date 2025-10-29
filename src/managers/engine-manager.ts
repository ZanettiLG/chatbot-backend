import { MessageEngine, MessageProtocol, EngineFactory } from '../types/message-protocol';
import { EventEmitter } from '../types/events';

export interface EngineConfig {
  type: 'websocket' | 'whatsapp';
  config: any;
  enabled: boolean;
}

export class EngineManager {
  private engines: Map<string, MessageEngine> = new Map();
  private eventEmitter: EventEmitter;
  private isInitialized: boolean = false;

  constructor() {
    this.eventEmitter = new EventEmitter();
  }

  public async initialize(engineConfigs: EngineConfig[]): Promise<void> {
    if (this.isInitialized) {
      console.warn('EngineManager já foi inicializado');
      return;
    }

    console.log('🚀 Inicializando EngineManager...');

    try {
      // Inicializar engines habilitadas
      for (const engineConfig of engineConfigs) {
        if (engineConfig.enabled) {
          await this.addEngine(engineConfig.type, engineConfig.config);
        }
      }

      this.isInitialized = true;
      console.log('✅ EngineManager inicializado com sucesso');

    } catch (error) {
      console.error('❌ Erro ao inicializar EngineManager:', error);
      throw error;
    }
  }

  public async addEngine(type: 'websocket' | 'whatsapp', config: any): Promise<void> {
    try {
      const engine = EngineFactory.createEngine(type, config);
      
      // Configurar listener para mensagens do protocolo
      engine.onMessage((protocol: MessageProtocol) => {
        this.handleEngineMessage(protocol);
      });

      await engine.initialize(config);
      this.engines.set(type, engine);

      console.log(`✅ Engine ${type} adicionada e inicializada`);

    } catch (error) {
      console.error(`❌ Erro ao adicionar engine ${type}:`, error);
      throw error;
    }
  }

  public async removeEngine(type: string): Promise<void> {
    const engine = this.engines.get(type);
    if (engine) {
      await engine.close();
      this.engines.delete(type);
      console.log(`✅ Engine ${type} removida`);
    }
  }

  public async close(): Promise<void> {
    console.log('🛑 Fechando EngineManager...');

    for (const [type, engine] of this.engines) {
      try {
        await engine.close();
        console.log(`✅ Engine ${type} fechada`);
      } catch (error) {
        console.error(`❌ Erro ao fechar engine ${type}:`, error);
      }
    }

    this.engines.clear();
    this.isInitialized = false;
    console.log('✅ EngineManager fechado');
  }

  public async sendMessage(protocol: MessageProtocol): Promise<void> {
    if (!this.isInitialized) {
      throw new Error('EngineManager não está inicializado');
    }

    try {
      // Determinar engine de destino baseado no source do protocolo
      const targetEngine = this.getTargetEngine(protocol);
      
      if (targetEngine) {
        await targetEngine.sendMessage(protocol);
      } else {
        console.warn(`Nenhuma engine encontrada para source: ${protocol.source}`);
      }

    } catch (error) {
      console.error('❌ Erro ao enviar mensagem:', error);
      throw error;
    }
  }

  public onMessage(callback: (protocol: MessageProtocol) => void): string {
    return this.eventEmitter.subscribe('manager:message', callback);
  }

  public removeListener(subscriptionId: string): boolean {
    return this.eventEmitter.unsubscribe(subscriptionId);
  }

  public removeAllListeners(): void {
    this.eventEmitter.removeAllListeners();
  }

  public getEngine(type: string): MessageEngine | undefined {
    return this.engines.get(type);
  }

  public getEngines(): Map<string, MessageEngine> {
    return new Map(this.engines);
  }

  public isReady(): boolean {
    return this.isInitialized && Array.from(this.engines.values()).every(engine => engine.isReady());
  }

  // Método privado para lidar com mensagens das engines
  private handleEngineMessage(protocol: MessageProtocol): void {
    console.log(`📨 Mensagem recebida de ${protocol.source}:`, {
      route: protocol.route,
      action: protocol.action,
      data: protocol.data
    });

    // Emitir mensagem para listeners do manager
    this.eventEmitter.emit('manager:message', protocol);

    // Processar mensagem baseada no tipo
    this.processMessage(protocol);
  }

  // Método privado para processar mensagens
  private processMessage(protocol: MessageProtocol): void {
    switch (protocol.action) {
      case 'message:received':
        this.handleMessageReceived(protocol);
        break;
      case 'message:send':
        this.handleMessageSent(protocol);
        break;
      case 'user:join':
        this.handleUserJoin(protocol);
        break;
      case 'user:leave':
        this.handleUserLeave(protocol);
        break;
      case 'connection:open':
        this.handleConnectionOpen(protocol);
        break;
      case 'connection:close':
        this.handleConnectionClose(protocol);
        break;
      case 'error:occurred':
        this.handleError(protocol);
        break;
      case 'status:update':
        this.handleStatusUpdate(protocol);
        break;
      default:
        console.log(`Ação não reconhecida: ${protocol.action}`);
    }
  }

  private handleMessageReceived(protocol: MessageProtocol): void {
    console.log(`💬 Nova mensagem de ${protocol.source}:`, protocol.data);
    
    // Aqui você pode implementar lógica de roteamento entre engines
    // Por exemplo, reenviar mensagem do WhatsApp para WebSocket
    this.routeMessage(protocol);
  }

  private handleMessageSent(protocol: MessageProtocol): void {
    console.log(`✅ Mensagem enviada via ${protocol.source}`);
  }

  private handleUserJoin(protocol: MessageProtocol): void {
    console.log(`👋 Usuário entrou via ${protocol.source}:`, protocol.data);
  }

  private handleUserLeave(protocol: MessageProtocol): void {
    console.log(`👋 Usuário saiu via ${protocol.source}:`, protocol.data);
  }

  private handleConnectionOpen(protocol: MessageProtocol): void {
    console.log(`🔌 Conexão aberta em ${protocol.source}:`, protocol.data);
  }

  private handleConnectionClose(protocol: MessageProtocol): void {
    console.log(`🔌 Conexão fechada em ${protocol.source}:`, protocol.data);
  }

  private handleError(protocol: MessageProtocol): void {
    console.error(`❌ Erro em ${protocol.source}:`, protocol.data);
  }

  private handleStatusUpdate(protocol: MessageProtocol): void {
    console.log(`📊 Status atualizado em ${protocol.source}:`, protocol.data);
  }

  // Método para rotear mensagens entre engines
  private routeMessage(protocol: MessageProtocol): void {
    // Exemplo: reenviar mensagem do WhatsApp para WebSocket
    if (protocol.source === 'whatsapp') {
      const websocketEngine = this.engines.get('websocket');
      if (websocketEngine && websocketEngine.isReady()) {
        // Converter mensagem do WhatsApp para formato WebSocket
        const websocketData = {
          userId: protocol.data.from,
          username: protocol.data.contactName || 'WhatsApp User',
          content: protocol.data.body,
          type: protocol.data.type,
          metadata: {
            originalSource: 'whatsapp',
            mediaUrl: protocol.data.mediaUrl
          }
        };

        const websocketProtocol = {
          ...protocol,
          source: 'websocket' as const,
          data: websocketData
        };

        websocketEngine.sendMessage(websocketProtocol);
      }
    }
  }

  private getTargetEngine(protocol: MessageProtocol): MessageEngine | undefined {
    // Lógica para determinar qual engine deve receber a mensagem
    switch (protocol.source) {
      case 'websocket':
        return this.engines.get('websocket');
      case 'whatsapp':
        return this.engines.get('whatsapp');
      case 'system':
        // Para mensagens do sistema, pode enviar para todas as engines
        return this.engines.values().next().value;
      default:
        return undefined;
    }
  }
}
