import mongoose, { Schema, Document } from 'mongoose';
import { TrackingRecord, TrackingEvent } from '../types';

const TrackingEventSchema = new Schema<TrackingEvent>({
  timestamp: { type: Date, required: true },
  status: { type: String, required: true },
  location: { type: String, required: true },
  description: { type: String }
}, { _id: false });

const TrackingRecordSchema = new Schema<TrackingRecord>({
  trackingCode: {
    type: String,
    required: true,
    unique: true,
    index: true
  },
  carrier: {
    type: String,
    required: true,
    default: 'Carriers'
  },
  events: [TrackingEventSchema],
  lastUpdated: {
    type: Date,
    default: Date.now
  },
  isActive: {
    type: Boolean,
    default: true
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true
});

TrackingRecordSchema.index({ trackingCode: 1, carrier: 1 });
TrackingRecordSchema.index({ lastUpdated: 1 });
TrackingRecordSchema.index({ isActive: 1 });

export interface TrackingRecordDocument extends TrackingRecord, Document {}

export const TrackingRecordModel = mongoose.model<TrackingRecordDocument>('TrackingRecord', TrackingRecordSchema);

export default TrackingRecordModel;