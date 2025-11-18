import appointmentService from '../services/appointment.service.js';
import googleCalendarService from '../services/google-calendar.service.js';
import razorpayService from '../services/razorpay.service.js';
import whatsappService from '../services/whatsapp.service.js';
import { Appointment, Patient } from '../models/index.js';
import moment from 'moment';

class AppointmentController {
  /**
   * Get available slots for a date
   */
  async getAvailableSlots(req, res) {
    try {
      const { date } = req.query;

      if (!date) {
        return res.status(400).json({ error: 'Date is required' });
      }

      const slots = await googleCalendarService.getAvailableSlots(date);
      return res.status(200).json({ slots });
    } catch (error) {
      console.error('Error fetching slots:', error);
      return res.status(500).json({ error: 'Failed to fetch available slots' });
    }
  }

  /**
   * Create a new appointment
   */
  async createAppointment(req, res) {
    try {
      const appointmentData = req.body;

      // Validate required fields
      if (!appointmentData.patientName || !appointmentData.patientPhone ||
          !appointmentData.appointmentType || !appointmentData.appointmentDate ||
          !appointmentData.appointmentTime || !appointmentData.age ||
          !appointmentData.gender) {
        return res.status(400).json({ error: 'Missing required fields' });
      }

      // Create appointment in draft status
      const appointment = await appointmentService.createAppointment(appointmentData);

      // If online consultation, create payment link
      if (appointmentData.appointmentType === 'Online') {
        const paymentLink = await razorpayService.createPaymentLink(appointment);

        await appointment.update({
          razorpayPaymentLinkId: paymentLink.paymentLinkId,
          razorpayPaymentLinkUrl: paymentLink.paymentLinkUrl,
          paymentAmount: paymentLink.amount
        });

        // Send payment link via WhatsApp
        await whatsappService.sendPaymentLink(
          appointment.patientPhone,
          paymentLink.paymentLinkUrl,
          paymentLink.amount
        );

        return res.status(201).json({
          appointment,
          paymentLink: paymentLink.paymentLinkUrl,
          message: 'Appointment created. Please complete payment to confirm.'
        });
      } else {
        // For offline consultation, confirm immediately
        const confirmedAppointment = await appointmentService.confirmAppointment(appointment.id);

        return res.status(201).json({
          appointment: confirmedAppointment,
          message: 'Appointment confirmed successfully'
        });
      }
    } catch (error) {
      console.error('Error creating appointment:', error);
      return res.status(500).json({ error: 'Failed to create appointment' });
    }
  }

  /**
   * Get appointment by ID
   */
  async getAppointment(req, res) {
    try {
      const { id } = req.params;
      const appointment = await appointmentService.getAppointment(id);

      if (!appointment) {
        return res.status(404).json({ error: 'Appointment not found' });
      }

      return res.status(200).json({ appointment });
    } catch (error) {
      console.error('Error fetching appointment:', error);
      return res.status(500).json({ error: 'Failed to fetch appointment' });
    }
  }

  /**
   * Get appointments for a date range
   */
  async getAppointments(req, res) {
    try {
      const { startDate, endDate, status } = req.query;

      let whereClause = {};

      if (startDate && endDate) {
        whereClause.appointmentDate = {
          [sequelize.Op.between]: [startDate, endDate]
        };
      }

      if (status) {
        whereClause.status = status;
      }

      const appointments = await Appointment.findAll({
        where: whereClause,
        include: [{ model: Patient, as: 'patient' }],
        order: [['appointmentDateTime', 'ASC']]
      });

      return res.status(200).json({ appointments });
    } catch (error) {
      console.error('Error fetching appointments:', error);
      return res.status(500).json({ error: 'Failed to fetch appointments' });
    }
  }

  /**
   * Cancel an appointment
   */
  async cancelAppointment(req, res) {
    try {
      const { id } = req.params;
      const { reason } = req.body;

      const result = await appointmentService.cancelAppointment(id, reason);

      return res.status(200).json({
        appointment: result.appointment,
        refund: result.refundInfo,
        message: 'Appointment cancelled successfully'
      });
    } catch (error) {
      console.error('Error cancelling appointment:', error);
      return res.status(400).json({ error: error.message });
    }
  }

  /**
   * Mark appointment as completed
   */
  async completeAppointment(req, res) {
    try {
      const { id } = req.params;
      const appointment = await appointmentService.completeAppointment(id);

      return res.status(200).json({
        appointment,
        message: 'Appointment marked as completed'
      });
    } catch (error) {
      console.error('Error completing appointment:', error);
      return res.status(500).json({ error: error.message });
    }
  }

  /**
   * Mark appointment as no-show
   */
  async markNoShow(req, res) {
    try {
      const { id } = req.params;
      const appointment = await appointmentService.markNoShow(id);

      return res.status(200).json({
        appointment,
        message: 'Appointment marked as no-show'
      });
    } catch (error) {
      console.error('Error marking no-show:', error);
      return res.status(500).json({ error: error.message });
    }
  }

  /**
   * Get today's appointments
   */
  async getTodayAppointments(req, res) {
    try {
      const today = moment().format('YYYY-MM-DD');

      const appointments = await Appointment.findAll({
        where: {
          appointmentDate: today,
          status: ['Confirmed', 'Completed']
        },
        include: [{ model: Patient, as: 'patient' }],
        order: [['appointmentTime', 'ASC']]
      });

      return res.status(200).json({ appointments });
    } catch (error) {
      console.error('Error fetching today\'s appointments:', error);
      return res.status(500).json({ error: 'Failed to fetch appointments' });
    }
  }
}

export default new AppointmentController();
