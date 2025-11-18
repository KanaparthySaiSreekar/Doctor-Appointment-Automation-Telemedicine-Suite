import { DataTypes } from 'sequelize';
import sequelize from '../config/database.js';

const Prescription = sequelize.define('Prescription', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true
  },
  appointmentId: {
    type: DataTypes.UUID,
    allowNull: false,
    references: {
      model: 'appointments',
      key: 'id'
    }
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
  diagnosis: {
    type: DataTypes.TEXT,
    allowNull: false
  },
  medications: {
    type: DataTypes.JSON,
    allowNull: false,
    defaultValue: [],
    comment: 'Array of {name, dosage, frequency, duration, instructions}'
  },
  labTests: {
    type: DataTypes.TEXT,
    allowNull: true
  },
  advice: {
    type: DataTypes.TEXT,
    allowNull: true
  },
  followUpDate: {
    type: DataTypes.DATEONLY,
    allowNull: true
  },
  pdfPath: {
    type: DataTypes.STRING(500),
    allowNull: true
  },
  sentToPatient: {
    type: DataTypes.BOOLEAN,
    defaultValue: false
  },
  sentAt: {
    type: DataTypes.DATE,
    allowNull: true
  }
}, {
  timestamps: true,
  tableName: 'prescriptions',
  indexes: [
    {
      fields: ['appointmentId']
    },
    {
      fields: ['patientId']
    }
  ]
});

export default Prescription;
