import { useNavigate } from 'react-router-dom';
import LikeButton from './LikeButton';

export default function ProjectCard({ project }) {
  const navigate = useNavigate();

  return (
    <div
      className="project-card"
      onClick={() => navigate(`/projects/${project.id}`)}
    >
      {project.photo_url ? (
        <img
          src={project.photo_url}
          alt={project.title}
          className="project-card-image"
        />
      ) : (
        <div className="project-card-image-placeholder">&#9881;</div>
      )}

      <div className="project-card-body">
        <h3 className="project-card-title">{project.title}</h3>
        <p className="project-card-desc">{project.abstract_description}</p>

        <div className="chips mb-2">
          {project.collaborators?.map((c) => (
            <span key={c.id} className="chip">
              {c.first_name} {c.last_name}
            </span>
          ))}
        </div>

        <div className="project-card-footer">
          <LikeButton
            projectId={project.id}
            initialLiked={project.user_liked}
            initialCount={parseInt(project.like_count) || 0}
          />
          <span
            style={{ fontSize: '0.875rem', color: 'var(--text-secondary)' }}
          >
            {project.comment_count || 0} comments
          </span>
        </div>
      </div>
    </div>
  );
}
