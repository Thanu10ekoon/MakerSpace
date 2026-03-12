import { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import api from '../api';
import LikeButton from '../components/LikeButton';
import CommentSection from '../components/CommentSection';

export default function ProjectDetail() {
  const { id } = useParams();
  const [project, setProject] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get(`/projects/${id}`)
      .then((res) => setProject(res.data))
      .catch((err) => setError(err.response?.data?.error || 'Project not found'))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return (
      <div className="loading-page">
        <div className="spinner" />
      </div>
    );
  }

  if (error) return <div className="alert alert-error">{error}</div>;
  if (!project) return null;

  return (
    <div className="project-detail">
      {project.photo_url && (
        <img
          src={project.photo_url}
          alt={project.title}
          className="project-detail-image"
        />
      )}

      <h1>{project.title}</h1>

      <div className="project-meta">
        <span>
          by {project.creator_first_name} {project.creator_last_name}
        </span>
        <span>&middot;</span>
        <span>{new Date(project.created_at).toLocaleDateString()}</span>
      </div>

      <div className="chips mb-2">
        {project.collaborators?.map((c) => (
          <span key={c.id} className="chip">
            {c.first_name} {c.last_name}
          </span>
        ))}
      </div>

      {(project.github_url || project.youtube_url) && (
        <div className="project-links">
          {project.github_url && (
            <a
              href={project.github_url}
              target="_blank"
              rel="noopener noreferrer"
            >
              GitHub Repository
            </a>
          )}
          {project.youtube_url && (
            <a
              href={project.youtube_url}
              target="_blank"
              rel="noopener noreferrer"
            >
              YouTube Video
            </a>
          )}
        </div>
      )}

      <div className="card mb-3">
        <p style={{ whiteSpace: 'pre-wrap' }}>
          {project.detailed_description || project.abstract_description}
        </p>
      </div>

      <LikeButton
        projectId={project.id}
        initialLiked={project.user_liked}
        initialCount={parseInt(project.like_count) || 0}
      />

      <CommentSection projectId={project.id} />
    </div>
  );
}
