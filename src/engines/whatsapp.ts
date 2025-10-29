import { Client, Message, MessageMedia } from 'whatsapp-web.js';
import { 
  MessageEngine, 
  MessageProtocol, 
  WhatsAppMessageData, 
  MessageProtocolBuilder 
} from '../types/message-protocol';
import { EventEmitter } from '../types/events';

export class WhatsAppEngine implements MessageEngine {
  private client: Client | null = null;
  private isInitialized: boolean = false;
  private eventEmitter: EventEmitter;
  private config: any;

  constructor() {
    this.eventEmitter = new EventEmitter();
  }

  public async initialize(config: any): Promise<void> {
    if (this.isInitialized) {
      console.warn('WhatsApp engine já foi inicializado');
      return;
    }

    this.config = config;
    console.log('📱 WhatsApp engine inicializando...');

    try {
      this.client = new Client({
        puppeteer: {
          headless: true,
          args: ['--no-sandbox', '--disable-setuid-sandbox']
        }
      });

      this.setupEventListeners();
      await this.client.initialize();
      
      this.isInitialized = true;
      console.log('✅ WhatsApp engine inicializado com sucesso');

      // Emitir evento de inicialização
      const protocol = MessageProtocolBuilder.createSystemMessage(
        'connection:open',
        { engine: 'whatsapp', status: 'ready' }
      );
      this.eventEmitter.emit('protocol:message', protocol);

    } catch (error) {
      console.error('❌ Erro ao inicializar WhatsApp engine:', error);
      throw error;
    }
  }

  private setupEventListeners(): void {
    if (!this.client) return;

    // QR Code para autenticação - enviar para o cliente
    this.client.on('qr', (qr) => {
      console.log('📱 QR Code gerado para autenticação WhatsApp');
      
      // Emitir QR code através do protocolo para o cliente
      const protocol = MessageProtocolBuilder.create(
        'system',
        'status:update',
        { 
          engine: 'whatsapp', 
          status: 'qr_required',
          qrCode: qr,
          message: 'Escaneie o QR Code com seu WhatsApp'
        },
        'whatsapp'
      );
      this.eventEmitter.emit('protocol:message', protocol);
    });

    // Cliente pronto
    this.client.on('ready', () => {
      console.log('✅ WhatsApp cliente pronto!');
      
      const protocol = MessageProtocolBuilder.createSystemMessage(
        'status:update',
        { engine: 'whatsapp', status: 'authenticated' }
      );
      this.eventEmitter.emit('protocol:message', protocol);
    });

    // Mensagem recebida
    this.client.on('message', async (message: Message) => {
      try {
        const whatsappData: WhatsAppMessageData = {
          from: message.from,
          to: message.to,
          body: message.body,
          type: this.getMessageType(message),
          isGroup: message.from.includes('@g.us'),
          groupId: message.from.includes('@g.us') ? message.from : undefined,
          contactName: (message as any)._data?.notifyName || 'Unknown',
        };

        // Adicionar URL de mídia se existir
        if (message.hasMedia) {
          const media = await message.downloadMedia();
          whatsappData.mediaUrl = media.data;
        }

        const protocol = MessageProtocolBuilder.fromWhatsApp(whatsappData);
        
        console.log(`📨 WhatsApp: ${whatsappData.contactName} -> ${whatsappData.body}`);
        this.eventEmitter.emit('protocol:message', protocol);

      } catch (error) {
        console.error('❌ Erro ao processar mensagem WhatsApp:', error);
        
        const errorProtocol = MessageProtocolBuilder.createSystemMessage(
          'error:occurred',
          { engine: 'whatsapp', error: (error as Error).message }
        );
        this.eventEmitter.emit('protocol:message', errorProtocol);
      }
    });

    // Erro de autenticação
    this.client.on('auth_failure', (msg) => {
      console.error('❌ Falha na autenticação WhatsApp:', msg);
      
      const protocol = MessageProtocolBuilder.createSystemMessage(
        'error:occurred',
        { engine: 'whatsapp', error: 'Authentication failed', details: msg }
      );
      this.eventEmitter.emit('protocol:message', protocol);
    });

    // Cliente desconectado
    this.client.on('disconnected', (reason) => {
      console.log('📱 WhatsApp desconectado:', reason);
      
      const protocol = MessageProtocolBuilder.createSystemMessage(
        'connection:close',
        { engine: 'whatsapp', reason }
      );
      this.eventEmitter.emit('protocol:message', protocol);
    });
  }

  private getMessageType(message: Message): WhatsAppMessageData['type'] {
    if (message.hasMedia) {
      const mediaType = message.type;
      switch (mediaType) {
        case 'image': return 'image';
        case 'audio': return 'audio';
        case 'video': return 'video';
        case 'document': return 'document';
        default: return 'text';
      }
    }
    return 'text';
  }

  public async close(): Promise<void> {
    if (!this.isInitialized || !this.client) {
      console.warn('WhatsApp engine não foi inicializado');
      return;
    }

    console.log('📱 WhatsApp engine fechando...');
    
    try {
      await this.client.destroy();
      this.isInitialized = false;
      
      const protocol = MessageProtocolBuilder.createSystemMessage(
        'connection:close',
        { engine: 'whatsapp', status: 'closed' }
      );
      this.eventEmitter.emit('protocol:message', protocol);
      
      console.log('✅ WhatsApp engine fechado');
    } catch (error) {
      console.error('❌ Erro ao fechar WhatsApp engine:', error);
      throw error;
    }
  }

  public isReady(): boolean {
    return this.isInitialized && this.client !== null;
  }

  public async sendMessage(protocol: MessageProtocol): Promise<void> {
    if (!this.client || !this.isReady()) {
      throw new Error('WhatsApp engine não está pronto');
    }

    try {
      const { data } = protocol;
      
      // Determinar destino baseado no protocolo
      const to = data.to || data.contactId;
      const message = data.body || data.content;

      if (!to || !message) {
        throw new Error('Destino e mensagem são obrigatórios');
      }

      // Enviar mensagem
      await this.client.sendMessage(to, message);

      // Criar protocolo de confirmação
      const confirmationProtocol = MessageProtocolBuilder.create(
        'chat',
        'message:send',
        { to, message, status: 'sent' },
        'whatsapp'
      );

      console.log(`📤 WhatsApp enviado: ${message} para ${to}`);
      this.eventEmitter.emit('protocol:message', confirmationProtocol);

    } catch (error) {
      console.error('❌ Erro ao enviar mensagem WhatsApp:', error);
      
      const errorProtocol = MessageProtocolBuilder.createSystemMessage(
        'error:occurred',
        { engine: 'whatsapp', error: (error as Error).message }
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

  // Métodos específicos do WhatsApp
  public async sendTextMessage(to: string, message: string): Promise<void> {
    const protocol = MessageProtocolBuilder.create(
      'chat',
      'message:send',
      { to, body: message, type: 'text' },
      'whatsapp'
    );
    await this.sendMessage(protocol);
  }

  public async sendMediaMessage(to: string, mediaUrl: string, caption?: string): Promise<void> {
    const protocol = MessageProtocolBuilder.create(
      'chat',
      'message:send',
      { to, mediaUrl, caption, type: 'image' },
      'whatsapp'
    );
    await this.sendMessage(protocol);
  }

  public async getContacts(): Promise<any[]> {
    if (!this.client) return [];
    return await this.client.getContacts();
  }

  public async getChats(): Promise<any[]> {
    if (!this.client) return [];
    return await this.client.getChats();
  }

  // Método para obter status atual do WhatsApp
  public getStatus(): { isReady: boolean; isAuthenticated: boolean; qrRequired: boolean } {
    return {
      isReady: this.isReady(),
      isAuthenticated: this.isReady(), // Simplificado por enquanto
      qrRequired: !this.isReady()
    };
  }
}
