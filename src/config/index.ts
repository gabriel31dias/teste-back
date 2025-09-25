import dotenv from 'dotenv';

dotenv.config();

export const config = {
  port: process.env.PORT || 3000,
  nodeEnv: process.env.NODE_ENV || 'development',

  mongodb: {
    uri: process.env.MONGODB_URI || 'mongodb://localhost:27017/order-tracking'
  },

  kafka: {
    brokers: (process.env.KAFKA_BROKERS || 'localhost:9092').split(','),
    clientId: process.env.KAFKA_CLIENT_ID || 'order-tracking-service',
    groupId: process.env.KAFKA_GROUP_ID || 'tracking-events-group',
    topic: process.env.KAFKA_TOPIC || 'tracking-events'
  },

  carriers: {
    apiUrl: process.env.CARRIERS_API_URL || 'http://api.carriers.com.br/client',
    token: process.env.CARRIERS_API_TOKEN || '',
    timeout: parseInt(process.env.CARRIERS_API_TIMEOUT || '30000')
  },

  scheduler: {
    intervalMinutes: parseInt(process.env.TRACKING_INTERVAL_MINUTES || '30'),
    maxRetries: parseInt(process.env.MAX_RETRIES || '3')
  },

  logging: {
    level: process.env.LOG_LEVEL || 'info'
  }
};

export default config;