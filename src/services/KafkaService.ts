import { Kafka, Producer, Consumer, KafkaMessage } from 'kafkajs';
import config from '../config';
import logger from '../utils/logger';
import { KafkaTrackingMessage } from '../types';

export class KafkaService {
  private kafka: Kafka;
  private producer: Producer | null = null;
  private consumer: Consumer | null = null;

  constructor() {
    this.kafka = new Kafka({
      clientId: config.kafka.clientId,
      brokers: config.kafka.brokers,
      logLevel: this.getKafkaLogLevel()
    });
  }

  private getKafkaLogLevel() {
    const logLevels: any = {
      error: 1,
      warn: 2,
      info: 4,
      debug: 5
    };
    return logLevels[config.logging.level] || 4;
  }

  async initializeProducer(): Promise<void> {
    try {
      this.producer = this.kafka.producer();
      await this.producer.connect();
      logger.info('Kafka producer connected successfully');
    } catch (error) {
      logger.error('Failed to connect Kafka producer:', error);
      throw error;
    }
  }

  async initializeConsumer(): Promise<void> {
    try {
      this.consumer = this.kafka.consumer({ groupId: config.kafka.groupId });
      await this.consumer.connect();
      await this.consumer.subscribe({ topic: config.kafka.topic });
      logger.info('Kafka consumer connected and subscribed successfully');
    } catch (error) {
      logger.error('Failed to connect Kafka consumer:', error);
      throw error;
    }
  }

  async publishTrackingEvent(message: KafkaTrackingMessage): Promise<void> {
    if (!this.producer) {
      throw new Error('Producer not initialized. Call initializeProducer() first.');
    }

    try {
      const kafkaMessage = {
        key: message.trackingCode,
        value: JSON.stringify(message),
        timestamp: message.timestamp.getTime().toString()
      };

      await this.producer.send({
        topic: config.kafka.topic,
        messages: [kafkaMessage]
      });

      logger.info(`Published tracking event for code: ${message.trackingCode}`);
    } catch (error) {
      logger.error('Failed to publish tracking event:', error);
      throw error;
    }
  }

  async startConsumer(messageHandler: (message: KafkaTrackingMessage) => Promise<void>): Promise<void> {
    if (!this.consumer) {
      throw new Error('Consumer not initialized. Call initializeConsumer() first.');
    }

    try {
      await this.consumer.run({
        eachMessage: async ({ topic, partition, message }: { topic: string; partition: number; message: KafkaMessage }) => {
          try {
            if (!message.value) {
              logger.warn('Received empty message');
              return;
            }

            const trackingMessage: KafkaTrackingMessage = JSON.parse(message.value.toString());
            logger.info(`Processing message for tracking code: ${trackingMessage.trackingCode}`);

            await messageHandler(trackingMessage);
          } catch (error) {
            logger.error('Error processing Kafka message:', error);
          }
        }
      });

      logger.info('Kafka consumer started successfully');
    } catch (error) {
      logger.error('Failed to start Kafka consumer:', error);
      throw error;
    }
  }

  async disconnect(): Promise<void> {
    try {
      if (this.producer) {
        await this.producer.disconnect();
        this.producer = null;
        logger.info('Kafka producer disconnected');
      }

      if (this.consumer) {
        await this.consumer.disconnect();
        this.consumer = null;
        logger.info('Kafka consumer disconnected');
      }
    } catch (error) {
      logger.error('Error disconnecting from Kafka:', error);
    }
  }

  async healthCheck(): Promise<boolean> {
    try {
      if (!this.producer) {
        await this.initializeProducer();
      }

      const testMessage: KafkaTrackingMessage = {
        trackingCode: 'HEALTH_CHECK',
        carrier: 'Carriers',
        eventType: 'CREATED',
        timestamp: new Date(),
        events: []
      };

      await this.publishTrackingEvent(testMessage);
      return true;
    } catch (error) {
      logger.error('Kafka health check failed:', error);
      return false;
    }
  }
}

export default new KafkaService();