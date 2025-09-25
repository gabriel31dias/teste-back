import KafkaService from './KafkaService';
import logger from '../utils/logger';
import { KafkaTrackingMessage } from '../types';

export class EventProcessorService {
  private isRunning: boolean = false;

  async start(): Promise<void> {
    if (this.isRunning) {
      logger.warn('Event processor is already running');
      return;
    }

    try {
      await KafkaService.initializeConsumer();
      await KafkaService.startConsumer(this.handleTrackingEvent.bind(this));

      this.isRunning = true;
      logger.info('Event processor started successfully');

    } catch (error) {
      logger.error('Failed to start event processor:', error);
      throw error;
    }
  }

  async stop(): Promise<void> {
    if (!this.isRunning) {
      logger.warn('Event processor is not running');
      return;
    }

    try {
      await KafkaService.disconnect();
      this.isRunning = false;
      logger.info('Event processor stopped successfully');

    } catch (error) {
      logger.error('Error stopping event processor:', error);
      throw error;
    }
  }

  private async handleTrackingEvent(message: KafkaTrackingMessage): Promise<void> {
    try {
      logger.info(`Processing tracking event: ${message.eventType} for code: ${message.trackingCode}`);

      switch (message.eventType) {
        case 'CREATED':
          await this.handleCreatedEvent(message);
          break;

        case 'UPDATED':
          await this.handleUpdatedEvent(message);
          break;

        case 'DELIVERED':
          await this.handleDeliveredEvent(message);
          break;

        case 'ERROR':
          await this.handleErrorEvent(message);
          break;

        default:
          logger.warn(`Unknown event type: ${message.eventType}`);
      }

      logger.info(`Successfully processed event: ${message.eventType} for code: ${message.trackingCode}`);

    } catch (error) {
      logger.error(`Error processing tracking event for code ${message.trackingCode}:`, error);
    }
  }

  private async handleCreatedEvent(message: KafkaTrackingMessage): Promise<void> {
    logger.info(`New tracking record created for code: ${message.trackingCode}`);

    await this.sendNotification({
      type: 'TRACKING_CREATED',
      trackingCode: message.trackingCode,
      message: `Rastreamento iniciado para o código ${message.trackingCode}`,
      events: message.events
    });
  }

  private async handleUpdatedEvent(message: KafkaTrackingMessage): Promise<void> {
    logger.info(`Tracking record updated for code: ${message.trackingCode}`);

    await this.sendNotification({
      type: 'TRACKING_UPDATED',
      trackingCode: message.trackingCode,
      message: `Novas atualizações disponíveis para o código ${message.trackingCode}`,
      events: message.events
    });
  }

  private async handleDeliveredEvent(message: KafkaTrackingMessage): Promise<void> {
    logger.info(`Package delivered for code: ${message.trackingCode}`);

    await this.sendNotification({
      type: 'PACKAGE_DELIVERED',
      trackingCode: message.trackingCode,
      message: `Pacote entregue! Código de rastreamento: ${message.trackingCode}`,
      events: message.events
    });

    await this.updateDashboard({
      type: 'DELIVERY_COMPLETED',
      trackingCode: message.trackingCode,
      timestamp: message.timestamp
    });
  }

  private async handleErrorEvent(message: KafkaTrackingMessage): Promise<void> {
    logger.warn(`Error event received for code: ${message.trackingCode}`);

    await this.sendNotification({
      type: 'TRACKING_ERROR',
      trackingCode: message.trackingCode,
      message: `Erro no rastreamento do código ${message.trackingCode}. Verifique novamente mais tarde.`,
      events: message.events
    });
  }

  private async sendNotification(notification: {
    type: string;
    trackingCode: string;
    message: string;
    events: any[];
  }): Promise<void> {
    try {
      logger.info(`Sending notification: ${notification.type} for ${notification.trackingCode}`);

      logger.debug(`Notification payload:`, {
        type: notification.type,
        trackingCode: notification.trackingCode,
        message: notification.message,
        eventsCount: notification.events.length,
        timestamp: new Date()
      });

    } catch (error) {
      logger.error('Failed to send notification:', error);
    }
  }

  private async updateDashboard(dashboardUpdate: {
    type: string;
    trackingCode: string;
    timestamp: Date;
  }): Promise<void> {
    try {
      logger.info(`Updating dashboard: ${dashboardUpdate.type} for ${dashboardUpdate.trackingCode}`);

      logger.debug(`Dashboard update:`, {
        type: dashboardUpdate.type,
        trackingCode: dashboardUpdate.trackingCode,
        timestamp: dashboardUpdate.timestamp
      });

    } catch (error) {
      logger.error('Failed to update dashboard:', error);
    }
  }

  getStatus(): { running: boolean } {
    return {
      running: this.isRunning
    };
  }
}

export default new EventProcessorService();