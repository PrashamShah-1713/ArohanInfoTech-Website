import { useContext, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import SEOTags from '../Components/SEOTags.jsx'
import styles from '../Styles/login.module.css'
import { AuthContext } from '../contexts/AuthContextValue.js'

const ForgotPassword = () => {
  const { loginWithRedirect, loadingAuth, error } = useContext(AuthContext)
  const [redirecting, setRedirecting] = useState(false)
  const [redirectError, setRedirectError] = useState('')
  const navigate = useNavigate()

  const openAuth0Login = async () => {
    setRedirecting(true)
    try {
      await loginWithRedirect({ authorizationParams: { screen_hint: 'login' } })
    } catch (loginError) {
      setRedirecting(false)
      setRedirectError(loginError.message || 'Unable to open secure sign-in. Please try again.')
    }
  }

  return (
    <div className={styles.loginPage}>
      <SEOTags page="forgotPassword" />
      <div className={styles.loginCard}>
        <h1>Reset Password</h1>
        <h2>Continue with Auth0</h2>
        <p>
          Password resets are managed securely by Auth0. Continue to the sign-in page and choose
          “Forgot password?” there.
        </p>
        {(error || redirectError) && (
          <p role="alert">Authentication error: {error?.message || redirectError}</p>
        )}
        <button className={styles.loginBtn} type="button" onClick={openAuth0Login} disabled={loadingAuth || redirecting}>
          {redirecting ? 'Redirecting...' : 'Continue to secure sign-in'}
        </button>
        <div className={styles.signupText} style={{ marginTop: '18px' }}>
          <span>Remembered your password?</span>
          <button type="button" className={styles.signupLink} onClick={() => navigate('/login')}>Login</button>
        </div>
      </div>
    </div>
  )
}

export default ForgotPassword
