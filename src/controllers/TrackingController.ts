import { Request, Response } from 'express';
import TrackingService from '../services/TrackingService';
import SchedulerService from '../services/SchedulerService';
import CarriersAPIService from '../services/CarriersAPIService';
import KafkaService from '../services/KafkaService';
import EventProcessorService from '../services/EventProcessorService';
import logger from '../utils/logger';

export class TrackingController {
  async createTracking(req: Request, res: Response): Promise<void> {
    try {
      const { trackingCode } = req.body;

      if (!trackingCode) {
        res.status(400).json({
          error: 'Tracking code is required',
          code: 'MISSING_TRACKING_CODE'
        });
        return;
      }

      const trackingRecord = await TrackingService.createTrackingRecord(trackingCode);

      res.status(201).json({
        success: true,
        data: trackingRecord,
        message: 'Tracking record created successfully'
      });

    } catch (error: any) {
      logger.error('Error creating tracking record:', error);

      if (error.message.includes('Invalid tracking code')) {
        res.status(404).json({
          error: 'Invalid tracking code',
          code: 'INVALID_TRACKING_CODE'
        });
        return;
      }

      res.status(500).json({
        error: 'Internal server error',
        code: 'INTERNAL_ERROR'
      });
    }
  }

  async getTracking(req: Request, res: Response): Promise<void> {
    try {
      const { trackingCode } = req.params;

      const trackingRecord = await TrackingService.getTrackingRecord(trackingCode);

      if (!trackingRecord) {
        res.status(404).json({
          error: 'Tracking record not found',
          code: 'TRACKING_NOT_FOUND'
        });
        return;
      }

      res.status(200).json({
        success: true,
        data: trackingRecord
      });

    } catch (error) {
      logger.error('Error getting tracking record:', error);
      res.status(500).json({
        error: 'Internal server error',
        code: 'INTERNAL_ERROR'
      });
    }
  }

  async updateTracking(req: Request, res: Response): Promise<void> {
    try {
      const { trackingCode } = req.params;

      const trackingRecord = await TrackingService.updateTrackingRecord(trackingCode);

      if (!trackingRecord) {
        res.status(404).json({
          error: 'Tracking record not found',
          code: 'TRACKING_NOT_FOUND'
        });
        return;
      }

      res.status(200).json({
        success: true,
        data: trackingRecord,
        message: 'Tracking record updated successfully'
      });

    } catch (error) {
      logger.error('Error updating tracking record:', error);
      res.status(500).json({
        error: 'Internal server error',
        code: 'INTERNAL_ERROR'
      });
    }
  }

  async getAllActiveTracking(req: Request, res: Response): Promise<void> {
    try {
      const trackingRecords = await TrackingService.getAllActiveTrackingRecords();

      res.status(200).json({
        success: true,
        data: trackingRecords,
        count: trackingRecords.length
      });

    } catch (error) {
      logger.error('Error getting active tracking records:', error);
      res.status(500).json({
        error: 'Internal server error',
        code: 'INTERNAL_ERROR'
      });
    }
  }

  async deactivateTracking(req: Request, res: Response): Promise<void> {
    try {
      const { trackingCode } = req.params;

      await TrackingService.deactivateTrackingRecord(trackingCode);

      res.status(200).json({
        success: true,
        message: 'Tracking record deactivated successfully'
      });

    } catch (error) {
      logger.error('Error deactivating tracking record:', error);
      res.status(500).json({
        error: 'Internal server error',
        code: 'INTERNAL_ERROR'
      });
    }
  }

  async processManually(req: Request, res: Response): Promise<void> {
    try {
      const { trackingCode } = req.params;

      await SchedulerService.processTrackingCodeManually(trackingCode);

      res.status(200).json({
        success: true,
        message: 'Tracking code processed manually'
      });

    } catch (error) {
      logger.error('Error processing tracking code manually:', error);
      res.status(500).json({
        error: 'Internal server error',
        code: 'INTERNAL_ERROR'
      });
    }
  }

  async getHealthCheck(req: Request, res: Response): Promise<void> {
    try {
      const checks = {
        database: true,
        carriersAPI: await CarriersAPIService.healthCheck(),
        kafka: await KafkaService.healthCheck(),
        scheduler: SchedulerService.getStatus().running,
        eventProcessor: EventProcessorService.getStatus().running
      };

      const overallHealth = Object.values(checks).every(check => check === true);

      res.status(overallHealth ? 200 : 503).json({
        success: overallHealth,
        timestamp: new Date(),
        checks
      });

    } catch (error) {
      logger.error('Error performing health check:', error);
      res.status(503).json({
        success: false,
        error: 'Health check failed',
        timestamp: new Date()
      });
    }
  }

  async getSystemStatus(req: Request, res: Response): Promise<void> {
    try {
      const activeRecords = await TrackingService.getAllActiveTrackingRecords();
      const jobsToProcess = await TrackingService.getJobsToProcess();

      const status = {
        activeTrackingRecords: activeRecords.length,
        pendingJobs: jobsToProcess.length,
        scheduler: SchedulerService.getStatus(),
        eventProcessor: EventProcessorService.getStatus(),
        timestamp: new Date()
      };

      res.status(200).json({
        success: true,
        data: status
      });

    } catch (error) {
      logger.error('Error getting system status:', error);
      res.status(500).json({
        error: 'Internal server error',
        code: 'INTERNAL_ERROR'
      });
    }
  }
}

export default new TrackingController();