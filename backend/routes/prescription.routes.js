import express from 'express';
import prescriptionController from '../controllers/prescription.controller.js';

const router = express.Router();

// Create prescription
router.post('/', prescriptionController.createPrescription);

// Get prescription by ID
router.get('/:id', prescriptionController.getPrescription);

// Get patient prescriptions
router.get('/patient/:patientId', prescriptionController.getPatientPrescriptions);

// Resend prescription
router.post('/:id/resend', prescriptionController.resendPrescription);

// Download prescription
router.get('/:id/download', prescriptionController.downloadPrescription);

export default router;
