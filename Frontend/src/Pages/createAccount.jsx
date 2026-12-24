import { useContext, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowRight, LockKeyhole } from 'lucide-react'
import SEOTags from '../Components/SEOTags.jsx'
import { AuthContext } from '../contexts/AuthContextValue.js'
import styles from '../Styles/CreateAccount.module.css'

const CreateAccount = () => {
  const { signup, loadingAuth, error } = useContext(AuthContext)
  const [redirecting, setRedirecting] = useState(false)
  const [redirectError, setRedirectError] = useState('')
  const navigate = useNavigate()

  const startSignup = async () => {
    setRedirecting(true)
    try {
      await signup({ appState: { returnTo: '/home' } })
    } catch (signupError) {
      setRedirecting(false)
      setRedirectError(signupError.message || 'Unable to start secure signup. Please try again.')
    }
  }

  return (
    <main className={styles.createAccountPage}>
      <SEOTags page="createAccount" />
      <div className={styles.backgroundGlow} aria-hidden="true" />
      <section className={styles.createAccountContainer} aria-labelledby="signup-title">
        <img className={styles.brandLogo} src="/Arohan Insta Logo.png" alt="Arohan InfoTech" />
        <div className={styles.eyebrow}>AROHAN INFOTECH</div>
        <h1 id="signup-title">Create your account</h1>
        <p className={styles.intro}>
          Create your secure account with Auth0. Your email verification and password setup are handled during signup.
        </p>

        {(error || redirectError) && (
          <p role="alert">Authentication error: {error?.message || redirectError}</p>
        )}

        <button
          className={styles.primaryButton}
          type="button"
          onClick={startSignup}
          disabled={loadingAuth || redirecting}
        >
          {redirecting ? 'Redirecting to secure signup...' : 'Continue with Auth0'}
          {!redirecting && <ArrowRight size={18} />}
        </button>

        <div className={styles.footerNote}>
          <LockKeyhole size={14} />
          <span>Your password is managed securely by Auth0.</span>
        </div>
        <p className={styles.loginPrompt}>
          Already have an account? <button type="button" onClick={() => navigate('/login')}>Log in</button>
        </p>
      </section>
    </main>
  )
}

export default CreateAccount
