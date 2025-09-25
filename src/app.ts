import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import trackingRoutes from './routes/trackingRoutes';
import { requestLogger } from './middleware/requestLogger';
import { errorHandler, notFoundHandler } from './middleware/errorHandler';
import logger from './utils/logger';

const app = express();

app.use(helmet());

app.use(cors({
  origin: process.env.CORS_ORIGIN || '*',
  credentials: true
}));

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

app.use(requestLogger);

app.get('/', (req, res) => {
  res.json({
    service: 'Order Tracking Service',
    version: '1.0.0',
    description: 'Microserviço de rastreio de pedidos para integração com API da transportadora Carriers',
    timestamp: new Date(),
    status: 'running'
  });
});

app.use('/api/v1', trackingRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

export default app;