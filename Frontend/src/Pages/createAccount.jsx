import { useContext, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowLeft, ArrowRight, CheckCircle2, LockKeyhole, MailCheck } from 'lucide-react'
import SEOTags from '../Components/SEOTags.jsx'
import Notification from '../Components/Notification.jsx'
import SignupCaptcha from '../Components/SignupCaptcha.jsx'
import { AuthContext } from '../contexts/AuthContextValue.js'
import { api } from '../api.js'
import styles from '../Styles/CreateAccount.module.css'

const CreateAccount = () => {
  const { setUser, signup, loadingAuth, error: auth0Error } = useContext(AuthContext)
  const navigate = useNavigate()
  const [details, setDetails] = useState({
    username: '',
    useremail: '',
    userpassword: '',
    userconfirmPassword: '',
  })
  const [otp, setOtp] = useState('')
  const [step, setStep] = useState('details')
  const [captchaProof, setCaptchaProof] = useState(null)
  const [captchaKey, setCaptchaKey] = useState(0)
  const [showResendCaptcha, setShowResendCaptcha] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [redirecting, setRedirecting] = useState(false)
  const [notification, setNotification] = useState({ message: '', type: 'info' })

  const updateDetail = (event) => {
    setDetails((current) => ({ ...current, [event.target.name]: event.target.value }))
  }

  const refreshCaptcha = () => {
    setCaptchaProof(null)
    setCaptchaKey((key) => key + 1)
  }

  const startAuth0Signup = async () => {
    setRedirecting(true)
    try {
      await signup({ appState: { returnTo: '/home' } })
    } catch (signupError) {
      setRedirecting(false)
      setNotification({
        message: signupError.message || 'Unable to start Google sign-in. Please try again.',
        type: 'error',
      })
    }
  }

  const requestOtp = async (event) => {
    event.preventDefault()
    if (details.userpassword !== details.userconfirmPassword) {
      setNotification({ message: 'Your passwords do not match.', type: 'error' })
      return
    }
    if (!captchaProof) {
      setNotification({ message: 'Complete the security check to continue.', type: 'error' })
      return
    }

    setSubmitting(true)
    try {
      const response = await api.post('/api/Users/signup/request-otp', { ...details, ...captchaProof })
      setStep('verify')
      setShowResendCaptcha(false)
      setCaptchaProof(null)
      setNotification({ message: response.data.message || 'Verification code sent.', type: 'success' })
    } catch (requestError) {
      refreshCaptcha()
      setNotification({
        message: requestError.response?.data?.message || 'We could not send your verification code.',
        type: 'error',
      })
    } finally {
      setSubmitting(false)
    }
  }

  const verifyOtp = async (event) => {
    event.preventDefault()
    setSubmitting(true)
    try {
      const response = await api.post('/api/Users/signup/verify-otp', {
        useremail: details.useremail,
        otp,
      })
      if (!response.data?.success || !response.data.user) {
        throw new Error(response.data?.message || 'We could not create your account.')
      }
      setUser(response.data.user)
      navigate('/home', { replace: true })
    } catch (requestError) {
      setNotification({
        message: requestError.response?.data?.message || requestError.message ||
          'We could not verify that code. Please try again.',
        type: 'error',
      })
    } finally {
      setSubmitting(false)
    }
  }

  const resendOtp = async () => {
    if (!captchaProof) {
      setNotification({ message: 'Complete the security check to request another code.', type: 'error' })
      return
    }
    setSubmitting(true)
    try {
      const response = await api.post('/api/Users/signup/request-otp', { ...details, ...captchaProof })
      setShowResendCaptcha(false)
      setCaptchaProof(null)
      setNotification({ message: response.data.message || 'A new verification code was sent.', type: 'success' })
    } catch (requestError) {
      refreshCaptcha()
      setNotification({
        message: requestError.response?.data?.message || 'We could not resend the code.',
        type: 'error',
      })
    } finally {
      setSubmitting(false)
    }
  }

  const backToDetails = () => {
    setStep('details')
    setShowResendCaptcha(false)
    setOtp('')
    refreshCaptcha()
  }

  return (
    <main className={styles.createAccountPage}>
      <SEOTags page="createAccount" />
      <div className={styles.backgroundGlow} aria-hidden="true" />
      <section className={styles.createAccountContainer} aria-labelledby="signup-title">
        <img className={styles.brandLogo} src="/Arohan Insta Logo.png" alt="Arohan InfoTech" />
        <div className={styles.eyebrow}>AROHAN INFOTECH</div>
        <h1 id="signup-title">{step === 'details' ? 'Create your account' : 'Check your inbox'}</h1>
        <p className={styles.intro}>
          {step === 'details'
            ? 'Create your account with Google or sign up with your email address.'
            : <>We sent a 6-digit verification code to <strong>{details.useremail}</strong>.</>}
        </p>

        <Notification
          message={notification.message || (auth0Error ? `Google sign-in: ${auth0Error.message}` : '')}
          type={notification.message ? notification.type : auth0Error ? 'error' : 'info'}
          onClose={() => setNotification({ message: '', type: 'info' })}
        />

        {step === 'details' && (
          <>
            <button
              className={`${styles.primaryButton} ${styles.googleButton}`}
              type="button"
              onClick={startAuth0Signup}
              disabled={loadingAuth || redirecting || submitting}
            >
              {redirecting ? 'Connecting to Google...' : 'Create account with Google'}
              {!redirecting && <ArrowRight size={18} aria-hidden="true" />}
            </button>
            <div className={styles.divider}><span>OR SIGN UP WITH EMAIL</span></div>
            <div className={styles.progress} aria-label="Step 1 of 2">
              <div className={`${styles.progressStep} ${styles.progressActive}`}>
                <span>1</span>
                <div><strong>Your details</strong><small>Account information</small></div>
              </div>
              <div className={styles.progressLine} />
              <div className={styles.progressStep}>
                <span>2</span>
                <div><strong>Verify email</strong><small>One-time code</small></div>
              </div>
            </div>
            <form className={styles.form} onSubmit={requestOtp}>
              <div className={styles.field}>
                <label htmlFor="username">Name</label>
                <input type="text" name="username" id="username" autoComplete="name" value={details.username}
                  onChange={updateDetail} placeholder="Enter your full name" minLength={2} maxLength={80} required />
              </div>
              <div className={styles.field}>
                <label htmlFor="useremail">Email address</label>
                <input type="email" name="useremail" id="useremail" autoComplete="email" value={details.useremail}
                  onChange={updateDetail} placeholder="you@example.com" required />
              </div>
              <div className={styles.passwordRow}>
                <div className={styles.field}>
                  <label htmlFor="userpassword">Password</label>
                  <input type="password" name="userpassword" id="userpassword" autoComplete="new-password"
                    value={details.userpassword} onChange={updateDetail} placeholder="At least 8 characters"
                    minLength={8} required />
                </div>
                <div className={styles.field}>
                  <label htmlFor="userconfirmPassword">Confirm password</label>
                  <input type="password" name="userconfirmPassword" id="userconfirmPassword"
                    autoComplete="new-password" value={details.userconfirmPassword} onChange={updateDetail}
                    placeholder="Enter it again" minLength={8} required />
                </div>
              </div>
              <SignupCaptcha key={captchaKey} onProof={setCaptchaProof} className={styles.captcha} />
              <button className={styles.primaryButton} type="submit" disabled={submitting || !captchaProof}>
                {submitting ? 'Sending code...' : 'Continue with email verification'}
                {!submitting && <ArrowRight size={18} />}
              </button>
            </form>
          </>
        )}

        {step === 'verify' && (
          <div className={styles.verificationPanel}>
            <div className={styles.emailIcon}><MailCheck size={25} /></div>
            <form className={styles.form} onSubmit={verifyOtp}>
              <div className={styles.field}>
                <label htmlFor="signup-otp">6-digit verification code</label>
                <input type="text" inputMode="numeric" autoComplete="one-time-code" name="otp" id="signup-otp"
                  value={otp} onChange={(event) => setOtp(event.target.value.replace(/\D/g, '').slice(0, 6))}
                  placeholder="000000" pattern="\d{6}" maxLength={6} className={styles.otpInput} required />
              </div>
              <p className={styles.expiryNote}><LockKeyhole size={14} /> Your code is valid for 10 minutes.</p>
              <button className={styles.primaryButton} type="submit" disabled={submitting || otp.length !== 6}>
                {submitting ? 'Verifying...' : 'Verify email and create account'}
                {!submitting && <CheckCircle2 size={18} />}
              </button>
            </form>
            <div className={styles.resendSection}>
              <span>Did not get the email?</span>
              {!showResendCaptcha ? (
                <button className={styles.textButton} type="button" onClick={() => setShowResendCaptcha(true)}>
                  Send a new code
                </button>
              ) : (
                <div className={styles.resendChallenge}>
                  <SignupCaptcha key={captchaKey} onProof={setCaptchaProof} className={styles.captcha} />
                  <button className={styles.secondaryButton} type="button" onClick={resendOtp}
                    disabled={submitting || !captchaProof}>
                    {submitting ? 'Sending...' : 'Resend verification code'}
                  </button>
                </div>
              )}
            </div>
            <button className={styles.backButton} type="button" onClick={backToDetails}>
              <ArrowLeft size={15} /> Back to account details
            </button>
          </div>
        )}

        <div className={styles.footerNote}>
          <LockKeyhole size={14} />
          <span>Choose Google sign-up or verify your email to create an account with a password.</span>
        </div>
        <p className={styles.loginPrompt}>
          Already have an account? <button type="button" onClick={() => navigate('/login')}>Log in</button>
        </p>
      </section>
    </main>
  )
}

export default CreateAccount
