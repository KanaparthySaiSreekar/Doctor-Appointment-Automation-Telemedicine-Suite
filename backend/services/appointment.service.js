import moment from 'moment-timezone';
import { Appointment, Patient } from '../models/index.js';
import googleCalendarService from './google-calendar.service.js';
import razorpayService from './razorpay.service.js';
import whatsappService from './whatsapp.service.js';
import dotenv from 'dotenv';

dotenv.config();

class AppointmentService {
  /**
   * Create a new appointment (Draft status)
   */
  async createAppointment(appointmentData) {
    try {
      // Create or update patient
      const [patient] = await Patient.findOrCreate({
        where: { phone: appointmentData.patientPhone },
        defaults: {
          name: appointmentData.patientName,
          age: appointmentData.age,
          gender: appointmentData.gender
        }
      });

      // Calculate slot hold time
      const slotHoldMinutes = parseInt(process.env.SLOT_HOLD_TIME_MINUTES) || 5;
      const slotHeldUntil = moment().add(slotHoldMinutes, 'minutes').toDate();

      // Create appointment
      const appointment = await Appointment.create({
        patientId: patient.id,
        patientName: appointmentData.patientName,
        patientPhone: appointmentData.patientPhone,
        appointmentType: appointmentData.appointmentType,
        appointmentDate: appointmentData.appointmentDate,
        appointmentTime: appointmentData.appointmentTime,
        appointmentDateTime: moment.tz(
          `${appointmentData.appointmentDate} ${appointmentData.appointmentTime}`,
          'YYYY-MM-DD HH:mm',
          process.env.TIMEZONE || 'Asia/Kolkata'
        ).toDate(),
        status: 'Draft',
        paymentStatus: appointmentData.appointmentType === 'Online' ? 'Pending' : 'N/A',
        slotHeldUntil: appointmentData.appointmentType === 'Online' ? slotHeldUntil : null,
        notes: appointmentData.notes || null
      });

      return appointment;
    } catch (error) {
      console.error('Error creating appointment:', error);
      throw error;
    }
  }

  /**
   * Confirm appointment and create calendar event
   */
  async confirmAppointment(appointmentId) {
    try {
      const appointment = await Appointment.findByPk(appointmentId);
      if (!appointment) {
        throw new Error('Appointment not found');
      }

      // Create Google Calendar event
      const calendarEvent = await googleCalendarService.createEvent({
        id: appointment.id,
        appointmentType: appointment.appointmentType,
        patientName: appointment.patientName,
        patientPhone: appointment.patientPhone,
        appointmentDate: appointment.appointmentDate,
        appointmentTime: appointment.appointmentTime,
        status: 'Confirmed'
      });

      // Update appointment
      await appointment.update({
        status: 'Confirmed',
        googleEventId: calendarEvent.eventId,
        googleMeetLink: calendarEvent.meetLink,
        paymentStatus: appointment.appointmentType === 'Online' ? 'Paid' : 'N/A'
      });

      // Send confirmation to patient
      await whatsappService.sendAppointmentConfirmation(
        appointment.patientPhone,
        appointment
      );

      return appointment;
    } catch (error) {
      console.error('Error confirming appointment:', error);
      throw error;
    }
  }

  /**
   * Cancel appointment with refund logic
   */
  async cancelAppointment(appointmentId, reason = '') {
    try {
      const appointment = await Appointment.findByPk(appointmentId);
      if (!appointment) {
        throw new Error('Appointment not found');
      }

      if (appointment.status === 'Cancelled') {
        throw new Error('Appointment already cancelled');
      }

      // Check cancellation window
      const appointmentTime = moment(appointment.appointmentDateTime);
      const currentTime = moment();
      const hoursUntilAppointment = appointmentTime.diff(currentTime, 'hours', true);

      const cancellationWindowHours = parseInt(process.env.CANCELLATION_WINDOW_HOURS) || 1;

      if (hoursUntilAppointment < cancellationWindowHours) {
        throw new Error(
          `Cannot cancel appointment. Cancellation must be done at least ${cancellationWindowHours} hour(s) before the appointment time.`
        );
      }

      // Delete Google Calendar event
      if (appointment.googleEventId) {
        await googleCalendarService.deleteEvent(appointment.googleEventId);
      }

      // Process refund for online consultations
      let refundInfo = null;
      if (appointment.appointmentType === 'Online' && appointment.paymentStatus === 'Paid' && appointment.paymentId) {
        try {
          refundInfo = await razorpayService.createRefund(appointment.paymentId);
          await appointment.update({
            refundId: refundInfo.refundId,
            refundStatus: 'Initiated'
          });
        } catch (refundError) {
          console.error('Error processing refund:', refundError);
          // Continue with cancellation even if refund fails
        }
      }

      // Update appointment status
      await appointment.update({
        status: 'Cancelled',
        cancelledAt: new Date(),
        cancellationReason: reason
      });

      // Send cancellation confirmation
      const isRefund = appointment.appointmentType === 'Online' && appointment.paymentStatus === 'Paid';
      await whatsappService.sendCancellationConfirmation(appointment.patientPhone, isRefund);

      return { appointment, refundInfo };
    } catch (error) {
      console.error('Error cancelling appointment:', error);
      throw error;
    }
  }

  /**
   * Get appointment by ID
   */
  async getAppointment(appointmentId) {
    try {
      const appointment = await Appointment.findByPk(appointmentId, {
        include: [{ model: Patient, as: 'patient' }]
      });
      return appointment;
    } catch (error) {
      console.error('Error fetching appointment:', error);
      throw error;
    }
  }

  /**
   * Get appointments for a date range
   */
  async getAppointmentsByDateRange(startDate, endDate) {
    try {
      const appointments = await Appointment.findAll({
        where: {
          appointmentDate: {
            [sequelize.Op.between]: [startDate, endDate]
          }
        },
        include: [{ model: Patient, as: 'patient' }],
        order: [['appointmentDateTime', 'ASC']]
      });
      return appointments;
    } catch (error) {
      console.error('Error fetching appointments:', error);
      throw error;
    }
  }

  /**
   * Clean up expired draft appointments
   */
  async cleanupExpiredDrafts() {
    try {
      const now = new Date();
      const expiredAppointments = await Appointment.findAll({
        where: {
          status: 'Draft',
          slotHeldUntil: {
            [sequelize.Op.lt]: now
          }
        }
      });

      for (const appointment of expiredAppointments) {
        await appointment.update({ status: 'Cancelled', cancellationReason: 'Payment timeout' });
      }

      return expiredAppointments.length;
    } catch (error) {
      console.error('Error cleaning up expired drafts:', error);
      throw error;
    }
  }

  /**
   * Mark appointment as completed
   */
  async completeAppointment(appointmentId) {
    try {
      const appointment = await Appointment.findByPk(appointmentId);
      if (!appointment) {
        throw new Error('Appointment not found');
      }

      await appointment.update({ status: 'Completed' });
      return appointment;
    } catch (error) {
      console.error('Error completing appointment:', error);
      throw error;
    }
  }

  /**
   * Mark appointment as no-show
   */
  async markNoShow(appointmentId) {
    try {
      const appointment = await Appointment.findByPk(appointmentId);
      if (!appointment) {
        throw new Error('Appointment not found');
      }

      await appointment.update({ status: 'No-Show' });
      return appointment;
    } catch (error) {
      console.error('Error marking no-show:', error);
      throw error;
    }
  }
}

export default new AppointmentService();
