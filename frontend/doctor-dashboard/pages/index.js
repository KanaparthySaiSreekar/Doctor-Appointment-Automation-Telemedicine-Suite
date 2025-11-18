import { useState, useEffect } from 'react';
import Head from 'next/head';
import moment from 'moment';
import { appointmentsAPI } from '../lib/api';
import AppointmentCard from '../components/AppointmentCard';
import PrescriptionModal from '../components/PrescriptionModal';
import { FiCalendar, FiClock, FiUser, FiVideo } from 'react-icons/fi';

export default function Dashboard() {
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedDate, setSelectedDate] = useState(moment().format('YYYY-MM-DD'));
  const [showPrescriptionModal, setShowPrescriptionModal] = useState(false);
  const [selectedAppointment, setSelectedAppointment] = useState(null);
  const [stats, setStats] = useState({
    today: 0,
    online: 0,
    offline: 0,
    completed: 0
  });

  useEffect(() => {
    fetchAppointments();
  }, [selectedDate]);

  const fetchAppointments = async () => {
    try {
      setLoading(true);
      const response = await appointmentsAPI.getAll({
        startDate: selectedDate,
        endDate: selectedDate,
      });

      const appointmentsData = response.data.appointments;
      setAppointments(appointmentsData);

      // Calculate stats
      const stats = {
        today: appointmentsData.filter(a => a.status === 'Confirmed').length,
        online: appointmentsData.filter(a => a.appointmentType === 'Online').length,
        offline: appointmentsData.filter(a => a.appointmentType === 'Offline').length,
        completed: appointmentsData.filter(a => a.status === 'Completed').length,
      };
      setStats(stats);
    } catch (error) {
      console.error('Error fetching appointments:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleCompleteAppointment = async (id) => {
    try {
      await appointmentsAPI.complete(id);
      fetchAppointments();
    } catch (error) {
      console.error('Error completing appointment:', error);
      alert('Failed to complete appointment');
    }
  };

  const handleNoShow = async (id) => {
    try {
      await appointmentsAPI.markNoShow(id);
      fetchAppointments();
    } catch (error) {
      console.error('Error marking no-show:', error);
      alert('Failed to mark as no-show');
    }
  };

  const handleCreatePrescription = (appointment) => {
    setSelectedAppointment(appointment);
    setShowPrescriptionModal(true);
  };

  const handlePrescriptionCreated = () => {
    setShowPrescriptionModal(false);
    setSelectedAppointment(null);
    fetchAppointments();
  };

  const goToPreviousDay = () => {
    setSelectedDate(moment(selectedDate).subtract(1, 'day').format('YYYY-MM-DD'));
  };

  const goToNextDay = () => {
    setSelectedDate(moment(selectedDate).add(1, 'day').format('YYYY-MM-DD'));
  };

  const goToToday = () => {
    setSelectedDate(moment().format('YYYY-MM-DD'));
  };

  return (
    <>
      <Head>
        <title>Doctor Dashboard - Appointment Management</title>
        <meta name="description" content="Doctor's dashboard for managing appointments" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
      </Head>

      <div className="min-h-screen bg-gray-50">
        {/* Header */}
        <header className="bg-white shadow-sm">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
            <div className="flex justify-between items-center">
              <div>
                <h1 className="text-2xl font-bold text-gray-900">Doctor Dashboard</h1>
                <p className="text-sm text-gray-500 mt-1">
                  {moment(selectedDate).format('dddd, MMMM D, YYYY')}
                </p>
              </div>
              <div className="flex items-center space-x-4">
                <button
                  onClick={goToToday}
                  className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition"
                >
                  Today
                </button>
              </div>
            </div>
          </div>
        </header>

        <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          {/* Stats Cards */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
            <div className="bg-white rounded-lg shadow p-6">
              <div className="flex items-center">
                <div className="p-3 bg-blue-100 rounded-full">
                  <FiCalendar className="text-blue-600 text-xl" />
                </div>
                <div className="ml-4">
                  <p className="text-sm text-gray-500">Today's Appointments</p>
                  <p className="text-2xl font-bold text-gray-900">{stats.today}</p>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-lg shadow p-6">
              <div className="flex items-center">
                <div className="p-3 bg-green-100 rounded-full">
                  <FiVideo className="text-green-600 text-xl" />
                </div>
                <div className="ml-4">
                  <p className="text-sm text-gray-500">Online Consults</p>
                  <p className="text-2xl font-bold text-gray-900">{stats.online}</p>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-lg shadow p-6">
              <div className="flex items-center">
                <div className="p-3 bg-purple-100 rounded-full">
                  <FiUser className="text-purple-600 text-xl" />
                </div>
                <div className="ml-4">
                  <p className="text-sm text-gray-500">Clinic Visits</p>
                  <p className="text-2xl font-bold text-gray-900">{stats.offline}</p>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-lg shadow p-6">
              <div className="flex items-center">
                <div className="p-3 bg-yellow-100 rounded-full">
                  <FiClock className="text-yellow-600 text-xl" />
                </div>
                <div className="ml-4">
                  <p className="text-sm text-gray-500">Completed</p>
                  <p className="text-2xl font-bold text-gray-900">{stats.completed}</p>
                </div>
              </div>
            </div>
          </div>

          {/* Date Navigation */}
          <div className="bg-white rounded-lg shadow p-4 mb-6">
            <div className="flex justify-between items-center">
              <button
                onClick={goToPreviousDay}
                className="px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition"
              >
                ← Previous Day
              </button>
              <h2 className="text-lg font-semibold text-gray-900">
                {moment(selectedDate).format('MMMM D, YYYY')}
              </h2>
              <button
                onClick={goToNextDay}
                className="px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition"
              >
                Next Day →
              </button>
            </div>
          </div>

          {/* Appointments List */}
          <div className="bg-white rounded-lg shadow">
            <div className="p-6 border-b border-gray-200">
              <h2 className="text-xl font-semibold text-gray-900">
                Appointments
              </h2>
            </div>

            <div className="p-6">
              {loading ? (
                <div className="text-center py-12">
                  <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
                  <p className="mt-4 text-gray-500">Loading appointments...</p>
                </div>
              ) : appointments.length === 0 ? (
                <div className="text-center py-12">
                  <p className="text-gray-500">No appointments scheduled for this date.</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {appointments.map((appointment) => (
                    <AppointmentCard
                      key={appointment.id}
                      appointment={appointment}
                      onComplete={handleCompleteAppointment}
                      onNoShow={handleNoShow}
                      onCreatePrescription={handleCreatePrescription}
                    />
                  ))}
                </div>
              )}
            </div>
          </div>
        </main>

        {/* Prescription Modal */}
        {showPrescriptionModal && selectedAppointment && (
          <PrescriptionModal
            appointment={selectedAppointment}
            onClose={() => setShowPrescriptionModal(false)}
            onSuccess={handlePrescriptionCreated}
          />
        )}
      </div>
    </>
  );
}
