import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../api';

export default function LikeButton({ projectId, initialLiked, initialCount }) {
  const { user } = useAuth();
  const [liked, setLiked] = useState(initialLiked || false);
  const [count, setCount] = useState(initialCount || 0);
  const [loading, setLoading] = useState(false);

  const handleToggle = async (e) => {
    e.stopPropagation();
    if (!user) return;
    setLoading(true);
    try {
      if (liked) {
        const res = await api.delete(`/projects/${projectId}/like`);
        setLiked(res.data.user_liked);
        setCount(res.data.like_count);
      } else {
        const res = await api.post(`/projects/${projectId}/like`);
        setLiked(res.data.user_liked);
        setCount(res.data.like_count);
      }
    } catch (err) {
      console.error('Failed to toggle like:', err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <button
      className={`like-btn ${liked ? 'liked' : ''}`}
      onClick={handleToggle}
      disabled={loading || !user}
      title={user ? (liked ? 'Unlike' : 'Like') : 'Login to like'}
    >
      {liked ? '\u2764\uFE0F' : '\u2661'} {count}
    </button>
  );
}
