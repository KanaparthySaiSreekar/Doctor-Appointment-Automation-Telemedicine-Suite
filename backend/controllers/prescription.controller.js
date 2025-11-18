import prescriptionService from '../services/prescription.service.js';
import whatsappService from '../services/whatsapp.service.js';
import { Prescription, Appointment, Patient } from '../models/index.js';

class PrescriptionController {
  /**
   * Create and send prescription
   */
  async createPrescription(req, res) {
    try {
      const prescriptionData = req.body;

      // Validate required fields
      if (!prescriptionData.appointmentId || !prescriptionData.diagnosis) {
        return res.status(400).json({ error: 'Missing required fields' });
      }

      // Get appointment details
      const appointment = await Appointment.findByPk(prescriptionData.appointmentId, {
        include: [{ model: Patient, as: 'patient' }]
      });

      if (!appointment) {
        return res.status(404).json({ error: 'Appointment not found' });
      }

      // Create prescription record
      const prescription = await Prescription.create({
        appointmentId: appointment.id,
        patientId: appointment.patientId,
        patientName: appointment.patientName,
        patientPhone: appointment.patientPhone,
        diagnosis: prescriptionData.diagnosis,
        medications: prescriptionData.medications || [],
        labTests: prescriptionData.labTests || null,
        advice: prescriptionData.advice || null,
        followUpDate: prescriptionData.followUpDate || null
      });

      // Generate PDF
      const pdfData = {
        id: prescription.id,
        patientName: appointment.patientName,
        patientPhone: appointment.patientPhone,
        patientAge: appointment.patient.age,
        patientGender: appointment.patient.gender,
        diagnosis: prescriptionData.diagnosis,
        medications: prescriptionData.medications || [],
        labTests: prescriptionData.labTests || null,
        advice: prescriptionData.advice || null,
        followUpDate: prescriptionData.followUpDate || null
      };

      const pdfInfo = await prescriptionService.generatePrescriptionPDF(pdfData);

      // Update prescription with PDF path
      await prescription.update({
        pdfPath: pdfInfo.filepath
      });

      // Send PDF to patient via WhatsApp
      try {
        await whatsappService.sendDocument(
          appointment.patientPhone,
          pdfInfo.publicUrl,
          pdfInfo.filename,
          'Your prescription from the doctor'
        );

        await prescription.update({
          sentToPatient: true,
          sentAt: new Date()
        });
      } catch (whatsappError) {
        console.error('Error sending prescription via WhatsApp:', whatsappError);
        // Continue even if WhatsApp sending fails
      }

      return res.status(201).json({
        prescription,
        pdfUrl: pdfInfo.publicUrl,
        message: 'Prescription created and sent successfully'
      });
    } catch (error) {
      console.error('Error creating prescription:', error);
      return res.status(500).json({ error: 'Failed to create prescription' });
    }
  }

  /**
   * Get prescription by ID
   */
  async getPrescription(req, res) {
    try {
      const { id } = req.params;

      const prescription = await Prescription.findByPk(id, {
        include: [
          { model: Patient, as: 'patient' },
          { model: Appointment, as: 'appointment' }
        ]
      });

      if (!prescription) {
        return res.status(404).json({ error: 'Prescription not found' });
      }

      return res.status(200).json({ prescription });
    } catch (error) {
      console.error('Error fetching prescription:', error);
      return res.status(500).json({ error: 'Failed to fetch prescription' });
    }
  }

  /**
   * Get prescriptions for a patient
   */
  async getPatientPrescriptions(req, res) {
    try {
      const { patientId } = req.params;

      const prescriptions = await Prescription.findAll({
        where: { patientId },
        include: [
          { model: Appointment, as: 'appointment' }
        ],
        order: [['createdAt', 'DESC']]
      });

      return res.status(200).json({ prescriptions });
    } catch (error) {
      console.error('Error fetching prescriptions:', error);
      return res.status(500).json({ error: 'Failed to fetch prescriptions' });
    }
  }

  /**
   * Resend prescription to patient
   */
  async resendPrescription(req, res) {
    try {
      const { id } = req.params;

      const prescription = await Prescription.findByPk(id);

      if (!prescription) {
        return res.status(404).json({ error: 'Prescription not found' });
      }

      if (!prescription.pdfPath) {
        return res.status(400).json({ error: 'Prescription PDF not found' });
      }

      const pdfUrl = `${process.env.PUBLIC_URL}/prescriptions/${prescription.pdfPath.split('/').pop()}`;

      await whatsappService.sendDocument(
        prescription.patientPhone,
        pdfUrl,
        prescription.pdfPath.split('/').pop(),
        'Your prescription from the doctor (Resent)'
      );

      return res.status(200).json({ message: 'Prescription resent successfully' });
    } catch (error) {
      console.error('Error resending prescription:', error);
      return res.status(500).json({ error: 'Failed to resend prescription' });
    }
  }

  /**
   * Download prescription PDF
   */
  async downloadPrescription(req, res) {
    try {
      const { id } = req.params;

      const prescription = await Prescription.findByPk(id);

      if (!prescription) {
        return res.status(404).json({ error: 'Prescription not found' });
      }

      if (!prescription.pdfPath) {
        return res.status(400).json({ error: 'Prescription PDF not found' });
      }

      return res.download(prescription.pdfPath);
    } catch (error) {
      console.error('Error downloading prescription:', error);
      return res.status(500).json({ error: 'Failed to download prescription' });
    }
  }
}

export default new PrescriptionController();
