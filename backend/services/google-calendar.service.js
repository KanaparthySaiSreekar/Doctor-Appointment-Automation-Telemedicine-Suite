import { google } from 'googleapis';
import dotenv from 'dotenv';
import moment from 'moment-timezone';

dotenv.config();

class GoogleCalendarService {
  constructor() {
    this.oauth2Client = new google.auth.OAuth2(
      process.env.GOOGLE_CLIENT_ID,
      process.env.GOOGLE_CLIENT_SECRET,
      process.env.GOOGLE_REDIRECT_URI
    );

    // Set credentials with refresh token
    this.oauth2Client.setCredentials({
      refresh_token: process.env.GOOGLE_REFRESH_TOKEN
    });

    this.calendar = google.calendar({ version: 'v3', auth: this.oauth2Client });
    this.timezone = process.env.TIMEZONE || 'Asia/Kolkata';
  }

  /**
   * Get available slots for a specific date
   */
  async getAvailableSlots(date) {
    try {
      const startOfDay = moment.tz(date, this.timezone).startOf('day');
      const endOfDay = moment.tz(date, this.timezone).endOf('day');

      // Fetch all events for the day
      const response = await this.calendar.events.list({
        calendarId: process.env.GOOGLE_CALENDAR_ID || 'primary',
        timeMin: startOfDay.toISOString(),
        timeMax: endOfDay.toISOString(),
        singleEvents: true,
        orderBy: 'startTime'
      });

      const bookedSlots = response.data.items.map(event => ({
        start: moment(event.start.dateTime),
        end: moment(event.end.dateTime)
      }));

      // Define working hours (9 AM to 6 PM)
      const workingHoursStart = moment.tz(date, this.timezone).set({ hour: 9, minute: 0, second: 0 });
      const workingHoursEnd = moment.tz(date, this.timezone).set({ hour: 18, minute: 0, second: 0 });

      // Generate 15-minute slots
      const slotDuration = parseInt(process.env.APPOINTMENT_DURATION_MINUTES) || 15;
      const availableSlots = [];
      let currentSlot = workingHoursStart.clone();

      while (currentSlot.isBefore(workingHoursEnd)) {
        const slotEnd = currentSlot.clone().add(slotDuration, 'minutes');

        // Check if slot overlaps with any booked slot
        const isBooked = bookedSlots.some(bookedSlot => {
          return currentSlot.isBefore(bookedSlot.end) && slotEnd.isAfter(bookedSlot.start);
        });

        if (!isBooked) {
          availableSlots.push({
            start: currentSlot.format('HH:mm'),
            end: slotEnd.format('HH:mm'),
            startDateTime: currentSlot.toISOString(),
            endDateTime: slotEnd.toISOString()
          });
        }

        currentSlot.add(slotDuration, 'minutes');
      }

      return availableSlots;
    } catch (error) {
      console.error('Error fetching available slots:', error);
      throw error;
    }
  }

  /**
   * Create a calendar event (appointment)
   */
  async createEvent(appointment) {
    try {
      const startDateTime = moment.tz(
        `${appointment.appointmentDate} ${appointment.appointmentTime}`,
        'YYYY-MM-DD HH:mm',
        this.timezone
      );
      const endDateTime = startDateTime.clone().add(
        parseInt(process.env.APPOINTMENT_DURATION_MINUTES) || 15,
        'minutes'
      );

      const event = {
        summary: `[${appointment.appointmentType}] ${appointment.patientName} - ${appointment.patientPhone}`,
        description: `Patient: ${appointment.patientName}\nPhone: ${appointment.patientPhone}\nType: ${appointment.appointmentType}\nStatus: ${appointment.status}`,
        start: {
          dateTime: startDateTime.toISOString(),
          timeZone: this.timezone
        },
        end: {
          dateTime: endDateTime.toISOString(),
          timeZone: this.timezone
        },
        reminders: {
          useDefault: false,
          overrides: [
            { method: 'popup', minutes: 30 },
            { method: 'popup', minutes: 10 }
          ]
        }
      };

      // Add Google Meet for online consultations
      if (appointment.appointmentType === 'Online') {
        event.conferenceData = {
          createRequest: {
            requestId: `${appointment.id}-${Date.now()}`,
            conferenceSolutionKey: { type: 'hangoutsMeet' }
          }
        };
      }

      const response = await this.calendar.events.insert({
        calendarId: process.env.GOOGLE_CALENDAR_ID || 'primary',
        resource: event,
        conferenceDataVersion: 1
      });

      return {
        eventId: response.data.id,
        meetLink: response.data.hangoutLink || null,
        htmlLink: response.data.htmlLink
      };
    } catch (error) {
      console.error('Error creating calendar event:', error);
      throw error;
    }
  }

  /**
   * Update a calendar event
   */
  async updateEvent(eventId, updates) {
    try {
      // First, get the existing event
      const existingEvent = await this.calendar.events.get({
        calendarId: process.env.GOOGLE_CALENDAR_ID || 'primary',
        eventId: eventId
      });

      // Merge updates with existing event data
      const updatedEvent = {
        ...existingEvent.data,
        ...updates
      };

      const response = await this.calendar.events.update({
        calendarId: process.env.GOOGLE_CALENDAR_ID || 'primary',
        eventId: eventId,
        resource: updatedEvent,
        conferenceDataVersion: 1
      });

      return response.data;
    } catch (error) {
      console.error('Error updating calendar event:', error);
      throw error;
    }
  }

  /**
   * Delete a calendar event
   */
  async deleteEvent(eventId) {
    try {
      await this.calendar.events.delete({
        calendarId: process.env.GOOGLE_CALENDAR_ID || 'primary',
        eventId: eventId
      });
      return true;
    } catch (error) {
      console.error('Error deleting calendar event:', error);
      throw error;
    }
  }

  /**
   * Get event details
   */
  async getEvent(eventId) {
    try {
      const response = await this.calendar.events.get({
        calendarId: process.env.GOOGLE_CALENDAR_ID || 'primary',
        eventId: eventId
      });
      return response.data;
    } catch (error) {
      console.error('Error fetching event:', error);
      throw error;
    }
  }

  /**
   * List events for a date range
   */
  async listEvents(startDate, endDate) {
    try {
      const response = await this.calendar.events.list({
        calendarId: process.env.GOOGLE_CALENDAR_ID || 'primary',
        timeMin: moment.tz(startDate, this.timezone).toISOString(),
        timeMax: moment.tz(endDate, this.timezone).toISOString(),
        singleEvents: true,
        orderBy: 'startTime'
      });
      return response.data.items;
    } catch (error) {
      console.error('Error listing events:', error);
      throw error;
    }
  }
}

export default new GoogleCalendarService();
