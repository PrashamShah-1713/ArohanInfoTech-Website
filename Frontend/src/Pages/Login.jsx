import { useContext, useEffect, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { ArrowRight, LockKeyhole } from 'lucide-react'
import styles from '../Styles/login.module.css'
import SEOTags from '../Components/SEOTags.jsx'
import Notification from '../Components/Notification.jsx'
import { AuthContext } from '../contexts/AuthContextValue.js'
import { api } from '../api.js'

const Login = () => {
  const { user, setUser, loadingAuth, error, loginWithRedirect } = useContext(AuthContext)
  const [username, setUsername] = useState('')
  const [userpassword, setUserpassword] = useState('')
  const [notification, setNotification] = useState({ message: '', type: 'info' })
  const [submitting, setSubmitting] = useState(false)
  const [redirecting, setRedirecting] = useState(false)
  const navigate = useNavigate()
  const location = useLocation()
  const from = location.state?.from?.pathname || '/'

  useEffect(() => {
    if (user) navigate(from, { replace: true })
  }, [user, navigate, from])

  const handleSubmit = async (event) => {
    event.preventDefault()
    if (submitting) return

    setSubmitting(true)
    try {
      const response = await api.post('/api/Users/login', { username, userpassword })
      if (!response.data.success || !response.data.user) {
        setNotification({ message: response.data.message || 'Login failed.', type: 'error' })
        return
      }

      setUser(response.data.user)
      navigate(from, { replace: true })
    } catch (requestError) {
      setNotification({
        message: requestError.response?.data?.message ||
          'Unable to connect right now. Please try again.',
        type: 'error',
      })
    } finally {
      setSubmitting(false)
    }
  }

  const startAuth0Login = async () => {
    setRedirecting(true)
    try {
      await loginWithRedirect({ appState: { returnTo: from } })
    } catch (redirectError) {
      setRedirecting(false)
      setNotification({
        message: redirectError.message || 'Unable to start Google sign-in. Please try again.',
        type: 'error',
      })
    }
  }

  return (
    <div className={styles.loginPage}>
      <SEOTags page="login" />
      <div className={styles.loginOverlay}>
        <div className={styles.loginCard}>
          <Notification
            message={notification.message || (error ? `Google sign-in: ${error.message}` : '')}
            type={notification.message ? notification.type : error ? 'error' : 'info'}
            onClose={() => setNotification({ message: '', type: 'info' })}
          />

          <div className={styles.popupHeader}>
            <div className={styles.popupBadge} aria-hidden="true"><LockKeyhole size={22} strokeWidth={2.2} /></div>
            <div>
              <span className={styles.eyebrow}>AROHAN INFOTECH</span>
              <h1>Namaste <span aria-hidden="true">🙏</span></h1>
              <h2>Welcome back</h2>
            </div>
          </div>
          <p className={styles.intro}>Choose your sign-in method to continue.</p>

          <button
            className={styles.authButton}
            type="button"
            onClick={startAuth0Login}
            disabled={loadingAuth || redirecting || submitting}
          >
            <span>{redirecting ? 'Redirecting to Google...' : 'Continue with Google'}</span>
            {!redirecting && <ArrowRight size={18} aria-hidden="true" />}
          </button>

          <div className={styles.divider}><span>OR SIGN IN WITH PASSWORD</span></div>

          <form className={styles.loginDetails} onSubmit={handleSubmit}>
            <label htmlFor="login-username">Username or email</label>
            <input
              id="login-username"
              type="text"
              autoComplete="username"
              placeholder="Enter your username or email"
              value={username}
              onChange={(event) => setUsername(event.target.value)}
              required
            />

            <label htmlFor="login-password">Password</label>
            <input
              id="login-password"
              type="password"
              autoComplete="current-password"
              placeholder="Enter your password"
              value={userpassword}
              onChange={(event) => setUserpassword(event.target.value)}
              required
            />

            <button className={styles.loginBtn} type="submit" disabled={submitting || redirecting}>
              {submitting ? 'Signing in...' : 'Login with existing account'}
            </button>
          </form>

          <div className={styles.utilityRow}>
            <button type="button" className={styles.linkButton} onClick={() => navigate('/forgot-password')}>
              Forgot password?
            </button>
          </div>

          <div className={styles.signupText}>
            <span>New here?</span>
            <button type="button" className={styles.signupLink} onClick={() => navigate('/create-account')}>
              Create an account
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

export default Login
