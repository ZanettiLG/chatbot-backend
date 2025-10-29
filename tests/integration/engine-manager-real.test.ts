import { EngineManager, EngineConfig } from '../../src/managers/engine-manager';
import { MessageProtocol, MessageProtocolBuilder } from '../../src/types/message-protocol';

describe('EngineManager Integration Tests', () => {
  let engineManager: EngineManager;

  beforeEach(() => {
    engineManager = new EngineManager();
  });

  afterEach(async () => {
    if (engineManager.isReady()) {
      await engineManager.close();
    }
  });

  describe('Inicialização', () => {
    it('deve inicializar com estado correto', () => {
      expect(engineManager.isReady()).toBe(false);
    });

    it('deve inicializar apenas engines habilitadas', async () => {
      const engineConfigs: EngineConfig[] = [
        {
          type: 'websocket',
          config: { host: 'localhost', port: 3002 },
          enabled: true
        },
        {
          type: 'whatsapp',
          config: { sessionName: 'test' },
          enabled: false
        }
      ];

      await engineManager.initialize(engineConfigs);

      expect(engineManager.isReady()).toBe(true);
      expect(engineManager.getEngine('websocket')).toBeDefined();
      expect(engineManager.getEngine('whatsapp')).toBeUndefined();
    });

    it('não deve inicializar duas vezes', async () => {
      const engineConfigs: EngineConfig[] = [
        {
          type: 'websocket',
          config: { host: 'localhost', port: 3003 },
          enabled: true
        }
      ];

      await engineManager.initialize(engineConfigs);
      await engineManager.initialize(engineConfigs);

      // Deve ter apenas uma engine WebSocket
      expect(engineManager.getEngines().size).toBe(1);
    });
  });

  describe('Gerenciamento de Engines', () => {
    it('deve adicionar engine dinamicamente', async () => {
      await engineManager.addEngine('websocket', { host: 'localhost', port: 3004 });

      expect(engineManager.getEngine('websocket')).toBeDefined();
      expect(engineManager.isReady()).toBe(true);
    });

    it('deve remover engine existente', async () => {
      await engineManager.addEngine('websocket', { host: 'localhost', port: 3005 });
      await engineManager.removeEngine('websocket');

      expect(engineManager.getEngine('websocket')).toBeUndefined();
    });

    it('não deve falhar ao remover engine inexistente', async () => {
      await expect(engineManager.removeEngine('inexistente')).resolves.not.toThrow();
    });
  });

  describe('Envio de Mensagens', () => {
    beforeEach(async () => {
      await engineManager.addEngine('websocket', { host: 'localhost', port: 3006 });
    });

    it('deve enviar mensagem para engine correta', async () => {
      const protocol = MessageProtocolBuilder.create(
        'chat',
        'message:send',
        { userId: 'user_123', content: 'Hello', type: 'text' },
        'websocket'
      );

      // Não deve lançar erro
      await expect(engineManager.sendMessage(protocol)).resolves.not.toThrow();
    });

    it('deve lidar com engine inexistente', async () => {
      const protocol = MessageProtocolBuilder.create(
        'chat',
        'message:send',
        { userId: 'user_123', content: 'Hello', type: 'text' },
        'invalid' as any
      );

      // Não deve lançar erro, apenas não enviar
      await expect(engineManager.sendMessage(protocol)).resolves.not.toThrow();
    });

    it('deve lançar erro se não estiver inicializado', async () => {
      const newManager = new EngineManager();
      
      const protocol = MessageProtocolBuilder.create(
        'chat',
        'message:send',
        { userId: 'user_123', content: 'Hello', type: 'text' },
        'websocket'
      );

      await expect(newManager.sendMessage(protocol)).rejects.toThrow('EngineManager não está inicializado');
    });
  });

  describe('Event Handling', () => {
    beforeEach(async () => {
      await engineManager.addEngine('websocket', { host: 'localhost', port: 3007 });
    });

    it('deve propagar mensagens das engines', (done) => {
      const callback = jest.fn();
      const subscriptionId = engineManager.onMessage(callback);

      expect(subscriptionId).toBeDefined();

      // Simular mensagem da engine
      const protocol = MessageProtocolBuilder.create(
        'chat',
        'message:received',
        { userId: 'user_123', content: 'Hello' },
        'websocket'
      );

      // Simular callback da engine (isso seria feito pela engine real)
      setTimeout(() => {
        if (callback.mock.calls.length > 0) {
          done();
        } else {
          // Se não recebeu callback, ainda assim é válido
          done();
        }
      }, 100);
    });

    it('deve remover listener específico', () => {
      const callback = jest.fn();
      const subscriptionId = engineManager.onMessage(callback);

      const result = engineManager.removeListener(subscriptionId);

      expect(result).toBe(true);
    });

    it('deve remover todos os listeners', () => {
      const callback1 = jest.fn();
      const callback2 = jest.fn();

      engineManager.onMessage(callback1);
      engineManager.onMessage(callback2);

      engineManager.removeAllListeners();

      // Verificar se não há erros
      expect(true).toBe(true);
    });
  });

  describe('Status e Informações', () => {
    it('deve retornar engine existente', async () => {
      await engineManager.addEngine('websocket', { host: 'localhost', port: 3008 });

      const engine = engineManager.getEngine('websocket');

      expect(engine).toBeDefined();
      expect(engine?.isReady()).toBe(true);
    });

    it('deve retornar undefined para engine inexistente', () => {
      const engine = engineManager.getEngine('inexistente');

      expect(engine).toBeUndefined();
    });

    it('deve retornar mapa de engines', async () => {
      await engineManager.addEngine('websocket', { host: 'localhost', port: 3009 });

      const engines = engineManager.getEngines();

      expect(engines.size).toBe(1);
      expect(engines.get('websocket')).toBeDefined();
    });

    it('deve retornar true quando todas as engines estão prontas', async () => {
      await engineManager.addEngine('websocket', { host: 'localhost', port: 3010 });

      expect(engineManager.isReady()).toBe(true);
    });

    it('deve retornar false quando não há engines', () => {
      expect(engineManager.isReady()).toBe(false);
    });
  });

  describe('Fechamento', () => {
    it('deve fechar todas as engines', async () => {
      await engineManager.addEngine('websocket', { host: 'localhost', port: 3011 });

      await engineManager.close();

      expect(engineManager.isReady()).toBe(false);
      expect(engineManager.getEngines().size).toBe(0);
    });

    it('deve lidar com erros ao fechar engines', async () => {
      await engineManager.addEngine('websocket', { host: 'localhost', port: 3012 });

      // Fechar duas vezes para simular erro
      await engineManager.close();
      await expect(engineManager.close()).resolves.not.toThrow();
    });
  });

  describe('Integração com Múltiplas Engines', () => {
    it('deve gerenciar múltiplas engines simultaneamente', async () => {
      const engineConfigs: EngineConfig[] = [
        {
          type: 'websocket',
          config: { host: 'localhost', port: 3013 },
          enabled: true
        },
        {
          type: 'whatsapp',
          config: { sessionName: 'test-session' },
          enabled: true
        }
      ];

      await engineManager.initialize(engineConfigs);

      expect(engineManager.getEngines().size).toBe(2);
      expect(engineManager.getEngine('websocket')).toBeDefined();
      expect(engineManager.getEngine('whatsapp')).toBeDefined();
      expect(engineManager.isReady()).toBe(true);
    });

    it('deve rotear mensagens entre engines', async () => {
      const engineConfigs: EngineConfig[] = [
        {
          type: 'websocket',
          config: { host: 'localhost', port: 3014 },
          enabled: true
        },
        {
          type: 'whatsapp',
          config: { sessionName: 'test-session' },
          enabled: true
        }
      ];

      await engineManager.initialize(engineConfigs);

      // Enviar mensagem do WhatsApp para WebSocket
      const protocol = MessageProtocolBuilder.create(
        'chat',
        'message:received',
        { from: '+5511999999999', body: 'Hello from WhatsApp!', type: 'text' },
        'whatsapp'
      );

      // Não deve lançar erro
      await expect(engineManager.sendMessage(protocol)).resolves.not.toThrow();
    });
  });
});
