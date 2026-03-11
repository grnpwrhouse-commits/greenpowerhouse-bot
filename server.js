import express from 'express';
import { handleWebhookVerification, handleIncomingMessage } from './routes/webhook.js';
import { handleFlyerUpload } from './routes/flyer.js';

const app = express();

// Serve uploaded flyer images (needed for Instagram API — image must be public URL)
app.use('/uploads', express.static('./uploads'));

// Parse JSON for webhook
app.use('/webhook', express.json());
app.get('/webhook', handleWebhookVerification);
app.post('/webhook', handleIncomingMessage);

// Flyer upload endpoint — receives PNG from browser, returns public URL for Instagram
app.post('/upload-flyer', handleFlyerUpload);

app.get('/', (_, res) => res.send('🌿 Green Powerhouse — Sistema Online'));

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`🚀 Servidor Green Powerhouse corriendo en puerto ${PORT}`));
