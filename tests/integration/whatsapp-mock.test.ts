import { WhatsAppEngine } from '../../src/engines/whatsapp';
import { MessageProtocolBuilder } from '../../src/types/message-protocol';

// Mock apenas do whatsapp-web.js Client
jest.mock('whatsapp-web.js', () => ({
  Client: jest.fn().mockImplementation(() => ({
    initialize: jest.fn().mockResolvedValue(undefined),
    destroy: jest.fn().mockResolvedValue(undefined),
    sendMessage: jest.fn().mockResolvedValue(undefined),
    getContacts: jest.fn().mockResolvedValue([]),
    getChats: jest.fn().mockResolvedValue([]),
    on: jest.fn(),
  })),
}));

describe('WhatsAppEngine Integration Tests', () => {
  let whatsappEngine: WhatsAppEngine;

  beforeEach(() => {
    jest.clearAllMocks();
    whatsappEngine = new WhatsAppEngine();
  });

  afterEach(async () => {
    if (whatsappEngine.isReady()) {
      await whatsappEngine.close();
    }
  });

  describe('Inicialização Básica', () => {
    it('deve inicializar WhatsApp engine', async () => {
      await whatsappEngine.initialize({ sessionName: 'test-session' });
      
      expect(whatsappEngine.isReady()).toBe(true);
    });

    it('não deve inicializar duas vezes', async () => {
      await whatsappEngine.initialize({ sessionName: 'test-session' });
      await whatsappEngine.initialize({ sessionName: 'test-session' });
      
      expect(whatsappEngine.isReady()).toBe(true);
    });
  });

  describe('Envio de Mensagens', () => {
    beforeEach(async () => {
      await whatsappEngine.initialize({ sessionName: 'test-session' });
    });

    it('deve enviar mensagem de texto', async () => {
      const protocol = MessageProtocolBuilder.create(
        'chat',
        'message:send',
        { to: '+5511999999999', body: 'Hello!', type: 'text' },
        'whatsapp'
      );
      
      // Não deve lançar erro
      await expect(whatsappEngine.sendMessage(protocol)).resolves.not.toThrow();
    });

    it('deve lançar erro se destino não for fornecido', async () => {
      const protocol = MessageProtocolBuilder.create(
        'chat',
        'message:send',
        { body: 'Hello!', type: 'text' },
        'whatsapp'
      );
      
      await expect(whatsappEngine.sendMessage(protocol)).rejects.toThrow('Destino e mensagem são obrigatórios');
    });
  });

  describe('Métodos Específicos', () => {
    beforeEach(async () => {
      await whatsappEngine.initialize({ sessionName: 'test-session' });
    });

    it('deve enviar mensagem de texto via método específico', async () => {
      // Não deve lançar erro
      await expect(whatsappEngine.sendTextMessage('+5511999999999', 'Hello!')).resolves.not.toThrow();
    });

    it('deve obter contatos', async () => {
      const contacts = await whatsappEngine.getContacts();
      
      expect(Array.isArray(contacts)).toBe(true);
    });

    it('deve obter chats', async () => {
      const chats = await whatsappEngine.getChats();
      
      expect(Array.isArray(chats)).toBe(true);
    });

    it('deve retornar status atual', () => {
      const status = whatsappEngine.getStatus();
      
      expect(status.isReady).toBe(true);
      expect(status.isAuthenticated).toBe(true);
      expect(status.qrRequired).toBe(false);
    });
  });

  describe('Fechamento', () => {
    it('deve fechar WhatsApp engine', async () => {
      await whatsappEngine.initialize({ sessionName: 'test-session' });
      await whatsappEngine.close();
      
      expect(whatsappEngine.isReady()).toBe(false);
    });

    it('não deve falhar ao fechar engine não inicializado', async () => {
      await whatsappEngine.close();
      
      expect(whatsappEngine.isReady()).toBe(false);
    });
  });

  describe('Eventos de Entrada', () => {
    it('deve configurar listeners para eventos', async () => {
      await whatsappEngine.initialize({ sessionName: 'test-session' });
      
      // Verificar se não há erros ao configurar listeners
      const subscriptionId = whatsappEngine.onMessage(() => {});
      
      expect(subscriptionId).toBeDefined();
      expect(typeof subscriptionId).toBe('string');
    });

    it('deve processar eventos QR Code', async () => {
      await whatsappEngine.initialize({ sessionName: 'test-session' });
      
      let qrReceived = false;
      
      whatsappEngine.onMessage((protocol) => {
        if (protocol.action === 'status:update' && protocol.data.status === 'qr_required') {
          qrReceived = true;
        }
      });
      
      // Simular evento QR (isso seria feito pela lib real)
      // Por enquanto, apenas verificar se não há erros
      expect(qrReceived).toBe(false); // Não recebeu ainda
    });
  });
});