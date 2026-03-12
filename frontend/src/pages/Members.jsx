import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../api';
import BookingForm from '../components/BookingForm';
import BookingList from '../components/BookingList';
import ProjectForm from '../components/ProjectForm';

export default function Members() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const [tab, setTab] = useState('bookings');
  const [currentBooking, setCurrentBooking] = useState(null);
  const [myProjects, setMyProjects] = useState([]);
  const [editingProject, setEditingProject] = useState(null);
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    if (!loading && !user) {
      navigate('/login');
    }
  }, [user, loading, navigate]);

  useEffect(() => {
    fetchCurrentBooking();
    if (user) fetchMyProjects();
  }, [user, refreshKey]);

  const fetchCurrentBooking = async () => {
    try {
      const res = await api.get('/bookings/current');
      setCurrentBooking(res.data);
    } catch (err) {
      console.error('Failed to fetch current booking:', err);
    }
  };

  const fetchMyProjects = async () => {
    try {
      const res = await api.get('/projects/my');
      setMyProjects(res.data);
    } catch (err) {
      console.error('Failed to fetch my projects:', err);
    }
  };

  const refresh = () => setRefreshKey((k) => k + 1);

  if (loading) {
    return (
      <div className="loading-page">
        <div className="spinner" />
      </div>
    );
  }

  if (!user) return null;

  return (
    <div className="members-dashboard">
      <h1 className="section-title">Members Dashboard</h1>

      {/* MakerSpace Status */}
      {currentBooking?.active ? (
        <div className="booking-status">
          MakerSpace is open until{' '}
          {new Date(currentBooking.booking.end_time).toLocaleString()} by key
          under {currentBooking.booking.registration_number}
        </div>
      ) : (
        <div className="booking-status closed">
          MakerSpace is currently closed — no active booking.
        </div>
      )}

      {/* Tabs */}
      <div className="tabs">
        <button
          className={`tab ${tab === 'bookings' ? 'active' : ''}`}
          onClick={() => setTab('bookings')}
        >
          Bookings
        </button>
        <button
          className={`tab ${tab === 'create' ? 'active' : ''}`}
          onClick={() => {
            setTab('create');
            setEditingProject(null);
          }}
        >
          New Project
        </button>
        <button
          className={`tab ${tab === 'myprojects' ? 'active' : ''}`}
          onClick={() => setTab('myprojects')}
        >
          My Projects
        </button>
      </div>

      {/* Tab Content */}
      {tab === 'bookings' && (
        <div>
          <BookingForm onBooked={refresh} />
          <h2 className="section-subtitle">Upcoming Bookings</h2>
          <BookingList
            userId={user.id}
            onDelete={refresh}
            refreshKey={refreshKey}
          />
        </div>
      )}

      {tab === 'create' && (
        <ProjectForm onSaved={() => { setTab('myprojects'); refresh(); }} />
      )}

      {tab === 'myprojects' && (
        <div>
          {editingProject ? (
            <>
              <button
                className="btn btn-secondary mb-2"
                onClick={() => setEditingProject(null)}
              >
                &larr; Back to list
              </button>
              <ProjectForm
                project={editingProject}
                onSaved={() => {
                  setEditingProject(null);
                  refresh();
                }}
              />
            </>
          ) : (
            <>
              {myProjects.length === 0 ? (
                <p
                  className="text-center"
                  style={{
                    color: 'var(--text-secondary)',
                    padding: '2rem',
                  }}
                >
                  You haven&apos;t created any projects yet.
                </p>
              ) : (
                <div className="booking-list">
                  {myProjects.map((project) => (
                    <div key={project.id} className="booking-item">
                      <div>
                        <div className="booking-time">{project.title}</div>
                        <div className="booking-user">
                          {project.abstract_description}
                        </div>
                        <div
                          className="booking-user"
                          style={{ fontSize: '0.75rem', marginTop: '0.25rem' }}
                        >
                          {project.like_count} likes &middot;{' '}
                          {project.comment_count} comments
                        </div>
                      </div>
                      <div style={{ display: 'flex', gap: '0.5rem' }}>
                        <button
                          className="btn btn-sm btn-outline"
                          onClick={() => setEditingProject(project)}
                        >
                          Edit
                        </button>
                        <button
                          className="btn btn-sm btn-danger"
                          onClick={async () => {
                            if (window.confirm('Delete this project?')) {
                              try {
                                await api.delete(`/projects/${project.id}`);
                                refresh();
                              } catch (err) {
                                alert(
                                  err.response?.data?.error ||
                                    'Failed to delete project'
                                );
                              }
                            }
                          }}
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
}
