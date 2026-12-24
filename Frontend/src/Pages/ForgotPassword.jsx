import { useContext, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import SEOTags from '../Components/SEOTags.jsx'
import Notification from '../Components/Notification.jsx'
import styles from '../Styles/login.module.css'
import { AuthContext } from '../contexts/AuthContextValue.js'
import { api } from '../api.js'

const ForgotPassword = () => {
  const { loginWithRedirect, loadingAuth, error: auth0Error } = useContext(AuthContext)
  const navigate = useNavigate()
  const [mode, setMode] = useState('legacy')
  const [username, setUsername] = useState('')
  const [otp, setOtp] = useState('')
  const [resetToken, setResetToken] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [redirecting, setRedirecting] = useState(false)
  const [step, setStep] = useState(1)
  const [message, setMessage] = useState('')
  const [notification, setNotification] = useState({ message: '', type: 'info' })

  const handleSendOtp = async (event) => {
    event.preventDefault()
    const normalizedUsername = username.trim()
    if (!normalizedUsername) {
      setNotification({ message: 'Username or email is required.', type: 'error' })
      return
    }

    setLoading(true)
    try {
      const response = await api.post('/api/Users/send-otp', { username: normalizedUsername })
      setMessage(response.data.message || 'Verification code sent.')
      if (response.data.success) {
        setUsername(normalizedUsername)
        setStep(2)
      }
    } catch (requestError) {
      setNotification({
        message: requestError.response?.data?.message || 'Unable to send a verification code.',
        type: 'error',
      })
    } finally {
      setLoading(false)
    }
  }

  const handleResendOtp = async () => {
    setLoading(true)
    try {
      const response = await api.post('/api/Users/send-otp', { username: username.trim() })
      setMessage(response.data.message || 'Verification code sent.')
    } catch (requestError) {
      setNotification({
        message: requestError.response?.data?.message || 'Unable to resend the verification code.',
        type: 'error',
      })
    } finally {
      setLoading(false)
    }
  }

  const handleVerifyOtp = async (event) => {
    event.preventDefault()
    setLoading(true)
    try {
      const response = await api.post('/api/Users/verify-otp', { username: username.trim(), otp })
      setMessage(response.data.message || 'Code verified.')
      if (response.data.success) {
        setResetToken(response.data.resetToken)
        setStep(3)
      }
    } catch (requestError) {
      setNotification({
        message: requestError.response?.data?.message || 'Unable to verify the code.',
        type: 'error',
      })
    } finally {
      setLoading(false)
    }
  }

  const handleResetPassword = async (event) => {
    event.preventDefault()
    if (newPassword !== confirmPassword) {
      setNotification({ message: 'Passwords do not match.', type: 'error' })
      return
    }
    if (!resetToken) {
      setNotification({ message: 'Verify your code before setting a new password.', type: 'error' })
      return
    }

    setLoading(true)
    try {
      const response = await api.post('/api/Users/forgot-password', {
        username: username.trim(),
        newPassword,
        confirmPassword,
        resetToken,
      })
      setNotification({ message: response.data.message || 'Password updated successfully.', type: 'success' })
      if (response.data.success) navigate('/login')
    } catch (requestError) {
      setNotification({
        message: requestError.response?.data?.message || 'Unable to reset your password.',
        type: 'error',
      })
    } finally {
      setLoading(false)
    }
  }

  const openAuth0Reset = async () => {
    setRedirecting(true)
    try {
      await loginWithRedirect({ authorizationParams: { screen_hint: 'login' } })
    } catch (redirectError) {
      setRedirecting(false)
      setNotification({
        message: redirectError.message || 'Unable to open Auth0 sign-in.',
        type: 'error',
      })
    }
  }

  return (
    <div className={styles.loginPage}>
      <SEOTags page="forgotPassword" />
      <div className={styles.loginCard}>
        <Notification
          message={notification.message || (auth0Error ? `Auth0: ${auth0Error.message}` : '')}
          type={notification.message ? notification.type : auth0Error ? 'error' : 'info'}
          onClose={() => setNotification({ message: '', type: 'info' })}
        />
        <h1>Reset password</h1>
        <h2>{mode === 'legacy' ? 'Existing Arohan account' : 'Auth0 account'}</h2>
        <p>
          {mode === 'legacy'
            ? step === 1 ? 'Enter your username or email to receive a verification code.'
              : step === 2 ? 'Enter the 6-digit code sent to your email.'
                : 'Choose a new password for your account.'
            : 'Continue to Auth0 sign-in and use its “Forgot password?” option.'}
        </p>
        {message && <p role="status">{message}</p>}

        {mode === 'auth0' ? (
          <button className={styles.loginBtn} type="button" onClick={openAuth0Reset}
            disabled={loadingAuth || redirecting}>
            {redirecting ? 'Redirecting...' : 'Continue to Auth0'}
          </button>
        ) : step === 1 ? (
          <form className={styles.loginDetails} onSubmit={handleSendOtp}>
            <label htmlFor="reset-username">Username or email</label>
            <input id="reset-username" type="text" autoComplete="username"
              placeholder="Enter your username or email" value={username}
              onChange={(event) => setUsername(event.target.value)} required />
            <button className={styles.loginBtn} type="submit" disabled={loading}>
              {loading ? 'Sending...' : 'Send verification code'}
            </button>
          </form>
        ) : step === 2 ? (
          <form className={styles.loginDetails} onSubmit={handleVerifyOtp}>
            <label htmlFor="reset-otp">6-digit verification code</label>
            <input id="reset-otp" type="text" inputMode="numeric" autoComplete="one-time-code"
              placeholder="Enter the code" value={otp}
              onChange={(event) => setOtp(event.target.value.replace(/\D/g, '').slice(0, 6))}
              pattern="\d{6}" maxLength={6} required />
            <button className={styles.loginBtn} type="submit" disabled={loading || otp.length !== 6}>
              {loading ? 'Verifying...' : 'Verify code'}
            </button>
            <button className={styles.linkButton} type="button" onClick={handleResendOtp} disabled={loading}>
              Send a new code
            </button>
          </form>
        ) : (
          <form className={styles.loginDetails} onSubmit={handleResetPassword}>
            <label htmlFor="reset-new-password">New password</label>
            <input id="reset-new-password" type="password" autoComplete="new-password"
              minLength={8} value={newPassword} onChange={(event) => setNewPassword(event.target.value)} required />
            <label htmlFor="reset-confirm-password">Confirm new password</label>
            <input id="reset-confirm-password" type="password" autoComplete="new-password"
              minLength={8} value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} required />
            <button className={styles.loginBtn} type="submit" disabled={loading}>
              {loading ? 'Updating...' : 'Update password'}
            </button>
          </form>
        )}

        <div className={styles.divider}><span>OTHER ACCOUNT TYPE</span></div>
        <div className={styles.signupText}>
          <button type="button" className={styles.signupLink}
            onClick={() => setMode(mode === 'legacy' ? 'auth0' : 'legacy')}>
            {mode === 'legacy' ? 'Reset an Auth0 password' : 'Reset an existing Arohan account'}
          </button>
        </div>
        <div className={styles.signupText}>
          <span>Remembered your password?</span>
          <button type="button" className={styles.signupLink} onClick={() => navigate('/login')}>Log in</button>
        </div>
      </div>
    </div>
  )
}

export default ForgotPassword
