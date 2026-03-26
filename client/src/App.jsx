import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { SocketProvider } from './context/SocketContext';
import { ChatProvider } from './context/ChatContext';
import { useAuth } from './hooks/useAuth';
import ProtectedRoute from './components/auth/ProtectedRoute';
import Login from './pages/Login';
import Register from './pages/Register';
import CustomerChat from './pages/CustomerChat';
import AgentDashboard from './pages/AgentDashboard';
import NotFound from './pages/NotFound';

function AppRoutes() {
  const { user } = useAuth();

  return (
    <Routes>
      {/* Public routes */}
      <Route
        path="/login"
        element={user ? <Navigate to={user.role === 'agent' ? '/dashboard' : '/chat'} /> : <Login />}
      />
      <Route
        path="/register"
        element={user ? <Navigate to={user.role === 'agent' ? '/dashboard' : '/chat'} /> : <Register />}
      />

      {/* Protected routes */}
      <Route
        path="/chat"
        element={
          <ProtectedRoute allowedRoles={['customer']}>
            <CustomerChat />
          </ProtectedRoute>
        }
      />
      <Route
        path="/dashboard"
        element={
          <ProtectedRoute allowedRoles={['agent']}>
            <AgentDashboard />
          </ProtectedRoute>
        }
      />

      {/* Root redirect */}
      <Route
        path="/"
        element={
          user
            ? <Navigate to={user.role === 'agent' ? '/dashboard' : '/chat'} />
            : <Navigate to="/login" />
        }
      />

      {/* 404 */}
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <SocketProvider>
          <ChatProvider>
            <AppRoutes />
          </ChatProvider>
        </SocketProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
