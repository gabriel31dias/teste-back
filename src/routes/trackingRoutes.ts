import { Router } from 'express';
import TrackingController from '../controllers/TrackingController';

const router = Router();

router.post('/tracking', TrackingController.createTracking);

router.get('/tracking/:trackingCode', TrackingController.getTracking);

router.put('/tracking/:trackingCode', TrackingController.updateTracking);

router.get('/tracking', TrackingController.getAllActiveTracking);

router.delete('/tracking/:trackingCode', TrackingController.deactivateTracking);

router.post('/tracking/:trackingCode/process', TrackingController.processManually);

router.get('/health', TrackingController.getHealthCheck);

router.get('/status', TrackingController.getSystemStatus);

export default router;