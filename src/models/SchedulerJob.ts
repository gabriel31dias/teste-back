import mongoose, { Schema, Document } from 'mongoose';
import { SchedulerJob } from '../types';

const SchedulerJobSchema = new Schema<SchedulerJob>({
  trackingCode: {
    type: String,
    required: true,
    unique: true,
    index: true
  },
  nextRun: {
    type: Date,
    required: true,
    index: true
  },
  retryCount: {
    type: Number,
    default: 0
  },
  isActive: {
    type: Boolean,
    default: true,
    index: true
  }
}, {
  timestamps: true
});

SchedulerJobSchema.index({ nextRun: 1, isActive: 1 });

export interface SchedulerJobDocument extends SchedulerJob, Document {}

export const SchedulerJobModel = mongoose.model<SchedulerJobDocument>('SchedulerJob', SchedulerJobSchema);

export default SchedulerJobModel;