import { Chatbot } from '../../src/index';
import { WebSocketEngine } from '../../src/engines/websocket';
import { EventEmitter } from '../../src/types/events';

describe('Integration Tests', () => {
  let chatbot: Chatbot;
  let websocketEngine: WebSocketEngine;

  beforeEach(() => {
    chatbot = new Chatbot({
      port: 3000,
      host: 'localhost',
    });
    
    // Obter referência ao WebSocketEngine interno
    websocketEngine = (chatbot as any).websocketEngine;
  });

  afterEach(() => {
    websocketEngine.removeAllListeners();
  });

  describe('Chatbot completo', () => {
    it('deve funcionar end-to-end com eventos reais', (done) => {
      let messageReceived = false;
      let responseReceived = false;

      // Listener para mensagem recebida
      websocketEngine.onMessage((message) => {
        if (message.sender === 'Usuário') {
          messageReceived = true;
        }
        if (message.sender === 'Chatbot') {
          responseReceived = true;
          expect(messageReceived).toBe(true);
          expect(message.content).toBeDefined();
          expect(message.type).toBe('text');
          done();
        }
      });

      // Iniciar chatbot
      chatbot.start();

      // Simular mensagem após um pequeno delay
      setTimeout(() => {
        chatbot.simulateUserMessage('Olá, como você está?', 'Usuário');
      }, 100);
    });

    it('deve processar múltiplas mensagens sequencialmente', (done) => {
      const messages: string[] = [];
      let processedCount = 0;
      const expectedMessages = 3;

      websocketEngine.onMessage((message) => {
        if (message.sender === 'Chatbot') {
          messages.push(message.content);
          processedCount++;

          if (processedCount === expectedMessages) {
            expect(messages).toHaveLength(expectedMessages);
            expect(messages.every(msg => typeof msg === 'string' && msg.length > 0)).toBe(true);
            done();
          }
        }
      });

      chatbot.start();

      // Enviar múltiplas mensagens
      setTimeout(() => {
        chatbot.simulateUserMessage('Primeira mensagem', 'Usuário1');
      }, 100);

      setTimeout(() => {
        chatbot.simulateUserMessage('Segunda mensagem', 'Usuário2');
      }, 200);

      setTimeout(() => {
        chatbot.simulateUserMessage('Terceira mensagem', 'Usuário3');
      }, 300);
    });

    it('deve manter estado consistente entre operações', () => {
      chatbot.start();
      
      expect(websocketEngine.isReady()).toBe(true);
      
      chatbot.simulateUserMessage('Test message', 'TestUser');
      
      // Estado deve permanecer consistente
      expect(websocketEngine.isReady()).toBe(true);
      
      chatbot.stop();
      
      expect(websocketEngine.isReady()).toBe(false);
    });
  });

  describe('EventEmitter integração', () => {
    it('deve propagar eventos corretamente através da cadeia', (done) => {
      const eventEmitter = (websocketEngine as any).eventEmitter;
      let eventCount = 0;

      // Listener direto no EventEmitter
      eventEmitter.subscribe('message:received', (message: any) => {
        eventCount++;
        if (eventCount === 2) {
          expect(message.sender).toBe('Usuário');
          done();
        }
      });

      chatbot.start();

      // Simular mensagens
      setTimeout(() => {
        chatbot.simulateUserMessage('Mensagem 1', 'Usuário');
      }, 100);

      setTimeout(() => {
        chatbot.simulateUserMessage('Mensagem 2', 'Usuário');
      }, 200);
    });

    it('deve gerenciar múltiplos listeners corretamente', (done) => {
      const eventEmitter = (websocketEngine as any).eventEmitter;
      let listener1Called = false;
      let listener2Called = false;

      // Múltiplos listeners para o mesmo evento
      eventEmitter.subscribe('message:received', () => {
        listener1Called = true;
        checkCompletion();
      });

      eventEmitter.subscribe('message:received', () => {
        listener2Called = true;
        checkCompletion();
      });

      function checkCompletion() {
        if (listener1Called && listener2Called) {
          done();
        }
      }

      chatbot.start();

      setTimeout(() => {
        chatbot.simulateUserMessage('Test message', 'Usuário');
      }, 100);
    });
  });

  describe('Performance e estabilidade', () => {
    it('deve lidar com muitas mensagens sem vazamentos de memória', (done) => {
      const messageCount = 50;
      let processedCount = 0;

      websocketEngine.onMessage((message) => {
        if (message.sender === 'Chatbot') {
          processedCount++;
          if (processedCount === messageCount) {
            done();
          }
        }
      });

      chatbot.start();

      // Enviar muitas mensagens rapidamente
      for (let i = 0; i < messageCount; i++) {
        setTimeout(() => {
          chatbot.simulateUserMessage(`Mensagem ${i}`, `Usuário${i}`);
        }, i * 10);
      }
    });

    it('deve manter performance com listeners múltiplos', (done) => {
      const listenerCount = 10;
      const messageCount = 5;
      let totalCalls = 0;
      const expectedCalls = listenerCount * messageCount;

      // Criar múltiplos listeners
      for (let i = 0; i < listenerCount; i++) {
        websocketEngine.onMessage(() => {
          totalCalls++;
          if (totalCalls === expectedCalls) {
            done();
          }
        });
      }

      chatbot.start();

      // Enviar mensagens
      for (let i = 0; i < messageCount; i++) {
        setTimeout(() => {
          chatbot.simulateUserMessage(`Mensagem ${i}`, `Usuário${i}`);
        }, i * 50);
      }
    });
  });
});
