import { useContext } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { AuthContext } from '../contexts/AuthContextValue.js'

const ProtectedRoute = ({ children, requiredRole }) => {
  const { user, loadingAuth, authUnavailable, refreshAuth } = useContext(AuthContext)
  const location = useLocation()

  if (loadingAuth) {
    return <div role="status" style={{ padding: '2rem', textAlign: 'center' }}>Checking your session...</div>
  }

  if (authUnavailable) {
    return (
      <div role="alert" style={{ maxWidth: '36rem', margin: '4rem auto', padding: '2rem', textAlign: 'center' }}>
        <p>We couldn&apos;t verify your session because the server is temporarily unavailable. Your protected page remains locked.</p>
        <button type="button" onClick={refreshAuth}>Try again</button>
      </div>
    )
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />
  }

  if (requiredRole) {
    const role = String(user.role || '').toLowerCase()
    const targetRole = String(requiredRole || '').toLowerCase()

    if (role !== targetRole) {
      return <Navigate to="/" replace />
    }
  }

  return children
}

export default ProtectedRoute
