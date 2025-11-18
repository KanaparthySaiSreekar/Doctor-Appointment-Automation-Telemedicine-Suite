import { FiVideo, FiMapPin, FiClock, FiUser, FiPhone, FiFileText } from 'react-icons/fi';
import moment from 'moment';

export default function AppointmentCard({ appointment, onComplete, onNoShow, onCreatePrescription }) {
  const isOnline = appointment.appointmentType === 'Online';
  const isCompleted = appointment.status === 'Completed';
  const isConfirmed = appointment.status === 'Confirmed';

  const getStatusColor = (status) => {
    switch (status) {
      case 'Confirmed':
        return 'bg-green-100 text-green-800';
      case 'Completed':
        return 'bg-blue-100 text-blue-800';
      case 'Cancelled':
        return 'bg-red-100 text-red-800';
      case 'No-Show':
        return 'bg-yellow-100 text-yellow-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const handleJoinMeet = () => {
    if (appointment.googleMeetLink) {
      window.open(appointment.googleMeetLink, '_blank');
    }
  };

  return (
    <div className="border border-gray-200 rounded-lg p-6 hover:shadow-md transition">
      <div className="flex justify-between items-start">
        <div className="flex-1">
          {/* Header */}
          <div className="flex items-center space-x-4 mb-4">
            <div className={`p-2 rounded-full ${isOnline ? 'bg-purple-100' : 'bg-blue-100'}`}>
              {isOnline ? (
                <FiVideo className={`${isOnline ? 'text-purple-600' : 'text-blue-600'} text-xl`} />
              ) : (
                <FiMapPin className="text-blue-600 text-xl" />
              )}
            </div>
            <div>
              <h3 className="text-lg font-semibold text-gray-900">{appointment.patientName}</h3>
              <span className={`text-xs px-2 py-1 rounded-full ${getStatusColor(appointment.status)}`}>
                {appointment.status}
              </span>
            </div>
          </div>

          {/* Details */}
          <div className="grid grid-cols-2 gap-4 mb-4">
            <div className="flex items-center text-gray-600">
              <FiClock className="mr-2" />
              <span>{appointment.appointmentTime}</span>
            </div>
            <div className="flex items-center text-gray-600">
              <FiUser className="mr-2" />
              <span>{appointment.appointmentType}</span>
            </div>
            <div className="flex items-center text-gray-600">
              <FiPhone className="mr-2" />
              <span>{appointment.patientPhone}</span>
            </div>
            {appointment.patient && (
              <div className="flex items-center text-gray-600">
                <FiUser className="mr-2" />
                <span>{appointment.patient.age} yrs, {appointment.patient.gender}</span>
              </div>
            )}
          </div>

          {/* Notes */}
          {appointment.notes && (
            <div className="mt-2 p-3 bg-gray-50 rounded-lg">
              <p className="text-sm text-gray-600">
                <strong>Notes:</strong> {appointment.notes}
              </p>
            </div>
          )}
        </div>

        {/* Actions */}
        <div className="flex flex-col space-y-2 ml-4">
          {isOnline && appointment.googleMeetLink && isConfirmed && (
            <button
              onClick={handleJoinMeet}
              className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition flex items-center whitespace-nowrap"
            >
              <FiVideo className="mr-2" />
              Join Meet
            </button>
          )}

          {isConfirmed && (
            <>
              <button
                onClick={() => onCreatePrescription(appointment)}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition flex items-center whitespace-nowrap"
              >
                <FiFileText className="mr-2" />
                Prescription
              </button>
              <button
                onClick={() => onComplete(appointment.id)}
                className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition whitespace-nowrap"
              >
                Complete
              </button>
              <button
                onClick={() => onNoShow(appointment.id)}
                className="px-4 py-2 bg-yellow-600 text-white rounded-lg hover:bg-yellow-700 transition whitespace-nowrap"
              >
                No-Show
              </button>
            </>
          )}
        </div>
      </div>

      {/* Payment Info */}
      {isOnline && (
        <div className="mt-4 pt-4 border-t border-gray-200">
          <div className="flex justify-between items-center text-sm">
            <span className="text-gray-600">Payment Status:</span>
            <span className={`font-semibold ${
              appointment.paymentStatus === 'Paid' ? 'text-green-600' :
              appointment.paymentStatus === 'Refunded' ? 'text-blue-600' :
              'text-yellow-600'
            }`}>
              {appointment.paymentStatus} {appointment.paymentAmount && `(₹${appointment.paymentAmount})`}
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
