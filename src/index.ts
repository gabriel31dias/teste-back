import app from './app';
import connectToDatabase from './config/database';
import KafkaService from './services/KafkaService';
import SchedulerService from './services/SchedulerService';
import EventProcessorService from './services/EventProcessorService';
import config from './config';
import logger from './utils/logger';

async function startServer(): Promise<void> {
  try {
    logger.info('Starting Order Tracking Service...');

    await connectToDatabase();
    logger.info('Database connected');

    await KafkaService.initializeProducer();
    logger.info('Kafka producer initialized');

    await EventProcessorService.start();
    logger.info('Event processor started');

    SchedulerService.start();
    logger.info('Scheduler started');

    const server = app.listen(config.port, () => {
      logger.info(`Server is running on port ${config.port}`);
      logger.info(`Environment: ${config.nodeEnv}`);
    });

    const gracefulShutdown = async (signal: string) => {
      logger.info(`Received ${signal}, shutting down gracefully...`);

      server.close(async () => {
        try {
          SchedulerService.stop();
          await EventProcessorService.stop();
          await KafkaService.disconnect();

          logger.info('Server shut down gracefully');
          process.exit(0);
        } catch (error) {
          logger.error('Error during shutdown:', error);
          process.exit(1);
        }
      });
    };

    process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
    process.on('SIGINT', () => gracefulShutdown('SIGINT'));

  } catch (error) {
    logger.error('Failed to start server:', error);
    process.exit(1);
  }
}

startServer();