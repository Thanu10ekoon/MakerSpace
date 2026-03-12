import { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import api from '../api';

export default function InvitationPage() {
  const { token } = useParams();
  const [invitation, setInvitation] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [result, setResult] = useState('');
  const [processing, setProcessing] = useState(false);

  useEffect(() => {
    api
      .get(`/invitations/${token}`)
      .then((res) => setInvitation(res.data))
      .catch((err) =>
        setError(err.response?.data?.error || 'Invitation not found')
      )
      .finally(() => setLoading(false));
  }, [token]);

  const handleAction = async (action) => {
    setProcessing(true);
    try {
      const res = await api.post(`/invitations/${token}`, { action });
      setResult(res.data.message);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to process invitation');
    } finally {
      setProcessing(false);
    }
  };

  if (loading) {
    return (
      <div className="loading-page">
        <div className="spinner" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="auth-container">
        <div className="card text-center">
          <h2>Invitation</h2>
          <div className="alert alert-error mt-2">{error}</div>
        </div>
      </div>
    );
  }

  if (result) {
    return (
      <div className="auth-container">
        <div className="card text-center">
          <h2>Invitation</h2>
          <div className="alert alert-success mt-2">{result}</div>
        </div>
      </div>
    );
  }

  return (
    <div className="auth-container">
      <div className="card text-center">
        <h2>Collaboration Invitation</h2>
        <p className="mt-2">
          <strong>
            {invitation.inviter_first_name} {invitation.inviter_last_name}
          </strong>{' '}
          has invited you to collaborate on the project{' '}
          <strong>&ldquo;{invitation.project_title}&rdquo;</strong>.
        </p>
        {invitation.status === 'pending' ? (
          <div
            style={{
              display: 'flex',
              gap: '0.75rem',
              justifyContent: 'center',
              marginTop: '1.5rem',
            }}
          >
            <button
              className="btn btn-success btn-lg"
              onClick={() => handleAction('accept')}
              disabled={processing}
            >
              Accept
            </button>
            <button
              className="btn btn-danger btn-lg"
              onClick={() => handleAction('reject')}
              disabled={processing}
            >
              Reject
            </button>
          </div>
        ) : (
          <div className="alert alert-info mt-2">
            This invitation has already been {invitation.status}.
          </div>
        )}
      </div>
    </div>
  );
}
