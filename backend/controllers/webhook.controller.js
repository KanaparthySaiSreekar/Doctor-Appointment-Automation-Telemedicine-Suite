import razorpayService from '../services/razorpay.service.js';
import appointmentService from '../services/appointment.service.js';
import whatsappService from '../services/whatsapp.service.js';
import googleCalendarService from '../services/google-calendar.service.js';
import { Appointment } from '../models/index.js';
import moment from 'moment';

class WebhookController {
  /**
   * Handle WhatsApp webhook verification
   */
  async verifyWhatsApp(req, res) {
    try {
      const mode = req.query['hub.mode'];
      const token = req.query['hub.verify_token'];
      const challenge = req.query['hub.challenge'];

      if (mode === 'subscribe' && token === process.env.WHATSAPP_VERIFY_TOKEN) {
        console.log('✅ WhatsApp webhook verified');
        return res.status(200).send(challenge);
      } else {
        return res.status(403).json({ error: 'Verification failed' });
      }
    } catch (error) {
      console.error('WhatsApp verification error:', error);
      return res.status(500).json({ error: 'Internal server error' });
    }
  }

  /**
   * Handle WhatsApp webhook events
   */
  async handleWhatsApp(req, res) {
    try {
      const body = req.body;

      // Respond quickly to WhatsApp
      res.status(200).send('EVENT_RECEIVED');

      // Process webhook asynchronously
      if (body.object === 'whatsapp_business_account') {
        for (const entry of body.entry) {
          for (const change of entry.changes) {
            if (change.value.messages) {
              for (const message of change.value.messages) {
                await this.processWhatsAppMessage(message, change.value);
              }
            }
          }
        }
      }
    } catch (error) {
      console.error('WhatsApp webhook error:', error);
    }
  }

  /**
   * Process individual WhatsApp message
   */
  async processWhatsAppMessage(message, value) {
    try {
      const from = message.from;
      const messageType = message.type;

      // Mark message as read
      await whatsappService.markAsRead(message.id);

      // Handle text messages
      if (messageType === 'text') {
        const text = message.text.body.toLowerCase().trim();

        // Trigger words for starting conversation
        if (['hi', 'hello', 'appointment', 'book'].includes(text)) {
          await whatsappService.sendWelcomeMessage(from);
        }
      }

      // Handle button replies
      if (messageType === 'interactive') {
        const interactiveType = message.interactive.type;

        if (interactiveType === 'button_reply') {
          const buttonId = message.interactive.button_reply.id;
          await this.handleButtonReply(from, buttonId);
        }

        if (interactiveType === 'list_reply') {
          const listId = message.interactive.list_reply.id;
          await this.handleListReply(from, listId, message.interactive.list_reply.title);
        }
      }
    } catch (error) {
      console.error('Error processing WhatsApp message:', error);
    }
  }

  /**
   * Handle button reply interactions
   */
  async handleButtonReply(from, buttonId) {
    try {
      if (buttonId === 'online_consult' || buttonId === 'visit_clinic') {
        const consultType = buttonId === 'online_consult' ? 'Online' : 'Offline';

        // Ask for date selection
        const today = moment();
        const dates = [];
        for (let i = 0; i < 7; i++) {
          const date = today.clone().add(i, 'days');
          dates.push({
            id: date.format('YYYY-MM-DD'),
            title: date.format('DD MMM'),
            description: date.format('dddd')
          });
        }

        await whatsappService.sendListMessage(
          from,
          `Please select a date for your ${consultType} consultation:`,
          'Select Date',
          [{ title: 'Available Dates', rows: dates }]
        );

        // Store consultation type in session (you may want to use Redis or DB for this)
        // For simplicity, we'll handle this in the list reply
      }

      if (buttonId === 'cancel_appointment') {
        // Handle cancellation flow
        await this.handleCancellationRequest(from);
      }
    } catch (error) {
      console.error('Error handling button reply:', error);
    }
  }

  /**
   * Handle list reply interactions
   */
  async handleListReply(from, listId, title) {
    try {
      // Check if it's a date selection
      if (moment(listId, 'YYYY-MM-DD', true).isValid()) {
        const selectedDate = listId;

        // Fetch available slots
        const slots = await googleCalendarService.getAvailableSlots(selectedDate);

        if (slots.length === 0) {
          await whatsappService.sendTextMessage(
            from,
            '❌ No slots available for this date. Please try another date.'
          );
          return;
        }

        // Show available slots
        const slotRows = slots.slice(0, 10).map(slot => ({
          id: `${selectedDate}_${slot.start}`,
          title: `${slot.start} - ${slot.end}`,
          description: 'Available'
        }));

        await whatsappService.sendListMessage(
          from,
          'Please select a time slot:',
          'Select Time',
          [{ title: 'Available Slots', rows: slotRows }]
        );
      }

      // Check if it's a time slot selection
      if (listId.includes('_')) {
        const [date, time] = listId.split('_');
        await this.handleSlotSelection(from, date, time);
      }
    } catch (error) {
      console.error('Error handling list reply:', error);
    }
  }

  /**
   * Handle slot selection and patient info collection
   */
  async handleSlotSelection(from, date, time) {
    try {
      // Request patient information
      await whatsappService.sendTextMessage(
        from,
        `📝 Please provide your details in the following format:\n\nName: [Your Full Name]\nAge: [Your Age]\nGender: [Male/Female/Other]`
      );

      // Store slot selection temporarily (use Redis/DB in production)
      // For now, the flow would continue in message handler
    } catch (error) {
      console.error('Error handling slot selection:', error);
    }
  }

  /**
   * Handle cancellation request
   */
  async handleCancellationRequest(from) {
    try {
      // Find active appointments for this patient
      const appointments = await Appointment.findAll({
        where: {
          patientPhone: from,
          status: 'Confirmed'
        },
        order: [['appointmentDateTime', 'ASC']]
      });

      if (appointments.length === 0) {
        await whatsappService.sendTextMessage(
          from,
          '❌ No active appointments found.'
        );
        return;
      }

      // Show appointments to cancel
      const appointmentRows = appointments.map(apt => ({
        id: `cancel_${apt.id}`,
        title: `${apt.appointmentDate} ${apt.appointmentTime}`,
        description: apt.appointmentType
      }));

      await whatsappService.sendListMessage(
        from,
        'Select appointment to cancel:',
        'Select Appointment',
        [{ title: 'Your Appointments', rows: appointmentRows }]
      );
    } catch (error) {
      console.error('Error handling cancellation request:', error);
    }
  }

  /**
   * Handle Razorpay webhook
   */
  async handleRazorpay(req, res) {
    try {
      const signature = req.headers['x-razorpay-signature'];
      const body = req.body;

      // Verify webhook signature
      const isValid = razorpayService.verifyWebhookSignature(body, signature);

      if (!isValid) {
        console.error('Invalid Razorpay webhook signature');
        return res.status(400).json({ error: 'Invalid signature' });
      }

      const event = body.event;
      const payload = body.payload.payment.entity;

      console.log(`Razorpay webhook event: ${event}`);

      // Handle payment captured event
      if (event === 'payment.captured') {
        const referenceId = payload.notes?.reference_id;

        if (referenceId) {
          // Find appointment
          const appointment = await Appointment.findByPk(referenceId);

          if (appointment) {
            // Update appointment with payment details
            await appointment.update({
              paymentId: payload.id,
              paymentStatus: 'Paid',
              paymentAmount: payload.amount / 100 // Convert paise to rupees
            });

            // Confirm appointment and create calendar event
            await appointmentService.confirmAppointment(referenceId);

            console.log(`✅ Appointment ${referenceId} confirmed after payment`);
          }
        }
      }

      // Handle refund processed event
      if (event === 'refund.processed') {
        const paymentId = payload.payment_id;

        // Find appointment by payment ID
        const appointment = await Appointment.findOne({
          where: { paymentId: paymentId }
        });

        if (appointment) {
          await appointment.update({
            refundStatus: 'Processed'
          });

          console.log(`✅ Refund processed for appointment ${appointment.id}`);
        }
      }

      return res.status(200).json({ status: 'ok' });
    } catch (error) {
      console.error('Razorpay webhook error:', error);
      return res.status(500).json({ error: 'Internal server error' });
    }
  }
}

export default new WebhookController();
