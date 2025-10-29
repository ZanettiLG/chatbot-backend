// Tipos para o sistema de eventos
export interface MessageEvent {
  id: string;
  content: string;
  timestamp: Date;
  sender: string;
  type: 'text' | 'image' | 'file' | 'system';
}

export interface EventCallback<T = any> {
  (data: T): void;
}

export interface EventSubscription {
  id: string;
  event: string;
  callback: EventCallback;
}

// Sistema de eventos usando padrão Publisher-Subscriber
export class EventEmitter {
  private subscriptions: Map<string, EventSubscription[]> = new Map();
  private subscriptionId: number = 0;

  // Inscrever-se em um evento
  public subscribe<T = any>(
    event: string,
    callback: EventCallback<T>
  ): string {
    const subscriptionId = `sub_${++this.subscriptionId}`;
    const subscription: EventSubscription = {
      id: subscriptionId,
      event,
      callback,
    };

    if (!this.subscriptions.has(event)) {
      this.subscriptions.set(event, []);
    }

    this.subscriptions.get(event)!.push(subscription);
    return subscriptionId;
  }

  // Desinscrever-se de um evento
  public unsubscribe(subscriptionId: string): boolean {
    for (const [event, subscriptions] of this.subscriptions) {
      const index = subscriptions.findIndex(sub => sub.id === subscriptionId);
      if (index !== -1) {
        subscriptions.splice(index, 1);
        return true;
      }
    }
    return false;
  }

  // Publicar um evento
  public emit<T = any>(event: string, data: T): void {
    const subscriptions = this.subscriptions.get(event);
    if (subscriptions) {
      subscriptions.forEach(subscription => {
        try {
          subscription.callback(data);
        } catch (error) {
          console.error(`Erro ao executar callback do evento ${event}:`, error);
        }
      });
    }
  }

  // Remover todas as inscrições de um evento
  public removeAllListeners(event?: string): void {
    if (event) {
      this.subscriptions.delete(event);
    } else {
      this.subscriptions.clear();
    }
  }

  // Obter número de inscrições para um evento
  public listenerCount(event: string): number {
    const subscriptions = this.subscriptions.get(event);
    return subscriptions ? subscriptions.length : 0;
  }
}
