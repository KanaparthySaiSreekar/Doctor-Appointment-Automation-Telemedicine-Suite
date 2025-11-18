import PDFDocument from 'pdfkit';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import moment from 'moment';
import dotenv from 'dotenv';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

class PrescriptionService {
  constructor() {
    // Ensure the prescriptions directory exists
    this.prescriptionDir = path.join(__dirname, '../generated_prescriptions');
    if (!fs.existsSync(this.prescriptionDir)) {
      fs.mkdirSync(this.prescriptionDir, { recursive: true });
    }
  }

  /**
   * Generate PDF prescription
   */
  async generatePrescriptionPDF(prescriptionData) {
    return new Promise((resolve, reject) => {
      try {
        const filename = `prescription_${prescriptionData.id}_${Date.now()}.pdf`;
        const filepath = path.join(this.prescriptionDir, filename);

        const doc = new PDFDocument({ margin: 50 });
        const writeStream = fs.createWriteStream(filepath);

        doc.pipe(writeStream);

        // Header
        doc.fontSize(20)
          .font('Helvetica-Bold')
          .text(process.env.CLINIC_NAME || 'Medical Clinic', { align: 'center' });

        doc.fontSize(12)
          .font('Helvetica')
          .text(process.env.DOCTOR_NAME || 'Dr. Name', { align: 'center' })
          .text(process.env.CLINIC_ADDRESS || 'Clinic Address', { align: 'center' })
          .text(`Phone: ${process.env.CLINIC_PHONE || 'N/A'} | Email: ${process.env.CLINIC_EMAIL || 'N/A'}`, { align: 'center' })
          .moveDown();

        // Horizontal line
        doc.moveTo(50, doc.y)
          .lineTo(550, doc.y)
          .stroke()
          .moveDown();

        // Prescription Header
        doc.fontSize(16)
          .font('Helvetica-Bold')
          .text('PRESCRIPTION', { align: 'center' })
          .moveDown();

        // Date
        doc.fontSize(10)
          .font('Helvetica')
          .text(`Date: ${moment().format('DD/MM/YYYY')}`, { align: 'right' })
          .moveDown();

        // Patient Information
        doc.fontSize(12)
          .font('Helvetica-Bold')
          .text('Patient Information:')
          .font('Helvetica')
          .fontSize(10)
          .text(`Name: ${prescriptionData.patientName}`)
          .text(`Phone: ${prescriptionData.patientPhone}`)
          .text(`Age: ${prescriptionData.patientAge || 'N/A'}`)
          .text(`Gender: ${prescriptionData.patientGender || 'N/A'}`)
          .moveDown();

        // Diagnosis
        doc.fontSize(12)
          .font('Helvetica-Bold')
          .text('Diagnosis:')
          .font('Helvetica')
          .fontSize(10)
          .text(prescriptionData.diagnosis, { align: 'justify' })
          .moveDown();

        // Medications
        if (prescriptionData.medications && prescriptionData.medications.length > 0) {
          doc.fontSize(12)
            .font('Helvetica-Bold')
            .text('Medications:')
            .moveDown(0.5);

          prescriptionData.medications.forEach((med, index) => {
            doc.fontSize(10)
              .font('Helvetica-Bold')
              .text(`${index + 1}. ${med.name}`)
              .font('Helvetica')
              .text(`   Dosage: ${med.dosage}`)
              .text(`   Frequency: ${med.frequency}`)
              .text(`   Duration: ${med.duration || 'As prescribed'}`)
              .text(`   Instructions: ${med.instructions || 'Take as directed'}`)
              .moveDown(0.5);
          });
          doc.moveDown();
        }

        // Lab Tests
        if (prescriptionData.labTests) {
          doc.fontSize(12)
            .font('Helvetica-Bold')
            .text('Lab Tests:')
            .font('Helvetica')
            .fontSize(10)
            .text(prescriptionData.labTests)
            .moveDown();
        }

        // Advice
        if (prescriptionData.advice) {
          doc.fontSize(12)
            .font('Helvetica-Bold')
            .text('Advice:')
            .font('Helvetica')
            .fontSize(10)
            .text(prescriptionData.advice, { align: 'justify' })
            .moveDown();
        }

        // Follow-up
        if (prescriptionData.followUpDate) {
          doc.fontSize(12)
            .font('Helvetica-Bold')
            .text(`Follow-up Date: ${moment(prescriptionData.followUpDate).format('DD/MM/YYYY')}`)
            .moveDown();
        }

        // Footer
        doc.moveDown(2)
          .fontSize(10)
          .font('Helvetica-Italic')
          .text('This is a digitally generated prescription.', { align: 'center' })
          .moveDown()
          .fontSize(12)
          .font('Helvetica-Bold')
          .text('_____________________', { align: 'right' })
          .text(`${process.env.DOCTOR_NAME || 'Doctor Signature'}`, { align: 'right' });

        doc.end();

        writeStream.on('finish', () => {
          resolve({
            filepath: filepath,
            filename: filename,
            publicUrl: `${process.env.PUBLIC_URL}/prescriptions/${filename}`
          });
        });

        writeStream.on('error', (error) => {
          reject(error);
        });
      } catch (error) {
        console.error('Error generating prescription PDF:', error);
        reject(error);
      }
    });
  }

  /**
   * Get prescription file path
   */
  getPrescriptionPath(filename) {
    return path.join(this.prescriptionDir, filename);
  }

  /**
   * Delete prescription file
   */
  async deletePrescription(filename) {
    try {
      const filepath = this.getPrescriptionPath(filename);
      if (fs.existsSync(filepath)) {
        fs.unlinkSync(filepath);
        return true;
      }
      return false;
    } catch (error) {
      console.error('Error deleting prescription:', error);
      throw error;
    }
  }
}

export default new PrescriptionService();
