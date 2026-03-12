import { useState, useEffect } from 'react';
import api from '../api';
import CollaboratorSearch from './CollaboratorSearch';

export default function ProjectForm({ project, onSaved }) {
  const [title, setTitle] = useState('');
  const [abstractDesc, setAbstractDesc] = useState('');
  const [detailedDesc, setDetailedDesc] = useState('');
  const [githubUrl, setGithubUrl] = useState('');
  const [youtubeUrl, setYoutubeUrl] = useState('');
  const [photo, setPhoto] = useState(null);
  const [collaborators, setCollaborators] = useState([]);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (project) {
      setTitle(project.title || '');
      setAbstractDesc(project.abstract_description || '');
      setDetailedDesc(project.detailed_description || '');
      setGithubUrl(project.github_url || '');
      setYoutubeUrl(project.youtube_url || '');
    }
  }, [project]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (abstractDesc.length > 300) {
      setError('Abstract description must be under 300 characters');
      return;
    }

    setSaving(true);
    try {
      const formData = new FormData();
      formData.append('title', title);
      formData.append('abstract_description', abstractDesc);
      formData.append('detailed_description', detailedDesc);
      formData.append('github_url', githubUrl);
      formData.append('youtube_url', youtubeUrl);
      if (photo) formData.append('photo', photo);

      if (project) {
        formData.append(
          'new_collaborator_ids',
          JSON.stringify(collaborators.map((c) => c.id))
        );
        await api.put(`/projects/${project.id}`, formData);
      } else {
        formData.append(
          'collaborator_ids',
          JSON.stringify(collaborators.map((c) => c.id))
        );
        await api.post('/projects', formData);
      }

      onSaved();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to save project');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="card">
      <h2 style={{ marginBottom: '1rem' }}>
        {project ? 'Edit Project' : 'Create New Project'}
      </h2>

      {error && <div className="alert alert-error">{error}</div>}

      <div className="form-group">
        <label>Title *</label>
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          required
        />
      </div>

      <div className="form-group">
        <label>Abstract Description *</label>
        <textarea
          value={abstractDesc}
          onChange={(e) => setAbstractDesc(e.target.value)}
          maxLength={300}
          required
          placeholder="Brief description for the project card (max 300 characters)"
        />
        <div className={`char-count ${abstractDesc.length > 300 ? 'over' : ''}`}>
          {abstractDesc.length}/300
        </div>
      </div>

      <div className="form-group">
        <label>Detailed Description</label>
        <textarea
          value={detailedDesc}
          onChange={(e) => setDetailedDesc(e.target.value)}
          rows={6}
          placeholder="Full project description..."
        />
      </div>

      <div className="grid-2">
        <div className="form-group">
          <label>GitHub URL</label>
          <input
            type="url"
            value={githubUrl}
            onChange={(e) => setGithubUrl(e.target.value)}
            placeholder="https://github.com/..."
          />
        </div>
        <div className="form-group">
          <label>YouTube URL</label>
          <input
            type="url"
            value={youtubeUrl}
            onChange={(e) => setYoutubeUrl(e.target.value)}
            placeholder="https://youtube.com/..."
          />
        </div>
      </div>

      <div className="form-group">
        <label>Project Photo</label>
        <input
          type="file"
          accept="image/*"
          onChange={(e) => setPhoto(e.target.files[0])}
        />
      </div>

      <div className="form-group">
        <label>{project ? 'Add New Collaborators' : 'Add Collaborators'}</label>
        <CollaboratorSearch
          selected={collaborators}
          onSelect={(user) => {
            if (!collaborators.find((c) => c.id === user.id)) {
              setCollaborators([...collaborators, user]);
            }
          }}
          onRemove={(userId) => {
            setCollaborators(collaborators.filter((c) => c.id !== userId));
          }}
        />
        <p
          style={{
            fontSize: '0.75rem',
            color: 'var(--text-secondary)',
            marginTop: '0.25rem',
          }}
        >
          Selected collaborators will receive an email invitation to accept.
        </p>
      </div>

      <button
        type="submit"
        className="btn btn-primary btn-lg"
        disabled={saving}
      >
        {saving ? 'Saving...' : project ? 'Update Project' : 'Create Project'}
      </button>
    </form>
  );
}
