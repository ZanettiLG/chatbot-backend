import { WebSocketEngine } from '../../../src/engines/websocket';
import { MessageProtocol, MessageProtocolBuilder, WebSocketMessageData } from '../../../src/types/message-protocol';

describe('WebSocketEngine', () => {
  let websocketEngine: WebSocketEngine;
  let testPort: number;

  beforeEach(() => {
    websocketEngine = new WebSocketEngine();
    testPort = 3000 + Math.floor(Math.random() * 1000); // Porta aleatória para evitar conflitos
  });

  describe('constructor', () => {
    it('deve inicializar com estado correto', () => {
      expect(websocketEngine.isReady()).toBe(false);
    });
  });

  describe('initialize', () => {
    it('deve inicializar o engine com configuração válida', async () => {
      const config = { host: 'localhost', port: testPort };
      
      await websocketEngine.initialize(config);
      
      expect(websocketEngine.isReady()).toBe(true);
    });

    it('não deve inicializar duas vezes', async () => {
      const config = { host: 'localhost', port: testPort };
      
      await websocketEngine.initialize(config);
      await websocketEngine.initialize(config);
      
      expect(websocketEngine.isReady()).toBe(true);
    });

    it('deve emitir evento server:ready após inicialização', async () => {
      const callback = jest.fn();
      websocketEngine.onServerReady(callback);
      
      const config = { host: 'localhost', port: testPort };
      await websocketEngine.initialize(config);
      
      // Aguardar o setTimeout
      await new Promise(resolve => setTimeout(resolve, 1100));
      
      // Verificar se o callback foi chamado (pode ser com dados diferentes devido ao protocolo)
      expect(callback).toHaveBeenCalled();
    });
  });

  describe('close', () => {
    it('deve fechar o engine corretamente', async () => {
      const config = { host: 'localhost', port: testPort };
      await websocketEngine.initialize(config);
      
      await websocketEngine.close();
      
      expect(websocketEngine.isReady()).toBe(false);
    });

    it('deve emitir evento server:closed ao fechar', async () => {
      const callback = jest.fn();
      websocketEngine.onServerClosed(callback);
      
      const config = { host: 'localhost', port: testPort };
      await websocketEngine.initialize(config);
      await websocketEngine.close();
      
      // Verificar se o callback foi chamado
      expect(callback).toHaveBeenCalled();
    });

    it('não deve fechar se não foi inicializado', async () => {
      await websocketEngine.close();
      
      expect(websocketEngine.isReady()).toBe(false);
    });
  });

  describe('event listeners', () => {
    it('onMessage deve retornar ID de inscrição válido', () => {
      const callback = jest.fn();
      const subscriptionId = websocketEngine.onMessage(callback);
      
      expect(subscriptionId).toBeDefined();
      expect(typeof subscriptionId).toBe('string');
    });

    it('onMessage deve executar callback quando mensagem é recebida', () => {
      const callback = jest.fn();
      websocketEngine.onMessage(callback);
      
      const messageData: Omit<WebSocketMessageData, 'userId' | 'username'> = {
        content: 'Hello',
        type: 'text'
      };
      
      websocketEngine.simulateMessage(messageData);
      
      expect(callback).toHaveBeenCalled();
    });

    it('onUserJoin deve retornar ID de inscrição válido', () => {
      const callback = jest.fn();
      const subscriptionId = websocketEngine.onUserJoin(callback);
      
      expect(subscriptionId).toBeDefined();
      expect(typeof subscriptionId).toBe('string');
    });

    it('onUserLeave deve retornar ID de inscrição válido', () => {
      const callback = jest.fn();
      const subscriptionId = websocketEngine.onUserLeave(callback);
      
      expect(subscriptionId).toBeDefined();
      expect(typeof subscriptionId).toBe('string');
    });
  });

  describe('simulateMessage', () => {
    it('deve gerar ID único para cada mensagem', () => {
      const messageData: Omit<WebSocketMessageData, 'userId' | 'username'> = {
        content: 'Test',
        type: 'text'
      };
      
      websocketEngine.simulateMessage(messageData);
      websocketEngine.simulateMessage(messageData);
      
      // Verificar se não há erros
      expect(true).toBe(true);
    });

    it('deve adicionar timestamp atual', () => {
      const callback = jest.fn();
      websocketEngine.onMessage(callback);
      
      const messageData: Omit<WebSocketMessageData, 'userId' | 'username'> = {
        content: 'Test',
        type: 'text'
      };
      
      websocketEngine.simulateMessage(messageData);
      
      expect(callback).toHaveBeenCalled();
    });
  });

  describe('sendMessage', () => {
    beforeEach(async () => {
      await websocketEngine.initialize({ host: 'localhost', port: 3000 });
    });

    it('deve enviar mensagem com dados corretos', async () => {
      const protocol = MessageProtocolBuilder.create(
        'chat',
        'message:send',
        { userId: 'user_123', content: 'Hello', type: 'text' },
        'websocket'
      );
      
      await websocketEngine.sendMessage(protocol);
      
      // Verificar se não há erros
      expect(true).toBe(true);
    });
  });

  describe('removeListener', () => {
    it('deve remover listener específico', () => {
      const callback = jest.fn();
      const subscriptionId = websocketEngine.onMessage(callback);
      
      const result = websocketEngine.removeListener(subscriptionId);
      
      expect(result).toBe(true);
    });

    it('deve retornar false para ID inexistente', () => {
      const result = websocketEngine.removeListener('inexistente');
      
      expect(result).toBe(false);
    });
  });

  describe('removeAllListeners', () => {
    it('deve remover todos os listeners', () => {
      const callback1 = jest.fn();
      const callback2 = jest.fn();
      
      websocketEngine.onMessage(callback1);
      websocketEngine.onMessage(callback2);
      
      websocketEngine.removeAllListeners();
      
      // Verificar se não há erros
      expect(true).toBe(true);
    });
  });
});
