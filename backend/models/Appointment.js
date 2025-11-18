import { DataTypes } from 'sequelize';
import sequelize from '../config/database.js';

const Appointment = sequelize.define('Appointment', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true
  },
  patientId: {
    type: DataTypes.UUID,
    allowNull: false,
    references: {
      model: 'patients',
      key: 'id'
    }
  },
  patientName: {
    type: DataTypes.STRING(100),
    allowNull: false
  },
  patientPhone: {
    type: DataTypes.STRING(15),
    allowNull: false
  },
  appointmentType: {
    type: DataTypes.ENUM('Online', 'Offline'),
    allowNull: false
  },
  appointmentDate: {
    type: DataTypes.DATEONLY,
    allowNull: false
  },
  appointmentTime: {
    type: DataTypes.TIME,
    allowNull: false
  },
  appointmentDateTime: {
    type: DataTypes.DATE,
    allowNull: false
  },
  status: {
    type: DataTypes.ENUM('Draft', 'Confirmed', 'Completed', 'Cancelled', 'No-Show'),
    defaultValue: 'Draft',
    allowNull: false
  },
  googleEventId: {
    type: DataTypes.STRING(255),
    allowNull: true
  },
  googleMeetLink: {
    type: DataTypes.STRING(500),
    allowNull: true
  },
  paymentId: {
    type: DataTypes.STRING(100),
    allowNull: true
  },
  paymentStatus: {
    type: DataTypes.ENUM('Pending', 'Paid', 'Refunded', 'Failed', 'N/A'),
    defaultValue: 'N/A',
    allowNull: false
  },
  paymentAmount: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: true,
    defaultValue: 0
  },
  razorpayOrderId: {
    type: DataTypes.STRING(100),
    allowNull: true
  },
  razorpayPaymentLinkId: {
    type: DataTypes.STRING(100),
    allowNull: true
  },
  razorpayPaymentLinkUrl: {
    type: DataTypes.STRING(500),
    allowNull: true
  },
  refundId: {
    type: DataTypes.STRING(100),
    allowNull: true
  },
  refundStatus: {
    type: DataTypes.ENUM('None', 'Initiated', 'Processed', 'Failed'),
    defaultValue: 'None',
    allowNull: false
  },
  slotHeldUntil: {
    type: DataTypes.DATE,
    allowNull: true
  },
  cancelledAt: {
    type: DataTypes.DATE,
    allowNull: true
  },
  cancellationReason: {
    type: DataTypes.TEXT,
    allowNull: true
  },
  notes: {
    type: DataTypes.TEXT,
    allowNull: true
  }
}, {
  timestamps: true,
  tableName: 'appointments',
  indexes: [
    {
      fields: ['patientId']
    },
    {
      fields: ['appointmentDateTime']
    },
    {
      fields: ['status']
    },
    {
      fields: ['googleEventId']
    }
  ]
});

export default Appointment;
