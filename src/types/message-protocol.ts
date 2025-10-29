// Protocolo de mensagens padronizado para comunicação entre engines
export interface MessageProtocol {
  route: string;
  action: string;
  data: any;
  timestamp: Date;
  id: string;
  source: 'websocket' | 'whatsapp' | 'system';
}

// Tipos específicos para diferentes engines
export interface WhatsAppMessageData {
  from: string;
  to: string;
  body: string;
  type: 'text' | 'image' | 'audio' | 'video' | 'document';
  mediaUrl?: string;
  contactName?: string;
  isGroup: boolean;
  groupId?: string | undefined;
}

export interface WebSocketMessageData {
  userId: string;
  username: string;
  content: string;
  type: 'text' | 'image' | 'file' | 'system';
  room?: string;
  metadata?: Record<string, any>;
}

// Actions disponíveis no protocolo
export type MessageAction = 
  | 'message:send'
  | 'message:received'
  | 'user:join'
  | 'user:leave'
  | 'connection:open'
  | 'connection:close'
  | 'error:occurred'
  | 'status:update';

// Routes disponíveis
export type MessageRoute = 
  | 'chat'
  | 'system'
  | 'notification'
  | 'command';

// Interface comum para todas as engines
export interface MessageEngine {
  initialize(config: any): Promise<void>;
  close(): Promise<void>;
  isReady(): boolean;
  sendMessage(protocol: MessageProtocol): Promise<void>;
  onMessage(callback: (protocol: MessageProtocol) => void): string;
  removeListener(subscriptionId: string): boolean;
  removeAllListeners(): void;
}

// Factory para criar engines
export class EngineFactory {
  static createEngine(type: 'websocket' | 'whatsapp', config: any): MessageEngine {
    // Importação dinâmica para evitar dependências circulares
    switch (type) {
      case 'websocket':
        // eslint-disable-next-line @typescript-eslint/no-var-requires
        const { WebSocketEngine } = require('../engines/websocket');
        return new WebSocketEngine();
      case 'whatsapp':
        // eslint-disable-next-line @typescript-eslint/no-var-requires
        const { WhatsAppEngine } = require('../engines/whatsapp');
        return new WhatsAppEngine();
      default:
        throw new Error(`Engine type ${type} not supported`);
    }
  }
}

// Utility para criar mensagens do protocolo
export class MessageProtocolBuilder {
  static create(
    route: MessageRoute,
    action: MessageAction,
    data: any,
    source: MessageProtocol['source'] = 'system'
  ): MessageProtocol {
    return {
      id: `msg_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      route,
      action,
      data,
      timestamp: new Date(),
      source,
    };
  }

  static fromWhatsApp(whatsappData: WhatsAppMessageData): MessageProtocol {
    return this.create('chat', 'message:received', whatsappData, 'whatsapp');
  }

  static fromWebSocket(websocketData: WebSocketMessageData): MessageProtocol {
    return this.create('chat', 'message:received', websocketData, 'websocket');
  }

  static createSystemMessage(action: MessageAction, data: any): MessageProtocol {
    return this.create('system', action, data, 'system');
  }
}
