import { Routes, Route, Link, Outlet } from 'react-router-dom';
import ProtectedRoute from './routes/ProtectedRoute';
import { useAuth } from './context/AuthContext';
import Dashboard from './pages/Dashboard';
import Contacts from './pages/Contacts';
import SharedContacts from './pages/SharedContacts';
import Login from './pages/Login';
import Register from './pages/Register';
import ContactEditor from './pages/ContactEditor';

function Navbar() {
  const { user, logout } = useAuth();
  return (
    <div className="card" style={{ marginBottom: 14 }}>
      <div className="row" style={{ alignItems: 'center' }}>
        <div style={{ flex: 0 }}>
          <Link to="/">AI Contacts</Link>
        </div>
        <div className="row" style={{ flex: 1, justifyContent: 'flex-end', gap: 10 }}>
          <Link to="/contacts">Contacts</Link>
          <Link to="/shared">Shared</Link>
          <button className="btn secondary" onClick={logout}>
            Logout {user?.name ? `(${user.name})` : ''}
          </button>
        </div>
      </div>
    </div>
  );
}

function Layout() {
  return (
    <div>
      <Navbar />
      <Outlet />
    </div>
  );
}

export default function App() {
  return (
    <div className="container">
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />

        <Route path="/" element={<ProtectedRoute><Layout /></ProtectedRoute>}>
          <Route index element={<Dashboard />} />
          <Route path="contacts" element={<Contacts />} />
          <Route path="contacts/new" element={<ContactEditor mode="create" />} />
          <Route path="contacts/:id" element={<ContactEditor mode="edit" />} />
          <Route path="shared" element={<SharedContacts />} />
        </Route>
      </Routes>
    </div>
  );
}

