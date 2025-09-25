export interface TrackingEvent {
  timestamp: Date;
  status: string;
  location: string;
  description?: string;
}

export interface TrackingRecord {
  _id?: string;
  trackingCode: string;
  carrier: string;
  events: TrackingEvent[];
  lastUpdated: Date;
  isActive: boolean;
  createdAt: Date;
}

export interface CarriersAPIResponse {
  code: string;
  status: string;
  events: Array<{
    date: string;
    time: string;
    status: string;
    location: string;
    description?: string;
  }>;
}

export interface KafkaTrackingMessage {
  trackingCode: string;
  carrier: string;
  eventType: 'CREATED' | 'UPDATED' | 'DELIVERED' | 'ERROR';
  timestamp: Date;
  events: TrackingEvent[];
}

export interface SchedulerJob {
  trackingCode: string;
  nextRun: Date;
  retryCount: number;
  isActive: boolean;
}

export interface APIError {
  code: string;
  message: string;
  statusCode: number;
}