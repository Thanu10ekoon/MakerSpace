import { useState, useEffect } from 'react';
import api from '../api';

export default function BookingList({ userId, onDelete, refreshKey }) {
  const [bookings, setBookings] = useState([]);

  useEffect(() => {
    fetchBookings();
  }, [refreshKey]);

  const fetchBookings = async () => {
    try {
      const res = await api.get('/bookings');
      setBookings(res.data);
    } catch (err) {
      console.error('Failed to fetch bookings:', err);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Cancel this booking?')) return;
    try {
      await api.delete(`/bookings/${id}`);
      onDelete();
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to cancel booking');
    }
  };

  if (bookings.length === 0) {
    return (
      <p style={{ color: 'var(--text-secondary)', padding: '1rem' }}>
        No upcoming bookings.
      </p>
    );
  }

  return (
    <div className="booking-list">
      {bookings.map((booking) => (
        <div key={booking.id} className="booking-item">
          <div>
            <div className="booking-time">
              {new Date(booking.start_time).toLocaleString()} &mdash;{' '}
              {new Date(booking.end_time).toLocaleString()}
            </div>
            <div className="booking-user">
              {booking.first_name} {booking.last_name} (
              {booking.registration_number})
            </div>
          </div>
          {booking.user_id === userId && (
            <button
              className="btn btn-sm btn-danger"
              onClick={() => handleDelete(booking.id)}
            >
              Cancel
            </button>
          )}
        </div>
      ))}
    </div>
  );
}
