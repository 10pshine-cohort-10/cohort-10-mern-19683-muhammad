import { Navigate, NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../AuthContext';

export default function ProtectedRoute() {
  const { user, loading } = useAuth();
  if (loading) return <p className="status">Opening the ledger…</p>;
  if (!user) return <Navigate to="/login" replace />;

  return (
    <>
      <header className="topbar">
        <NavLink to="/" className="brand">Foolscap</NavLink>
        <nav aria-label="Main">
          <NavLink to="/notes" end>My notes</NavLink>
          <NavLink to="/profile">{user.name}</NavLink>
        </nav>
      </header>
      <main className="page">
        <Outlet />
      </main>
    </>
  );
}
