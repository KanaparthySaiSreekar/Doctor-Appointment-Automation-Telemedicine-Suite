import sequelize from '../config/database.js';
import Patient from './Patient.js';
import Appointment from './Appointment.js';
import Prescription from './Prescription.js';

// Define associations
Patient.hasMany(Appointment, {
  foreignKey: 'patientId',
  as: 'appointments'
});

Appointment.belongsTo(Patient, {
  foreignKey: 'patientId',
  as: 'patient'
});

Patient.hasMany(Prescription, {
  foreignKey: 'patientId',
  as: 'prescriptions'
});

Prescription.belongsTo(Patient, {
  foreignKey: 'patientId',
  as: 'patient'
});

Appointment.hasMany(Prescription, {
  foreignKey: 'appointmentId',
  as: 'prescriptions'
});

Prescription.belongsTo(Appointment, {
  foreignKey: 'appointmentId',
  as: 'appointment'
});

// Sync database
export const syncDatabase = async (force = false) => {
  try {
    await sequelize.sync({ force });
    console.log('✅ Database synchronized successfully.');
  } catch (error) {
    console.error('❌ Error synchronizing database:', error);
    throw error;
  }
};

export { sequelize, Patient, Appointment, Prescription };
