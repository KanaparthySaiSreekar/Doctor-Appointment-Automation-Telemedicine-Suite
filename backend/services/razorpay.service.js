import Razorpay from 'razorpay';
import crypto from 'crypto';
import dotenv from 'dotenv';

dotenv.config();

class RazorpayService {
  constructor() {
    this.razorpay = new Razorpay({
      key_id: process.env.RAZORPAY_KEY_ID,
      key_secret: process.env.RAZORPAY_KEY_SECRET
    });
  }

  /**
   * Create a payment link for online consultation
   */
  async createPaymentLink(appointment) {
    try {
      const amount = parseInt(process.env.ONLINE_CONSULTATION_FEE) || 500;

      const paymentLink = await this.razorpay.paymentLink.create({
        amount: amount * 100, // Convert to paise
        currency: 'INR',
        description: `Online Consultation - ${appointment.appointmentDate} ${appointment.appointmentTime}`,
        customer: {
          name: appointment.patientName,
          contact: appointment.patientPhone
        },
        notify: {
          sms: true,
          whatsapp: false // We'll send via our WhatsApp bot
        },
        reminder_enable: true,
        reference_id: appointment.id,
        callback_url: `${process.env.PUBLIC_URL}/payment/callback`,
        callback_method: 'get'
      });

      return {
        paymentLinkId: paymentLink.id,
        paymentLinkUrl: paymentLink.short_url,
        amount: amount
      };
    } catch (error) {
      console.error('Error creating payment link:', error);
      throw error;
    }
  }

  /**
   * Verify webhook signature
   */
  verifyWebhookSignature(body, signature) {
    try {
      const expectedSignature = crypto
        .createHmac('sha256', process.env.RAZORPAY_WEBHOOK_SECRET)
        .update(JSON.stringify(body))
        .digest('hex');

      return expectedSignature === signature;
    } catch (error) {
      console.error('Error verifying webhook signature:', error);
      return false;
    }
  }

  /**
   * Fetch payment details
   */
  async getPayment(paymentId) {
    try {
      const payment = await this.razorpay.payments.fetch(paymentId);
      return payment;
    } catch (error) {
      console.error('Error fetching payment:', error);
      throw error;
    }
  }

  /**
   * Initiate refund
   */
  async createRefund(paymentId, amount = null) {
    try {
      const refundData = {
        payment_id: paymentId
      };

      // If amount is specified, do partial refund
      if (amount) {
        refundData.amount = amount * 100; // Convert to paise
      }

      const refund = await this.razorpay.payments.refund(paymentId, refundData);
      return {
        refundId: refund.id,
        status: refund.status,
        amount: refund.amount / 100 // Convert back to rupees
      };
    } catch (error) {
      console.error('Error creating refund:', error);
      throw error;
    }
  }

  /**
   * Get refund status
   */
  async getRefund(refundId) {
    try {
      const refund = await this.razorpay.refunds.fetch(refundId);
      return refund;
    } catch (error) {
      console.error('Error fetching refund:', error);
      throw error;
    }
  }

  /**
   * Verify payment signature (for direct payment flow)
   */
  verifyPaymentSignature(orderId, paymentId, signature) {
    try {
      const body = orderId + '|' + paymentId;
      const expectedSignature = crypto
        .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
        .update(body)
        .digest('hex');

      return expectedSignature === signature;
    } catch (error) {
      console.error('Error verifying payment signature:', error);
      return false;
    }
  }

  /**
   * Get payment link details
   */
  async getPaymentLink(paymentLinkId) {
    try {
      const paymentLink = await this.razorpay.paymentLink.fetch(paymentLinkId);
      return paymentLink;
    } catch (error) {
      console.error('Error fetching payment link:', error);
      throw error;
    }
  }
}

export default new RazorpayService();
