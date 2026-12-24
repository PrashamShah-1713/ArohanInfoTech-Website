import { useContext, useEffect, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import styles from '../Styles/login.module.css'
import SEOTags from '../Components/SEOTags.jsx'
import { AuthContext } from '../contexts/AuthContextValue.js'

const Login = () => {
  const { user, loadingAuth, error, loginWithRedirect, signup } = useContext(AuthContext)
  const [redirecting, setRedirecting] = useState(false)
  const [redirectError, setRedirectError] = useState('')
  const navigate = useNavigate()
  const location = useLocation()
  const from = location.state?.from?.pathname || '/'

  useEffect(() => {
    if (user) navigate(from, { replace: true })
  }, [user, navigate, from])

  const startLogin = async (createAccount = false) => {
    setRedirecting(true)
    try {
      const options = { appState: { returnTo: from } }
      if (createAccount) {
        await signup(options)
      } else {
        await loginWithRedirect(options)
      }
    } catch (redirectError) {
      setRedirecting(false)
      setRedirectError(redirectError.message || 'Unable to start secure sign-in. Please try again.')
    }
  }

  return (
    <div className={styles.loginPage}>
      <SEOTags page="login" />
      <div className={styles.loginOverlay}>
        <div className={styles.loginCard}>
          <div className={styles.popupHeader}>
            <div className={styles.popupBadge}>🔐</div>
            <div>
              <h1>Namaste 🙏</h1>
              <h2>Welcome to Arohan InfoTech</h2>
            </div>
          </div>
          <p>Sign in to access career opportunities, courses and your dashboard.</p>

          {(error || redirectError) && (
            <p role="alert">Authentication error: {error?.message || redirectError}</p>
          )}

          <div className={styles.loginDetails}>
            <button
              className={styles.loginBtn}
              type="button"
              onClick={() => startLogin()}
              disabled={loadingAuth || redirecting}
            >
              {redirecting ? 'Redirecting...' : 'Continue to login'}
            </button>
          </div>

          <div className={styles.utilityRow}>
            <button type="button" className={styles.linkButton} onClick={() => navigate('/forgot-password')}>
              Forgot password?
            </button>
          </div>

          <div className={styles.divider}><span>OR</span></div>

          <div className={styles.signupText}>
            <span>Don't have an account?</span>
            <button
              type="button"
              className={styles.signupLink}
              onClick={() => startLogin(true)}
              disabled={loadingAuth || redirecting}
            >
              Create Account
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

export default Login