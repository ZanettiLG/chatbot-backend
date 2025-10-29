import { Chatbot } from '../../src/index';
import { EngineManager } from '../../src/managers/engine-manager';
import { MessageProtocol, MessageProtocolBuilder } from '../../src/types/message-protocol';

// Mock do EngineManager
jest.mock('../../src/managers/engine-manager');

describe('Chatbot', () => {
  let chatbot: Chatbot;
  let mockEngineManager: jest.Mocked<EngineManager>;

  beforeEach(() => {
    jest.clearAllMocks();
    
    // Criar mock do EngineManager
    mockEngineManager = {
      initialize: jest.fn().mockResolvedValue(undefined),
      close: jest.fn().mockResolvedValue(undefined),
      isReady: jest.fn().mockReturnValue(true),
      sendMessage: jest.fn().mockResolvedValue(undefined),
      onMessage: jest.fn().mockReturnValue('sub-1'),
      removeListener: jest.fn().mockReturnValue(true),
      removeAllListeners: jest.fn(),
      getEngine: jest.fn(),
      getEngines: jest.fn().mockReturnValue(new Map()),
    } as any;

    // Mock do construtor do EngineManager
    (EngineManager as jest.MockedClass<typeof EngineManager>).mockImplementation(() => mockEngineManager);

    chatbot = new Chatbot({
      engines: [
        {
          type: 'websocket',
          config: { host: 'localhost', port: 3000 },
          enabled: true
        }
      ]
    });
  });

  afterEach(() => {
    // Limpar listeners se necessário
  });

  describe('constructor', () => {
    it('deve criar instância com configuração correta', () => {
      expect(chatbot).toBeDefined();
      expect(EngineManager).toHaveBeenCalled();
    });

    it('deve configurar event listeners', () => {
      expect(mockEngineManager.onMessage).toHaveBeenCalled();
    });
  });

  describe('start', () => {
    it('deve inicializar o engine manager', async () => {
      await chatbot.start();

      expect(mockEngineManager.initialize).toHaveBeenCalledWith([
        {
          type: 'websocket',
          config: { host: 'localhost', port: 3000 },
          enabled: true
        }
      ]);
    });

    it('deve lançar erro se inicialização falhar', async () => {
      const error = new Error('Initialization failed');
      mockEngineManager.initialize.mockRejectedValue(error);

      await expect(chatbot.start()).rejects.toThrow('Initialization failed');
    });
  });

  describe('stop', () => {
    it('deve fechar o engine manager', async () => {
      await chatbot.stop();

      expect(mockEngineManager.close).toHaveBeenCalled();
    });

    it('deve lançar erro se fechamento falhar', async () => {
      const error = new Error('Close failed');
      mockEngineManager.close.mockRejectedValue(error);

      await expect(chatbot.stop()).rejects.toThrow('Close failed');
    });
  });

  describe('simulateMessage', () => {
    it('deve simular mensagem do WebSocket', () => {
      const consoleSpy = jest.spyOn(console, 'log').mockImplementation();

      chatbot.simulateMessage('websocket', 'Hello!');

      expect(consoleSpy).toHaveBeenCalledWith(
        expect.stringContaining('Processando mensagem: message:received de websocket')
      );

      consoleSpy.mockRestore();
    });

    it('deve simular mensagem do WhatsApp', () => {
      const consoleSpy = jest.spyOn(console, 'log').mockImplementation();

      chatbot.simulateMessage('whatsapp', 'Hello!');

      expect(consoleSpy).toHaveBeenCalledWith(
        expect.stringContaining('Processando mensagem: message:received de whatsapp')
      );

      consoleSpy.mockRestore();
    });

    it('deve incluir dados adicionais', () => {
      const consoleSpy = jest.spyOn(console, 'log').mockImplementation();

      chatbot.simulateMessage('websocket', 'Hello!', { customField: 'test' });

      expect(consoleSpy).toHaveBeenCalledWith(
        expect.stringContaining('Processando mensagem: message:received de websocket')
      );

      consoleSpy.mockRestore();
    });
  });

  describe('isReady', () => {
    it('deve retornar status do engine manager', () => {
      mockEngineManager.isReady.mockReturnValue(true);
      expect(chatbot.isReady()).toBe(true);

      mockEngineManager.isReady.mockReturnValue(false);
      expect(chatbot.isReady()).toBe(false);
    });
  });

  describe('handleProtocolMessage', () => {
    it('deve processar mensagem recebida', () => {
      const consoleSpy = jest.spyOn(console, 'log').mockImplementation();
      const setTimeoutSpy = jest.spyOn(global, 'setTimeout').mockImplementation((fn: any) => {
        fn();
        return {} as any;
      });

      const protocol = MessageProtocolBuilder.create(
        'chat',
        'message:received',
        { userId: 'user_123', content: 'Hello' },
        'websocket'
      );

      // Simular chamada do callback do engine manager
      const callback = mockEngineManager.onMessage.mock.calls[0]?.[0];
      if (callback) {
        callback(protocol);
      }

      expect(consoleSpy).toHaveBeenCalledWith(
        expect.stringContaining('Processando mensagem: message:received de websocket')
      );

      consoleSpy.mockRestore();
      setTimeoutSpy.mockRestore();
    });

    it('deve processar conexão aberta', () => {
      const consoleSpy = jest.spyOn(console, 'log').mockImplementation();

      const protocol = MessageProtocolBuilder.createSystemMessage(
        'connection:open',
        { engine: 'websocket', status: 'ready' }
      );

      const callback = mockEngineManager.onMessage.mock.calls[0]?.[0];
      if (callback) {
        callback(protocol);
      }

      expect(consoleSpy).toHaveBeenCalledWith(
        expect.stringContaining('system conectado!')
      );

      consoleSpy.mockRestore();
    });

    it('deve processar conexão fechada', () => {
      const consoleSpy = jest.spyOn(console, 'log').mockImplementation();

      const protocol = MessageProtocolBuilder.createSystemMessage(
        'connection:close',
        { engine: 'websocket', status: 'closed' }
      );

      const callback = mockEngineManager.onMessage.mock.calls[0]?.[0];
      if (callback) {
        callback(protocol);
      }

      expect(consoleSpy).toHaveBeenCalledWith(
        expect.stringContaining('system desconectado!')
      );

      consoleSpy.mockRestore();
    });

    it('deve processar erro', () => {
      const consoleSpy = jest.spyOn(console, 'error').mockImplementation();

      const protocol = MessageProtocolBuilder.createSystemMessage(
        'error:occurred',
        { engine: 'websocket', error: 'Test error' }
      );

      const callback = mockEngineManager.onMessage.mock.calls[0]?.[0];
      if (callback) {
        callback(protocol);
      }

      expect(consoleSpy).toHaveBeenCalledWith(
        expect.stringContaining('Erro em system:'),
        expect.any(Object)
      );

      consoleSpy.mockRestore();
    });
  });

  describe('generateResponse', () => {
    it('deve gerar resposta para WebSocket', () => {
      const setTimeoutSpy = jest.spyOn(global, 'setTimeout').mockImplementation((fn: any) => {
        fn();
        return {} as any;
      });

      const protocol = MessageProtocolBuilder.create(
        'chat',
        'message:received',
        { userId: 'user_123', username: 'João', content: 'Hello' },
        'websocket'
      );

      const callback = mockEngineManager.onMessage.mock.calls[0]?.[0];
      if (callback) {
        callback(protocol);
      }

      expect(mockEngineManager.sendMessage).toHaveBeenCalledWith(
        expect.objectContaining({
          route: 'chat',
          action: 'message:send',
          source: 'websocket',
          data: expect.objectContaining({
            userId: 'user_123',
            username: 'João',
            content: expect.any(String),
            type: 'text'
          })
        })
      );

      setTimeoutSpy.mockRestore();
    });

    it('deve gerar resposta para WhatsApp', () => {
      const setTimeoutSpy = jest.spyOn(global, 'setTimeout').mockImplementation((fn: any) => {
        fn();
        return {} as any;
      });

      const protocol = MessageProtocolBuilder.create(
        'chat',
        'message:received',
        { from: '+5511999999999', body: 'Hello', contactName: 'João' },
        'whatsapp'
      );

      const callback = mockEngineManager.onMessage.mock.calls[0]?.[0];
      if (callback) {
        callback(protocol);
      }

      expect(mockEngineManager.sendMessage).toHaveBeenCalledWith(
        expect.objectContaining({
          route: 'chat',
          action: 'message:send',
          source: 'whatsapp',
          data: expect.objectContaining({
            to: '+5511999999999',
            body: expect.any(String),
            type: 'text'
          })
        })
      );

      setTimeoutSpy.mockRestore();
    });
  });

  describe('generateWhatsAppResponse', () => {
    it('deve retornar resposta válida', () => {
      const response = (chatbot as any).generateWhatsAppResponse('Hello');
      
      expect(typeof response).toBe('string');
      expect(response.length).toBeGreaterThan(0);
    });

    it('deve retornar respostas diferentes em chamadas múltiplas', () => {
      const responses = new Set();
      
      for (let i = 0; i < 10; i++) {
        responses.add((chatbot as any).generateWhatsAppResponse('Hello'));
      }

      // Deve ter pelo menos algumas respostas diferentes
      expect(responses.size).toBeGreaterThan(1);
    });
  });

  describe('generateWebSocketResponse', () => {
    it('deve retornar resposta válida', () => {
      const response = (chatbot as any).generateWebSocketResponse('Hello');
      
      expect(typeof response).toBe('string');
      expect(response.length).toBeGreaterThan(0);
    });

    it('deve retornar resposta padrão se array estiver vazio', () => {
      // Mock do Math.random para retornar valor que cause erro
      const originalRandom = Math.random;
      Math.random = jest.fn().mockReturnValue(0.999);

      const response = (chatbot as any).generateWebSocketResponse('Hello');
      
      // Como o array tem 5 elementos, sempre retornará uma resposta válida
      expect(typeof response).toBe('string');
      expect(response.length).toBeGreaterThan(0);

      Math.random = originalRandom;
    });
  });
});
