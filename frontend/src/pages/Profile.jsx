import { useNavigate } from 'react-router-dom';
import { useAuth } from '../AuthContext';

export default function Profile() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const signOut = () => {
    logout();
    navigate('/login');
  };

  return (
    <section>
      <p className="eyebrow">The keeper of this ledger</p>
      <h1>Your profile</h1>
      <dl className="paper profile">
        <dt>Name</dt>
        <dd>{user.name}</dd>
        <dt>Email</dt>
        <dd>{user.email}</dd>
        {user.created_at && (
          <>
            <dt>Member since</dt>
            <dd>{new Date(user.created_at).toLocaleDateString()}</dd>
          </>
        )}
      </dl>
      <button onClick={signOut}>Log out</button>
    </section>
  );
}
