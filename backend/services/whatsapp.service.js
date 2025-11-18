import axios from 'axios';
import dotenv from 'dotenv';

dotenv.config();

const WHATSAPP_API_URL = `https://graph.facebook.com/v18.0/${process.env.WHATSAPP_PHONE_NUMBER_ID}/messages`;
const ACCESS_TOKEN = process.env.WHATSAPP_ACCESS_TOKEN;

class WhatsAppService {
  /**
   * Send a text message to a phone number
   */
  async sendTextMessage(to, message) {
    try {
      const response = await axios.post(
        WHATSAPP_API_URL,
        {
          messaging_product: 'whatsapp',
          to: to,
          type: 'text',
          text: { body: message }
        },
        {
          headers: {
            'Authorization': `Bearer ${ACCESS_TOKEN}`,
            'Content-Type': 'application/json'
          }
        }
      );
      return response.data;
    } catch (error) {
      console.error('Error sending WhatsApp text message:', error.response?.data || error.message);
      throw error;
    }
  }

  /**
   * Send interactive button message
   */
  async sendButtonMessage(to, bodyText, buttons) {
    try {
      const buttonComponents = buttons.map((btn, index) => ({
        type: 'reply',
        reply: {
          id: btn.id || `btn_${index}`,
          title: btn.title
        }
      }));

      const response = await axios.post(
        WHATSAPP_API_URL,
        {
          messaging_product: 'whatsapp',
          to: to,
          type: 'interactive',
          interactive: {
            type: 'button',
            body: { text: bodyText },
            action: {
              buttons: buttonComponents
            }
          }
        },
        {
          headers: {
            'Authorization': `Bearer ${ACCESS_TOKEN}`,
            'Content-Type': 'application/json'
          }
        }
      );
      return response.data;
    } catch (error) {
      console.error('Error sending WhatsApp button message:', error.response?.data || error.message);
      throw error;
    }
  }

  /**
   * Send interactive list message
   */
  async sendListMessage(to, bodyText, buttonText, sections) {
    try {
      const response = await axios.post(
        WHATSAPP_API_URL,
        {
          messaging_product: 'whatsapp',
          to: to,
          type: 'interactive',
          interactive: {
            type: 'list',
            body: { text: bodyText },
            action: {
              button: buttonText,
              sections: sections
            }
          }
        },
        {
          headers: {
            'Authorization': `Bearer ${ACCESS_TOKEN}`,
            'Content-Type': 'application/json'
          }
        }
      );
      return response.data;
    } catch (error) {
      console.error('Error sending WhatsApp list message:', error.response?.data || error.message);
      throw error;
    }
  }

  /**
   * Send a document (PDF) to a phone number
   */
  async sendDocument(to, documentUrl, filename, caption = '') {
    try {
      const response = await axios.post(
        WHATSAPP_API_URL,
        {
          messaging_product: 'whatsapp',
          to: to,
          type: 'document',
          document: {
            link: documentUrl,
            filename: filename,
            caption: caption
          }
        },
        {
          headers: {
            'Authorization': `Bearer ${ACCESS_TOKEN}`,
            'Content-Type': 'application/json'
          }
        }
      );
      return response.data;
    } catch (error) {
      console.error('Error sending WhatsApp document:', error.response?.data || error.message);
      throw error;
    }
  }

  /**
   * Mark a message as read
   */
  async markAsRead(messageId) {
    try {
      const response = await axios.post(
        WHATSAPP_API_URL,
        {
          messaging_product: 'whatsapp',
          status: 'read',
          message_id: messageId
        },
        {
          headers: {
            'Authorization': `Bearer ${ACCESS_TOKEN}`,
            'Content-Type': 'application/json'
          }
        }
      );
      return response.data;
    } catch (error) {
      console.error('Error marking message as read:', error.response?.data || error.message);
      throw error;
    }
  }

  /**
   * Send welcome message with consultation type options
   */
  async sendWelcomeMessage(to) {
    const message = `Welcome to ${process.env.CLINIC_NAME}! 👋\n\nPlease choose your consultation type:`;
    const buttons = [
      { id: 'online_consult', title: '🖥️ Online Consult' },
      { id: 'visit_clinic', title: '🏥 Visit Clinic' }
    ];
    return this.sendButtonMessage(to, message, buttons);
  }

  /**
   * Send appointment confirmation message
   */
  async sendAppointmentConfirmation(to, appointment) {
    const message = `✅ Appointment Confirmed!\n\n` +
      `Type: ${appointment.appointmentType}\n` +
      `Date: ${appointment.appointmentDate}\n` +
      `Time: ${appointment.appointmentTime}\n` +
      `Patient: ${appointment.patientName}\n\n` +
      (appointment.googleMeetLink ? `Meet Link: ${appointment.googleMeetLink}\n\n` : '') +
      `See you soon! 🩺`;
    return this.sendTextMessage(to, message);
  }

  /**
   * Send cancellation confirmation
   */
  async sendCancellationConfirmation(to, isRefund) {
    const message = `❌ Appointment Cancelled\n\n` +
      `Your appointment has been cancelled successfully.\n` +
      (isRefund ? `Refund will be processed within 5-7 business days.` : '') +
      `\n\nFeel free to book another appointment anytime!`;
    return this.sendTextMessage(to, message);
  }

  /**
   * Send payment link
   */
  async sendPaymentLink(to, paymentLink, amount) {
    const message = `💳 Payment Required\n\n` +
      `Amount: ₹${amount}\n` +
      `Please complete your payment using the link below:\n\n` +
      `${paymentLink}\n\n` +
      `⏰ This slot will be held for ${process.env.SLOT_HOLD_TIME_MINUTES} minutes.`;
    return this.sendTextMessage(to, message);
  }
}

export default new WhatsAppService();
