import { Navigate } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { useAuth, fetchMe } from '../context/AuthContext';

export default function ProtectedRoute({ children }) {
  const { user, setUser } = useAuth();
  const [loading, setLoading] = useState(Boolean(!user && localStorage.getItem('token')));

  useEffect(() => {
    let mounted = true;
    async function run() {
      try {
        const token = localStorage.getItem('token');
        if (!token) return;
        const me = await fetchMe();
        if (!mounted) return;
        setUser(me.data.user);
      } finally {
        if (mounted) setLoading(false);
      }
    }

    if (!user && localStorage.getItem('token')) run();
    else setLoading(false);

    return () => {
      mounted = false;
    };
  }, [user, setUser]);

  if (loading) return <div>Loading...</div>;
  if (!user) return <Navigate to="/login" replace />;
  return children;
}

