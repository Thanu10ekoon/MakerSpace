const { v4: uuidv4 } = require('uuid');
const pool = require('../config/db');
const { sendCollaboratorInvitation } = require('../services/emailService');

function parseJsonField(value) {
  if (!value) return [];
  if (Array.isArray(value)) return value;
  if (typeof value === 'string') {
    try { return JSON.parse(value); } catch { return []; }
  }
  return [value];
}

exports.createProject = async (req, res) => {
  try {
    const { title, abstract_description, detailed_description, github_url, youtube_url } = req.body;
    const collaborator_ids = parseJsonField(req.body.collaborator_ids);
    const creatorId = req.userId;

    if (!title || !abstract_description) {
      return res.status(400).json({ error: 'Title and abstract description are required' });
    }

    if (abstract_description.length > 300) {
      return res.status(400).json({ error: 'Abstract description must be under 300 characters' });
    }

    const photoUrl = req.file ? `/uploads/${req.file.filename}` : null;

    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      const projectResult = await client.query(
        `INSERT INTO projects (creator_id, title, abstract_description, detailed_description, github_url, youtube_url, photo_url)
         VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *`,
        [creatorId, title, abstract_description, detailed_description || null, github_url || null, youtube_url || null, photoUrl]
      );

      const project = projectResult.rows[0];

      // Add creator as collaborator automatically
      await client.query(
        'INSERT INTO project_collaborators (project_id, user_id) VALUES ($1, $2)',
        [project.id, creatorId]
      );

      // Send invitations to collaborators
      if (collaborator_ids.length > 0) {
        const creatorResult = await client.query(
          'SELECT first_name, last_name FROM users WHERE id = $1',
          [creatorId]
        );
        const creator = creatorResult.rows[0];
        const inviterName = `${creator.first_name} ${creator.last_name}`;

        for (const inviteeId of collaborator_ids) {
          if (parseInt(inviteeId) === creatorId) continue;

          const token = uuidv4();
          await client.query(
            `INSERT INTO collaborator_invitations (project_id, inviter_id, invitee_id, token)
             VALUES ($1, $2, $3, $4)`,
            [project.id, creatorId, parseInt(inviteeId), token]
          );

          const inviteeResult = await client.query(
            'SELECT email, first_name, last_name FROM users WHERE id = $1',
            [parseInt(inviteeId)]
          );

          if (inviteeResult.rows.length > 0) {
            const invitee = inviteeResult.rows[0];
            try {
              await sendCollaboratorInvitation(
                invitee.email,
                `${invitee.first_name} ${invitee.last_name}`,
                title,
                inviterName,
                token
              );
            } catch (emailErr) {
              console.error('Failed to send collaborator invitation:', emailErr.message);
            }
          }
        }
      }

      await client.query('COMMIT');
      res.status(201).json(project);
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  } catch (err) {
    console.error('Create project error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
};

exports.getProjects = async (req, res) => {
  try {
    const projects = await pool.query(
      `SELECT p.*,
              u.first_name AS creator_first_name,
              u.last_name AS creator_last_name,
              u.registration_number AS creator_reg_number,
              (SELECT COUNT(*) FROM project_likes WHERE project_id = p.id) AS like_count,
              (SELECT COUNT(*) FROM project_comments WHERE project_id = p.id) AS comment_count
       FROM projects p
       JOIN users u ON p.creator_id = u.id
       ORDER BY p.created_at DESC`
    );

    for (const project of projects.rows) {
      const collabs = await pool.query(
        `SELECT u.id, u.first_name, u.last_name, u.registration_number
         FROM project_collaborators pc
         JOIN users u ON pc.user_id = u.id
         WHERE pc.project_id = $1`,
        [project.id]
      );
      project.collaborators = collabs.rows;

      if (req.userId) {
        const liked = await pool.query(
          'SELECT id FROM project_likes WHERE project_id = $1 AND user_id = $2',
          [project.id, req.userId]
        );
        project.user_liked = liked.rows.length > 0;
      }
    }

    res.json(projects.rows);
  } catch (err) {
    console.error('Get projects error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
};

exports.getProject = async (req, res) => {
  try {
    const { id } = req.params;

    const result = await pool.query(
      `SELECT p.*,
              u.first_name AS creator_first_name,
              u.last_name AS creator_last_name,
              u.registration_number AS creator_reg_number,
              (SELECT COUNT(*) FROM project_likes WHERE project_id = p.id) AS like_count
       FROM projects p
       JOIN users u ON p.creator_id = u.id
       WHERE p.id = $1`,
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Project not found' });
    }

    const project = result.rows[0];

    const collabs = await pool.query(
      `SELECT u.id, u.first_name, u.last_name, u.registration_number
       FROM project_collaborators pc
       JOIN users u ON pc.user_id = u.id
       WHERE pc.project_id = $1`,
      [id]
    );
    project.collaborators = collabs.rows;

    if (req.userId) {
      const liked = await pool.query(
        'SELECT id FROM project_likes WHERE project_id = $1 AND user_id = $2',
        [id, req.userId]
      );
      project.user_liked = liked.rows.length > 0;
    }

    res.json(project);
  } catch (err) {
    console.error('Get project error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
};

exports.updateProject = async (req, res) => {
  try {
    const { id } = req.params;
    const { title, abstract_description, detailed_description, github_url, youtube_url } = req.body;
    const new_collaborator_ids = parseJsonField(req.body.new_collaborator_ids);
    const userId = req.userId;

    const project = await pool.query('SELECT * FROM projects WHERE id = $1 AND creator_id = $2', [id, userId]);
    if (project.rows.length === 0) {
      return res.status(404).json({ error: 'Project not found or not authorized' });
    }

    if (abstract_description && abstract_description.length > 300) {
      return res.status(400).json({ error: 'Abstract description must be under 300 characters' });
    }

    const photoUrl = req.file ? `/uploads/${req.file.filename}` : project.rows[0].photo_url;

    const result = await pool.query(
      `UPDATE projects SET title = $1, abstract_description = $2, detailed_description = $3,
       github_url = $4, youtube_url = $5, photo_url = $6, updated_at = NOW()
       WHERE id = $7 RETURNING *`,
      [title, abstract_description, detailed_description || null, github_url || null, youtube_url || null, photoUrl, id]
    );

    // Send new collaborator invitations
    if (new_collaborator_ids.length > 0) {
      const creatorResult = await pool.query(
        'SELECT first_name, last_name FROM users WHERE id = $1',
        [userId]
      );
      const creator = creatorResult.rows[0];
      const inviterName = `${creator.first_name} ${creator.last_name}`;

      for (const inviteeId of new_collaborator_ids) {
        if (parseInt(inviteeId) === userId) continue;

        // Skip if already a collaborator or has pending invitation
        const existing = await pool.query(
          `SELECT id FROM project_collaborators WHERE project_id = $1 AND user_id = $2
           UNION
           SELECT id FROM collaborator_invitations WHERE project_id = $1 AND invitee_id = $2 AND status = 'pending'`,
          [id, parseInt(inviteeId)]
        );
        if (existing.rows.length > 0) continue;

        const token = uuidv4();
        await pool.query(
          `INSERT INTO collaborator_invitations (project_id, inviter_id, invitee_id, token)
           VALUES ($1, $2, $3, $4)`,
          [id, userId, parseInt(inviteeId), token]
        );

        const inviteeResult = await pool.query(
          'SELECT email, first_name, last_name FROM users WHERE id = $1',
          [parseInt(inviteeId)]
        );

        if (inviteeResult.rows.length > 0) {
          const invitee = inviteeResult.rows[0];
          try {
            await sendCollaboratorInvitation(
              invitee.email,
              `${invitee.first_name} ${invitee.last_name}`,
              title,
              inviterName,
              token
            );
          } catch (emailErr) {
            console.error('Failed to send collaborator invitation:', emailErr.message);
          }
        }
      }
    }

    res.json(result.rows[0]);
  } catch (err) {
    console.error('Update project error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
};

exports.deleteProject = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.userId;

    const result = await pool.query(
      'DELETE FROM projects WHERE id = $1 AND creator_id = $2 RETURNING id',
      [id, userId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Project not found or not authorized' });
    }

    res.json({ message: 'Project deleted' });
  } catch (err) {
    console.error('Delete project error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
};

exports.likeProject = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.userId;

    await pool.query(
      'INSERT INTO project_likes (project_id, user_id) VALUES ($1, $2) ON CONFLICT DO NOTHING',
      [id, userId]
    );

    const count = await pool.query('SELECT COUNT(*) FROM project_likes WHERE project_id = $1', [id]);
    res.json({ like_count: parseInt(count.rows[0].count), user_liked: true });
  } catch (err) {
    console.error('Like project error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
};

exports.unlikeProject = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.userId;

    await pool.query(
      'DELETE FROM project_likes WHERE project_id = $1 AND user_id = $2',
      [id, userId]
    );

    const count = await pool.query('SELECT COUNT(*) FROM project_likes WHERE project_id = $1', [id]);
    res.json({ like_count: parseInt(count.rows[0].count), user_liked: false });
  } catch (err) {
    console.error('Unlike project error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
};

exports.getComments = async (req, res) => {
  try {
    const { id } = req.params;

    const result = await pool.query(
      `SELECT c.*, u.first_name, u.last_name, u.registration_number
       FROM project_comments c
       JOIN users u ON c.user_id = u.id
       WHERE c.project_id = $1
       ORDER BY c.created_at ASC`,
      [id]
    );

    res.json(result.rows);
  } catch (err) {
    console.error('Get comments error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
};

exports.addComment = async (req, res) => {
  try {
    const { id } = req.params;
    const { content } = req.body;
    const userId = req.userId;

    if (!content || content.trim().length === 0) {
      return res.status(400).json({ error: 'Comment content is required' });
    }

    const result = await pool.query(
      `INSERT INTO project_comments (project_id, user_id, content)
       VALUES ($1, $2, $3) RETURNING *`,
      [id, userId, content.trim()]
    );

    const comment = result.rows[0];
    const user = await pool.query(
      'SELECT first_name, last_name, registration_number FROM users WHERE id = $1',
      [userId]
    );
    comment.first_name = user.rows[0].first_name;
    comment.last_name = user.rows[0].last_name;
    comment.registration_number = user.rows[0].registration_number;

    res.status(201).json(comment);
  } catch (err) {
    console.error('Add comment error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
};

exports.getInvitation = async (req, res) => {
  try {
    const { token } = req.params;

    const result = await pool.query(
      `SELECT ci.status, ci.created_at, p.title AS project_title,
              u.first_name AS inviter_first_name, u.last_name AS inviter_last_name
       FROM collaborator_invitations ci
       JOIN projects p ON ci.project_id = p.id
       JOIN users u ON ci.inviter_id = u.id
       WHERE ci.token = $1`,
      [token]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Invitation not found' });
    }

    res.json(result.rows[0]);
  } catch (err) {
    console.error('Get invitation error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
};

exports.handleInvitation = async (req, res) => {
  try {
    const { token } = req.params;
    const { action } = req.body;

    if (!['accept', 'reject'].includes(action)) {
      return res.status(400).json({ error: 'Action must be "accept" or "reject"' });
    }

    const invitation = await pool.query(
      `SELECT ci.*, p.title AS project_title
       FROM collaborator_invitations ci
       JOIN projects p ON ci.project_id = p.id
       WHERE ci.token = $1 AND ci.status = 'pending'`,
      [token]
    );

    if (invitation.rows.length === 0) {
      return res.status(404).json({ error: 'Invitation not found or already processed' });
    }

    const inv = invitation.rows[0];

    await pool.query(
      'UPDATE collaborator_invitations SET status = $1 WHERE id = $2',
      [action === 'accept' ? 'accepted' : 'rejected', inv.id]
    );

    if (action === 'accept') {
      await pool.query(
        'INSERT INTO project_collaborators (project_id, user_id) VALUES ($1, $2) ON CONFLICT DO NOTHING',
        [inv.project_id, inv.invitee_id]
      );
    }

    res.json({ message: `Invitation ${action}ed successfully`, project_title: inv.project_title });
  } catch (err) {
    console.error('Handle invitation error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
};

exports.getMyProjects = async (req, res) => {
  try {
    const userId = req.userId;

    const result = await pool.query(
      `SELECT p.*,
              (SELECT COUNT(*) FROM project_likes WHERE project_id = p.id) AS like_count,
              (SELECT COUNT(*) FROM project_comments WHERE project_id = p.id) AS comment_count
       FROM projects p
       WHERE p.creator_id = $1
       ORDER BY p.created_at DESC`,
      [userId]
    );

    res.json(result.rows);
  } catch (err) {
    console.error('Get my projects error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
};
