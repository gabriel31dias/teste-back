import TrackingRecordModel from '../models/TrackingRecord';
import SchedulerJobModel from '../models/SchedulerJob';
import CarriersAPIService from './CarriersAPIService';
import KafkaService from './KafkaService';
import logger from '../utils/logger';
import config from '../config';
import { TrackingRecord, TrackingEvent, KafkaTrackingMessage } from '../types';

export class TrackingService {
  async createTrackingRecord(trackingCode: string): Promise<TrackingRecord> {
    try {
      logger.info(`Creating tracking record for code: ${trackingCode}`);

      const existingRecord = await TrackingRecordModel.findOne({ trackingCode });
      if (existingRecord) {
        logger.info(`Tracking record already exists for code: ${trackingCode}`);
        return existingRecord.toObject();
      }

      const isValidCode = await CarriersAPIService.validateTrackingCode(trackingCode);
      if (!isValidCode) {
        throw new Error(`Invalid tracking code: ${trackingCode}`);
      }

      const events = await CarriersAPIService.getTrackingInfo(trackingCode);

      const trackingRecord = new TrackingRecordModel({
        trackingCode,
        carrier: 'Carriers',
        events,
        lastUpdated: new Date(),
        isActive: true
      });

      const savedRecord = await trackingRecord.save();

      await this.scheduleTrackingUpdate(trackingCode);

      const kafkaMessage: KafkaTrackingMessage = {
        trackingCode,
        carrier: 'Carriers',
        eventType: 'CREATED',
        timestamp: new Date(),
        events
      };

      await KafkaService.publishTrackingEvent(kafkaMessage);

      logger.info(`Successfully created tracking record for code: ${trackingCode}`);
      return savedRecord.toObject();

    } catch (error) {
      logger.error(`Failed to create tracking record for code ${trackingCode}:`, error);
      throw error;
    }
  }

  async updateTrackingRecord(trackingCode: string): Promise<TrackingRecord | null> {
    try {
      logger.info(`Updating tracking record for code: ${trackingCode}`);

      const existingRecord = await TrackingRecordModel.findOne({ trackingCode, isActive: true });
      if (!existingRecord) {
        logger.warn(`No active tracking record found for code: ${trackingCode}`);
        return null;
      }

      const newEvents = await CarriersAPIService.getTrackingInfo(trackingCode);

      const hasNewEvents = this.compareEvents(existingRecord.events, newEvents);
      if (!hasNewEvents) {
        logger.info(`No new events found for tracking code: ${trackingCode}`);
        await this.updateSchedulerJob(trackingCode);
        return existingRecord.toObject();
      }

      existingRecord.events = newEvents;
      existingRecord.lastUpdated = new Date();

      const updatedRecord = await existingRecord.save();

      const eventType = this.determineEventType(newEvents);

      const kafkaMessage: KafkaTrackingMessage = {
        trackingCode,
        carrier: 'Carriers',
        eventType,
        timestamp: new Date(),
        events: newEvents
      };

      await KafkaService.publishTrackingEvent(kafkaMessage);

      if (eventType === 'DELIVERED') {
        await this.deactivateTrackingRecord(trackingCode);
      } else {
        await this.updateSchedulerJob(trackingCode);
      }

      logger.info(`Successfully updated tracking record for code: ${trackingCode}`);
      return updatedRecord.toObject();

    } catch (error) {
      logger.error(`Failed to update tracking record for code ${trackingCode}:`, error);
      await this.handleUpdateError(trackingCode);
      throw error;
    }
  }

  private compareEvents(existingEvents: TrackingEvent[], newEvents: TrackingEvent[]): boolean {
    if (existingEvents.length !== newEvents.length) {
      return true;
    }

    const existingTimestamps = existingEvents.map(e => e.timestamp.getTime()).sort();
    const newTimestamps = newEvents.map(e => e.timestamp.getTime()).sort();

    return !existingTimestamps.every((timestamp, index) => timestamp === newTimestamps[index]);
  }

  private determineEventType(events: TrackingEvent[]): 'CREATED' | 'UPDATED' | 'DELIVERED' | 'ERROR' {
    const latestEvent = events.sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime())[0];

    if (!latestEvent) {
      return 'ERROR';
    }

    const status = latestEvent.status.toLowerCase();
    if (status.includes('entregue') || status.includes('delivered')) {
      return 'DELIVERED';
    }

    return 'UPDATED';
  }

  async getTrackingRecord(trackingCode: string): Promise<TrackingRecord | null> {
    try {
      const record = await TrackingRecordModel.findOne({ trackingCode });
      return record ? record.toObject() : null;
    } catch (error) {
      logger.error(`Failed to get tracking record for code ${trackingCode}:`, error);
      throw error;
    }
  }

  async getAllActiveTrackingRecords(): Promise<TrackingRecord[]> {
    try {
      const records = await TrackingRecordModel.find({ isActive: true });
      return records.map(record => record.toObject());
    } catch (error) {
      logger.error('Failed to get active tracking records:', error);
      throw error;
    }
  }

  private async scheduleTrackingUpdate(trackingCode: string): Promise<void> {
    const nextRun = new Date();
    nextRun.setMinutes(nextRun.getMinutes() + config.scheduler.intervalMinutes);

    const schedulerJob = new SchedulerJobModel({
      trackingCode,
      nextRun,
      retryCount: 0,
      isActive: true
    });

    await schedulerJob.save();
    logger.info(`Scheduled tracking update for code: ${trackingCode} at ${nextRun}`);
  }

  private async updateSchedulerJob(trackingCode: string): Promise<void> {
    const nextRun = new Date();
    nextRun.setMinutes(nextRun.getMinutes() + config.scheduler.intervalMinutes);

    await SchedulerJobModel.updateOne(
      { trackingCode },
      {
        nextRun,
        retryCount: 0
      }
    );
  }

  private async handleUpdateError(trackingCode: string): Promise<void> {
    const job = await SchedulerJobModel.findOne({ trackingCode });
    if (!job) return;

    job.retryCount += 1;

    if (job.retryCount >= config.scheduler.maxRetries) {
      job.isActive = false;
      logger.warn(`Deactivated tracking for code ${trackingCode} after ${job.retryCount} retries`);
    } else {
      const nextRun = new Date();
      nextRun.setMinutes(nextRun.getMinutes() + (job.retryCount * 30));
      job.nextRun = nextRun;
    }

    await job.save();
  }

  async deactivateTrackingRecord(trackingCode: string): Promise<void> {
    await TrackingRecordModel.updateOne(
      { trackingCode },
      { isActive: false }
    );

    await SchedulerJobModel.updateOne(
      { trackingCode },
      { isActive: false }
    );

    logger.info(`Deactivated tracking for delivered package: ${trackingCode}`);
  }

  async getJobsToProcess(): Promise<string[]> {
    const now = new Date();
    const jobs = await SchedulerJobModel.find({
      nextRun: { $lte: now },
      isActive: true
    });

    return jobs.map(job => job.trackingCode);
  }
}

export default new TrackingService();