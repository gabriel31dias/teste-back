import axios, { AxiosInstance, AxiosResponse } from 'axios';
import config from '../config';
import logger from '../utils/logger';
import { CarriersAPIResponse, TrackingEvent, APIError } from '../types';

export class CarriersAPIService {
  private apiClient: AxiosInstance;

  constructor() {
    this.apiClient = axios.create({
      baseURL: config.carriers.apiUrl,
      timeout: config.carriers.timeout,
      headers: {
        'Authorization': `Bearer ${config.carriers.token}`,
        'Content-Type': 'application/json'
      }
    });

    this.setupInterceptors();
  }

  private setupInterceptors(): void {
    this.apiClient.interceptors.request.use(
      (config) => {
        logger.debug(`Making request to: ${config.url}`);
        return config;
      },
      (error) => {
        logger.error('Request interceptor error:', error);
        return Promise.reject(error);
      }
    );

    this.apiClient.interceptors.response.use(
      (response) => {
        logger.debug(`Response received from: ${response.config.url}`);
        return response;
      },
      (error) => {
        logger.error('Response interceptor error:', error);
        return Promise.reject(this.handleAPIError(error));
      }
    );
  }

  private handleAPIError(error: any): APIError {
    if (error.response) {
      return {
        code: `CARRIERS_API_${error.response.status}`,
        message: error.response.data?.message || error.message,
        statusCode: error.response.status
      };
    } else if (error.request) {
      return {
        code: 'CARRIERS_API_NO_RESPONSE',
        message: 'No response received from Carriers API',
        statusCode: 0
      };
    } else {
      return {
        code: 'CARRIERS_API_ERROR',
        message: error.message,
        statusCode: 0
      };
    }
  }

  async getTrackingInfo(trackingCode: string): Promise<TrackingEvent[]> {
    try {
      logger.info(`Fetching tracking info for code: ${trackingCode}`);

      const response: AxiosResponse<CarriersAPIResponse> = await this.apiClient.get(
        `/Carriers/Tracking/${trackingCode}`
      );

      if (!response.data || !response.data.events) {
        logger.warn(`No tracking events found for code: ${trackingCode}`);
        return [];
      }

      const events: TrackingEvent[] = response.data.events.map(event => ({
        timestamp: new Date(`${event.date} ${event.time}`),
        status: event.status,
        location: event.location,
        description: event.description
      }));

      logger.info(`Retrieved ${events.length} events for tracking code: ${trackingCode}`);
      return events;

    } catch (error) {
      logger.error(`Failed to fetch tracking info for code ${trackingCode}:`, error);
      throw error;
    }
  }

  async validateTrackingCode(trackingCode: string): Promise<boolean> {
    try {
      await this.getTrackingInfo(trackingCode);
      return true;
    } catch (error: any) {
      if (error.statusCode === 404) {
        return false;
      }
      throw error;
    }
  }

  async healthCheck(): Promise<boolean> {
    try {
      const response = await this.apiClient.get('/health');
      return response.status === 200;
    } catch (error) {
      logger.error('Carriers API health check failed:', error);
      return false;
    }
  }
}

export default new CarriersAPIService();