import * as cron from 'node-cron';
import TrackingService from './TrackingService';
import logger from '../utils/logger';
import config from '../config';

export class SchedulerService {
  private isRunning: boolean = false;
  private cronJob: cron.ScheduledTask | null = null;

  start(): void {
    if (this.isRunning) {
      logger.warn('Scheduler is already running');
      return;
    }

    const cronExpression = this.generateCronExpression();

    this.cronJob = cron.schedule(cronExpression, async () => {
      await this.processTrackingUpdates();
    }, {
      scheduled: false
    });

    this.cronJob.start();
    this.isRunning = true;

    logger.info(`Scheduler started with interval: ${config.scheduler.intervalMinutes} minutes`);
  }

  stop(): void {
    if (!this.isRunning || !this.cronJob) {
      logger.warn('Scheduler is not running');
      return;
    }

    this.cronJob.stop();
    this.cronJob = null;
    this.isRunning = false;

    logger.info('Scheduler stopped');
  }

  private generateCronExpression(): string {
    const interval = config.scheduler.intervalMinutes;

    if (interval <= 60) {
      return `*/${interval} * * * *`;
    } else {
      const hours = Math.floor(interval / 60);
      return `0 */${hours} * * *`;
    }
  }

  private async processTrackingUpdates(): Promise<void> {
    try {
      logger.info('Starting scheduled tracking updates');

      const trackingCodesToProcess = await TrackingService.getJobsToProcess();

      if (trackingCodesToProcess.length === 0) {
        logger.info('No tracking codes to process');
        return;
      }

      logger.info(`Processing ${trackingCodesToProcess.length} tracking codes`);

      const updatePromises = trackingCodesToProcess.map(async (trackingCode) => {
        try {
          await TrackingService.updateTrackingRecord(trackingCode);
          logger.debug(`Successfully updated tracking code: ${trackingCode}`);
        } catch (error) {
          logger.error(`Failed to update tracking code ${trackingCode}:`, error);
        }
      });

      await Promise.allSettled(updatePromises);

      logger.info('Completed scheduled tracking updates');

    } catch (error) {
      logger.error('Error during scheduled tracking updates:', error);
    }
  }

  async processTrackingCodeManually(trackingCode: string): Promise<void> {
    try {
      logger.info(`Manually processing tracking code: ${trackingCode}`);
      await TrackingService.updateTrackingRecord(trackingCode);
      logger.info(`Successfully processed tracking code: ${trackingCode}`);
    } catch (error) {
      logger.error(`Failed to manually process tracking code ${trackingCode}:`, error);
      throw error;
    }
  }

  getStatus(): { running: boolean; interval: number } {
    return {
      running: this.isRunning,
      interval: config.scheduler.intervalMinutes
    };
  }

  async runOnce(): Promise<void> {
    logger.info('Running scheduler once');
    await this.processTrackingUpdates();
  }
}

export default new SchedulerService();