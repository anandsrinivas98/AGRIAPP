import { Router } from 'express';
import { MarketController } from './controller';
import { auth } from '../../../middleware/auth';

const router = Router();
const marketController = new MarketController();

// Public server-side proxied live mandi prices (keeps API keys off client binaries)
router.get('/live-prices', marketController.getLivePrices);
router.get('/prices', marketController.getCropPrices);
router.get('/weather', marketController.getWeatherData);

// Protected market endpoints
router.use(auth);
router.get('/labour-alerts', marketController.getLabourAlerts);
router.post('/labour-alerts', marketController.createLabourAlert);

export default router;
