import express from 'express';
import webhookController from '../controllers/webhook.controller.js';

const router = express.Router();

// WhatsApp webhook verification (GET)
router.get('/whatsapp', webhookController.verifyWhatsApp);

// WhatsApp webhook handler (POST)
router.post('/whatsapp', webhookController.handleWhatsApp);

// Razorpay webhook handler
router.post('/razorpay', webhookController.handleRazorpay);

export default router;
