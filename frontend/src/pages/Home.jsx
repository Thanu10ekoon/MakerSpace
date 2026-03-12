import { Link } from 'react-router-dom';

export default function Home() {
  return (
    <div className="hero">
      <h1>Welcome to MakerSpace</h1>
      <p>
        A collaborative workspace for makers, builders, and innovators. Book the
        space, share your projects, and connect with fellow creators.
      </p>
      <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center', flexWrap: 'wrap' }}>
        <Link to="/projects" className="btn btn-primary btn-lg">
          Browse Projects
        </Link>
        <Link to="/signup" className="btn btn-outline btn-lg">
          Join Now
        </Link>
      </div>
    </div>
  );
}
