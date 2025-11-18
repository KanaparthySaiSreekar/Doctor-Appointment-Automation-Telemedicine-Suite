import express from 'express';
import appointmentController from '../controllers/appointment.controller.js';

const router = express.Router();

// Get available slots
router.get('/slots', appointmentController.getAvailableSlots);

// Get appointments
router.get('/', appointmentController.getAppointments);

// Get today's appointments
router.get('/today', appointmentController.getTodayAppointments);

// Get appointment by ID
router.get('/:id', appointmentController.getAppointment);

// Create appointment
router.post('/', appointmentController.createAppointment);

// Cancel appointment
router.post('/:id/cancel', appointmentController.cancelAppointment);

// Mark appointment as completed
router.post('/:id/complete', appointmentController.completeAppointment);

// Mark appointment as no-show
router.post('/:id/no-show', appointmentController.markNoShow);

export default router;
