import { 
  MessageProtocol, 
  MessageProtocolBuilder, 
  WhatsAppMessageData, 
  WebSocketMessageData,
  EngineFactory 
} from '../../../src/types/message-protocol';

describe('MessageProtocol', () => {
  describe('MessageProtocolBuilder', () => {
    it('deve criar protocolo básico', () => {
      const protocol = MessageProtocolBuilder.create(
        'chat',
        'message:received',
        { content: 'test' },
        'websocket'
      );

      expect(protocol.route).toBe('chat');
      expect(protocol.action).toBe('message:received');
      expect(protocol.source).toBe('websocket');
      expect(protocol.data).toEqual({ content: 'test' });
      expect(protocol.id).toBeDefined();
      expect(protocol.timestamp).toBeInstanceOf(Date);
    });

    it('deve criar protocolo do WhatsApp', () => {
      const whatsappData: WhatsAppMessageData = {
        from: '+5511999999999',
        to: '+5511888888888',
        body: 'Hello',
        type: 'text',
        contactName: 'João',
        isGroup: false,
      };

      const protocol = MessageProtocolBuilder.fromWhatsApp(whatsappData);

      expect(protocol.route).toBe('chat');
      expect(protocol.action).toBe('message:received');
      expect(protocol.source).toBe('whatsapp');
      expect(protocol.data).toEqual(whatsappData);
    });

    it('deve criar protocolo do WebSocket', () => {
      const websocketData: WebSocketMessageData = {
        userId: 'user_123',
        username: 'João',
        content: 'Hello',
        type: 'text',
      };

      const protocol = MessageProtocolBuilder.fromWebSocket(websocketData);

      expect(protocol.route).toBe('chat');
      expect(protocol.action).toBe('message:received');
      expect(protocol.source).toBe('websocket');
      expect(protocol.data).toEqual(websocketData);
    });

    it('deve criar mensagem do sistema', () => {
      const protocol = MessageProtocolBuilder.createSystemMessage(
        'connection:open',
        { engine: 'websocket', status: 'ready' }
      );

      expect(protocol.route).toBe('system');
      expect(protocol.action).toBe('connection:open');
      expect(protocol.source).toBe('system');
      expect(protocol.data).toEqual({ engine: 'websocket', status: 'ready' });
    });

    it('deve gerar IDs únicos', () => {
      const protocol1 = MessageProtocolBuilder.create(
        'chat',
        'message:received',
        { content: 'test1' },
        'websocket'
      );

      const protocol2 = MessageProtocolBuilder.create(
        'chat',
        'message:received',
        { content: 'test2' },
        'websocket'
      );

      expect(protocol1.id).not.toBe(protocol2.id);
    });
  });

  describe('EngineFactory', () => {
    it('deve criar WebSocket engine', () => {
      const engine = EngineFactory.createEngine('websocket', {});
      expect(engine).toBeDefined();
      expect(typeof engine.initialize).toBe('function');
      expect(typeof engine.close).toBe('function');
      expect(typeof engine.isReady).toBe('function');
    });

    it('deve criar WhatsApp engine', () => {
      const engine = EngineFactory.createEngine('whatsapp', {});
      expect(engine).toBeDefined();
      expect(typeof engine.initialize).toBe('function');
      expect(typeof engine.close).toBe('function');
      expect(typeof engine.isReady).toBe('function');
    });

    it('deve lançar erro para tipo não suportado', () => {
      expect(() => {
        EngineFactory.createEngine('invalid' as any, {});
      }).toThrow('Engine type invalid not supported');
    });
  });

  describe('Tipos de dados', () => {
    it('deve validar WhatsAppMessageData', () => {
      const data: WhatsAppMessageData = {
        from: '+5511999999999',
        to: '+5511888888888',
        body: 'Hello',
        type: 'text',
        contactName: 'João',
        isGroup: false,
        groupId: undefined,
      };

      expect(data.from).toBe('+5511999999999');
      expect(data.body).toBe('Hello');
      expect(data.type).toBe('text');
      expect(data.isGroup).toBe(false);
    });

    it('deve validar WebSocketMessageData', () => {
      const data: WebSocketMessageData = {
        userId: 'user_123',
        username: 'João',
        content: 'Hello',
        type: 'text',
      };

      expect(data.userId).toBe('user_123');
      expect(data.username).toBe('João');
      expect(data.content).toBe('Hello');
      expect(data.type).toBe('text');
    });
  });

  describe('Integração de protocolos', () => {
    it('deve converter WhatsApp para WebSocket', () => {
      const whatsappData: WhatsAppMessageData = {
        from: '+5511999999999',
        to: '+5511888888888',
        body: 'Hello from WhatsApp',
        type: 'text',
        contactName: 'João',
        isGroup: false,
      };

      const whatsappProtocol = MessageProtocolBuilder.fromWhatsApp(whatsappData);
      
      // Simular conversão para WebSocket
      const websocketData: WebSocketMessageData = {
        userId: whatsappData.from,
        username: whatsappData.contactName || 'WhatsApp User',
        content: whatsappData.body,
        type: 'text',
        metadata: {
          originalSource: 'whatsapp',
          mediaUrl: whatsappData.mediaUrl
        }
      };

      const websocketProtocol = MessageProtocolBuilder.fromWebSocket(websocketData);

      expect(websocketProtocol.source).toBe('websocket');
      expect(websocketProtocol.data.content).toBe(whatsappData.body);
      expect(websocketProtocol.data.username).toBe(whatsappData.contactName);
    });

    it('deve manter timestamp consistente', () => {
      const beforeTime = new Date();
      const protocol = MessageProtocolBuilder.create(
        'chat',
        'message:received',
        { content: 'test' },
        'websocket'
      );
      const afterTime = new Date();

      expect(protocol.timestamp.getTime()).toBeGreaterThanOrEqual(beforeTime.getTime());
      expect(protocol.timestamp.getTime()).toBeLessThanOrEqual(afterTime.getTime());
    });
  });
});
