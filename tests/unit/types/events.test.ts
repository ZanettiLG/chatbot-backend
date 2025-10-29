import { EventEmitter, MessageEvent } from '../../../src/types/events';

describe('EventEmitter', () => {
  let eventEmitter: EventEmitter;

  beforeEach(() => {
    eventEmitter = new EventEmitter();
  });

  afterEach(() => {
    eventEmitter.removeAllListeners();
  });

  describe('subscribe', () => {
    it('deve inscrever um callback para um evento', () => {
      const callback = jest.fn();
      const subscriptionId = eventEmitter.subscribe('test-event', callback);

      expect(subscriptionId).toBeDefined();
      expect(typeof subscriptionId).toBe('string');
    });

    it('deve retornar IDs únicos para diferentes inscrições', () => {
      const callback1 = jest.fn();
      const callback2 = jest.fn();

      const id1 = eventEmitter.subscribe('test-event', callback1);
      const id2 = eventEmitter.subscribe('test-event', callback2);

      expect(id1).not.toBe(id2);
    });
  });

  describe('emit', () => {
    it('deve executar todos os callbacks inscritos em um evento', () => {
      const callback1 = jest.fn();
      const callback2 = jest.fn();
      const testData = { message: 'test' };

      eventEmitter.subscribe('test-event', callback1);
      eventEmitter.subscribe('test-event', callback2);

      eventEmitter.emit('test-event', testData);

      expect(callback1).toHaveBeenCalledWith(testData);
      expect(callback2).toHaveBeenCalledWith(testData);
    });

    it('não deve executar callbacks de outros eventos', () => {
      const callback = jest.fn();

      eventEmitter.subscribe('event-1', callback);
      eventEmitter.emit('event-2', { data: 'test' });

      expect(callback).not.toHaveBeenCalled();
    });

    it('deve lidar com erros em callbacks sem quebrar outros', () => {
      const errorCallback = jest.fn(() => {
        throw new Error('Test error');
      });
      const normalCallback = jest.fn();

      eventEmitter.subscribe('test-event', errorCallback);
      eventEmitter.subscribe('test-event', normalCallback);

      expect(() => {
        eventEmitter.emit('test-event', { data: 'test' });
      }).not.toThrow();

      expect(normalCallback).toHaveBeenCalled();
    });
  });

  describe('unsubscribe', () => {
    it('deve remover uma inscrição específica', () => {
      const callback = jest.fn();
      const subscriptionId = eventEmitter.subscribe('test-event', callback);

      const result = eventEmitter.unsubscribe(subscriptionId);

      expect(result).toBe(true);
      
      eventEmitter.emit('test-event', { data: 'test' });
      expect(callback).not.toHaveBeenCalled();
    });

    it('deve retornar false para ID inexistente', () => {
      const result = eventEmitter.unsubscribe('non-existent-id');
      expect(result).toBe(false);
    });
  });

  describe('removeAllListeners', () => {
    it('deve remover todos os listeners de um evento específico', () => {
      const callback1 = jest.fn();
      const callback2 = jest.fn();

      eventEmitter.subscribe('event-1', callback1);
      eventEmitter.subscribe('event-2', callback2);

      eventEmitter.removeAllListeners('event-1');

      eventEmitter.emit('event-1', { data: 'test' });
      eventEmitter.emit('event-2', { data: 'test' });

      expect(callback1).not.toHaveBeenCalled();
      expect(callback2).toHaveBeenCalled();
    });

    it('deve remover todos os listeners quando nenhum evento é especificado', () => {
      const callback1 = jest.fn();
      const callback2 = jest.fn();

      eventEmitter.subscribe('event-1', callback1);
      eventEmitter.subscribe('event-2', callback2);

      eventEmitter.removeAllListeners();

      eventEmitter.emit('event-1', { data: 'test' });
      eventEmitter.emit('event-2', { data: 'test' });

      expect(callback1).not.toHaveBeenCalled();
      expect(callback2).not.toHaveBeenCalled();
    });
  });

  describe('listenerCount', () => {
    it('deve retornar o número correto de listeners', () => {
      const callback1 = jest.fn();
      const callback2 = jest.fn();

      expect(eventEmitter.listenerCount('test-event')).toBe(0);

      eventEmitter.subscribe('test-event', callback1);
      expect(eventEmitter.listenerCount('test-event')).toBe(1);

      eventEmitter.subscribe('test-event', callback2);
      expect(eventEmitter.listenerCount('test-event')).toBe(2);

      eventEmitter.removeAllListeners('test-event');
      expect(eventEmitter.listenerCount('test-event')).toBe(0);
    });
  });

  describe('integração com MessageEvent', () => {
    it('deve funcionar corretamente com MessageEvent', () => {
      const callback = jest.fn();
      const message: MessageEvent = {
        id: 'msg-123',
        content: 'Hello World',
        timestamp: new Date(),
        sender: 'test-user',
        type: 'text',
      };

      eventEmitter.subscribe('message:received', callback);
      eventEmitter.emit('message:received', message);

      expect(callback).toHaveBeenCalledWith(message);
    });
  });
});
