import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import api from '../api';

export default function VerifyEmail() {
  const { token } = useParams();
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get(`/auth/verify-email/${token}`)
      .then((res) => setMessage(res.data.message))
      .catch((err) =>
        setError(err.response?.data?.error || 'Verification failed')
      )
      .finally(() => setLoading(false));
  }, [token]);

  if (loading) {
    return (
      <div className="loading-page">
        <div className="spinner" />
      </div>
    );
  }

  return (
    <div className="auth-container">
      <div className="card text-center">
        <h2>Email Verification</h2>
        {message && (
          <>
            <div className="alert alert-success mt-2">{message}</div>
            <Link to="/login" className="btn btn-primary mt-2">
              Go to Login
            </Link>
          </>
        )}
        {error && <div className="alert alert-error mt-2">{error}</div>}
      </div>
    </div>
  );
}
