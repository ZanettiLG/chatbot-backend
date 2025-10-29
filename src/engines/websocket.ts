import { EventEmitter } from '../types/events';
import { 
  MessageEngine, 
  MessageProtocol, 
  WebSocketMessageData, 
  MessageProtocolBuilder 
} from '../types/message-protocol';
import * as WebSocket from 'ws';
import * as http from 'http';

export class WebSocketEngine implements MessageEngine {
  private _server: http.Server | null = null;
  private _wss: WebSocket.Server | null = null;
  private isInitialized: boolean = false;
  private eventEmitter: EventEmitter;
  private config: any;
  private clients: Map<string, WebSocket> = new Map();

  constructor() {
    this.eventEmitter = new EventEmitter();
  }

  public async initialize(config: any): Promise<void> {
    if (this.isInitialized) {
      console.warn('WebSocket engine já foi inicializado');
      return;
    }

    this.config = config;
    console.log(
      `🔌 WebSocket engine inicializando em ${config.host}:${config.port}`
    );

    try {
      // Criar servidor HTTP
      this._server = http.createServer();
      
      // Criar servidor WebSocket
      this._wss = new WebSocket.Server({ 
        server: this._server,
        path: '/ws'
      });

      // Configurar eventos do WebSocket
      this.setupWebSocketEvents();

      // Iniciar servidor
      await new Promise<void>((resolve, reject) => {
        this._server!.listen(config.port, config.host, (error?: Error) => {
          if (error) {
            reject(error);
          } else {
            resolve();
          }
        });
      });

      this.isInitialized = true;
      console.log('✅ WebSocket engine inicializado com sucesso');
      
      // Emitir evento de inicialização usando protocolo
      const protocol = MessageProtocolBuilder.createSystemMessage(
        'connection:open',
        { engine: 'websocket', host: config.host, port: config.port }
      );
      this.eventEmitter.emit('protocol:message', protocol);
      
      // Emitir também evento específico do WebSocket para compatibilidade
      this.eventEmitter.emit('websocket:server:ready', { host: config.host, port: config.port });

    } catch (error) {
      console.error('❌ Erro ao inicializar WebSocket engine:', error);
      throw error;
    }
  }

  public async close(): Promise<void> {
    if (!this.isInitialized) {
      console.warn('WebSocket engine não foi inicializado');
      return;
    }

    console.log('🔌 WebSocket engine fechando...');
    this.isInitialized = false;

    try {
      // Fechar todas as conexões WebSocket
      this.clients.forEach((client, clientId) => {
        client.close();
        this.clients.delete(clientId);
      });

      // Fechar servidor WebSocket
      if (this._wss) {
        this._wss.close();
        this._wss = null;
      }

      // Fechar servidor HTTP
      if (this._server) {
        await new Promise<void>((resolve) => {
          this._server!.close(() => resolve());
        });
        this._server = null;
      }

      // Emitir eventos de fechamento
      const protocol = MessageProtocolBuilder.createSystemMessage(
        'connection:close',
        { engine: 'websocket', status: 'closed' }
      );
      this.eventEmitter.emit('protocol:message', protocol);
      
      // Emitir também evento específico do WebSocket para compatibilidade
      this.eventEmitter.emit('websocket:server:closed', {});
      
      console.log('✅ WebSocket engine fechado');
    } catch (error) {
      console.error('❌ Erro ao fechar WebSocket engine:', error);
      throw error;
    }
  }

  public isReady(): boolean {
    return this.isInitialized;
  }

  private setupWebSocketEvents(): void {
    if (!this._wss) return;

    this._wss.on('connection', (ws: WebSocket, req) => {
      const clientId = `client_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      this.clients.set(clientId, ws);

      console.log(`🔌 Cliente WebSocket conectado: ${clientId}`);
      
      // Emitir evento de usuário entrando
      const joinProtocol = MessageProtocolBuilder.create(
        'system',
        'user:join',
        { userId: clientId, username: `User_${clientId}` },
        'websocket'
      );
      this.eventEmitter.emit('protocol:message', joinProtocol);
      this.eventEmitter.emit('websocket:user:join', { userId: clientId, username: `User_${clientId}` });

      // Configurar eventos do cliente
      ws.on('message', (data: WebSocket.Data) => {
        try {
          const message = JSON.parse(data.toString());
          
          if (message.type === 'message') {
            const websocketData: WebSocketMessageData = {
              userId: clientId,
              username: `User_${clientId}`,
              content: message.data.content || message.content,
              type: message.data.type || 'text',
              metadata: message.data.metadata
            };

            const protocol = MessageProtocolBuilder.fromWebSocket(websocketData);
            
            console.log(`📨 WebSocket recebido de ${clientId}: ${websocketData.content}`);
            this.eventEmitter.emit('protocol:message', protocol);
            this.eventEmitter.emit('websocket:message', websocketData);
          }
        } catch (error) {
          console.error('❌ Erro ao processar mensagem WebSocket:', error);
        }
      });

      ws.on('close', () => {
        console.log(`🔌 Cliente WebSocket desconectado: ${clientId}`);
        this.clients.delete(clientId);
        
        // Emitir evento de usuário saindo
        const leaveProtocol = MessageProtocolBuilder.create(
          'system',
          'user:leave',
          { userId: clientId, username: `User_${clientId}` },
          'websocket'
        );
        this.eventEmitter.emit('protocol:message', leaveProtocol);
        this.eventEmitter.emit('websocket:user:leave', { userId: clientId, username: `User_${clientId}` });
      });

      ws.on('error', (error) => {
        console.error(`❌ Erro no cliente WebSocket ${clientId}:`, error);
      });
    });
  }

  public async sendMessage(protocol: MessageProtocol): Promise<void> {
    if (!this.isReady()) {
      throw new Error('WebSocket engine não está pronto');
    }

    try {
      const { data } = protocol;
      
      // Enviar mensagem para todos os clientes conectados
      const message = JSON.stringify({
        type: 'message',
        data: data,
        timestamp: new Date().toISOString()
      });

      this.clients.forEach((client, clientId) => {
        if (client.readyState === WebSocket.OPEN) {
          client.send(message);
          console.log(`📤 WebSocket enviado para cliente ${clientId}: ${data.content}`);
        }
      });
      
      // Emitir confirmação de envio
      const confirmationProtocol = MessageProtocolBuilder.create(
        'chat',
        'message:send',
        { ...data, status: 'sent' },
        'websocket'
      );
      this.eventEmitter.emit('protocol:message', confirmationProtocol);

    } catch (error) {
      console.error('❌ Erro ao enviar mensagem WebSocket:', error);
      
      const errorProtocol = MessageProtocolBuilder.createSystemMessage(
        'error:occurred',
        { engine: 'websocket', error: (error as Error).message }
      );
      this.eventEmitter.emit('protocol:message', errorProtocol);
      
      throw error;
    }
  }

  public onMessage(callback: (protocol: MessageProtocol) => void): string {
    return this.eventEmitter.subscribe('protocol:message', callback);
  }

  public removeListener(subscriptionId: string): boolean {
    return this.eventEmitter.unsubscribe(subscriptionId);
  }

  public removeAllListeners(): void {
    this.eventEmitter.removeAllListeners();
  }

  // Métodos específicos do WebSocket (mantidos para compatibilidade)
  public onMessageReceived(callback: (data: WebSocketMessageData) => void): string {
    return this.eventEmitter.subscribe('websocket:message', callback);
  }

  public onUserJoin(callback: (data: { userId: string; username: string }) => void): string {
    return this.eventEmitter.subscribe('websocket:user:join', callback);
  }

  public onUserLeave(callback: (data: { userId: string; username: string }) => void): string {
    return this.eventEmitter.subscribe('websocket:user:leave', callback);
  }

  public onServerReady(callback: (data: { host: string; port: number }) => void): string {
    return this.eventEmitter.subscribe('websocket:server:ready', callback);
  }

  public onServerClosed(callback: () => void): string {
    return this.eventEmitter.subscribe('websocket:server:closed', callback);
  }

  // Método para simular recebimento de mensagem (para testes)
  public simulateMessage(message: Omit<WebSocketMessageData, 'userId' | 'username'>): void {
    const websocketData: WebSocketMessageData = {
      ...message,
      userId: `user_${Date.now()}`,
      username: 'TestUser',
    };

    const protocol = MessageProtocolBuilder.fromWebSocket(websocketData);
    
    console.log(`📨 WebSocket recebido: ${websocketData.content} de ${websocketData.username}`);
    this.eventEmitter.emit('protocol:message', protocol);
    
    // Emitir também evento específico para compatibilidade
    this.eventEmitter.emit('websocket:message', websocketData);
  }

  // Método para enviar mensagem específica do WebSocket
  public sendWebSocketMessage(data: WebSocketMessageData): void {
    const protocol = MessageProtocolBuilder.fromWebSocket(data);
    this.sendMessage(protocol);
  }

  // Método para simular usuário entrando
  public simulateUserJoin(userId: string, username: string): void {
    const protocol = MessageProtocolBuilder.create(
      'system',
      'user:join',
      { userId, username },
      'websocket'
    );
    
    this.eventEmitter.emit('protocol:message', protocol);
    this.eventEmitter.emit('websocket:user:join', { userId, username });
  }

  // Método para simular usuário saindo
  public simulateUserLeave(userId: string, username: string): void {
    const protocol = MessageProtocolBuilder.create(
      'system',
      'user:leave',
      { userId, username },
      'websocket'
    );
    
    this.eventEmitter.emit('protocol:message', protocol);
    this.eventEmitter.emit('websocket:user:leave', { userId, username });
  }
}