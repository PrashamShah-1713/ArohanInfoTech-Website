import { useContext, useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { ArrowLeft, ArrowRight, CheckCircle2, LockKeyhole, MailCheck, Sparkles } from "lucide-react";
import SEOTags from "../Components/SEOTags.jsx";
import Notification from "../Components/Notification.jsx";
import TurnstileWidget from "../Components/TurnstileWidget.jsx";
import { AuthContext } from "../contexts/AuthContext.jsx";
import styles from "../Styles/CreateAccount.module.css";

const API_BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:3000";
const TURNSTILE_SITE_KEY = import.meta.env.VITE_TURNSTILE_SITE_KEY || "";

const CreateAccount = () => {
  const { setUser } = useContext(AuthContext);
  const navigate = useNavigate();
  const [details, setDetails] = useState({
    username: "",
    useremail: "",
    usermobile: "",
    userpassword: "",
    userconfirmPassword: "",
  });
  const [otp, setOtp] = useState("");
  const [step, setStep] = useState("details");
  const [captchaToken, setCaptchaToken] = useState("");
  const [captchaResetKey, setCaptchaResetKey] = useState(0);
  const [showResendCaptcha, setShowResendCaptcha] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [notification, setNotification] = useState({ message: "", type: "info" });

  const updateDetail = (event) => {
    setDetails((current) => ({ ...current, [event.target.name]: event.target.value }));
  };

  const resetCaptcha = () => {
    setCaptchaToken("");
    setCaptchaResetKey((current) => current + 1);
  };

  const requestOtp = async (event) => {
    event.preventDefault();

    if (details.userpassword !== details.userconfirmPassword) {
      setNotification({ message: "Your passwords do not match.", type: "error" });
      return;
    }

    if (!captchaToken) {
      setNotification({ message: "Complete the security check to continue.", type: "error" });
      return;
    }

    setSubmitting(true);
    try {
      const response = await axios.post(
        `${API_BASE_URL}/api/Users/signup/request-otp`,
        { ...details, captchaToken },
        { withCredentials: true }
      );
      setStep("verify");
      setShowResendCaptcha(false);
      setNotification({ message: response.data.message || "Verification code sent.", type: "success" });
    } catch (error) {
      setNotification({
        message: error.response?.data?.message || "We couldn't send your verification code. Please try again.",
        type: "error",
      });
      resetCaptcha();
    } finally {
      setSubmitting(false);
    }
  };

  const verifyOtp = async (event) => {
    event.preventDefault();
    setSubmitting(true);
    try {
      const response = await axios.post(
        `${API_BASE_URL}/api/Users/signup/verify-otp`,
        { useremail: details.useremail, otp },
        { withCredentials: true }
      );
      setUser(response.data.user, response.data.token);
      navigate("/", { replace: true });
    } catch (error) {
      setNotification({
        message: error.response?.data?.message || "We couldn't verify that code. Please try again.",
        type: "error",
      });
    } finally {
      setSubmitting(false);
    }
  };

  const resendOtp = async () => {
    if (!captchaToken) {
      setNotification({ message: "Complete the security check to request another code.", type: "error" });
      return;
    }

    setSubmitting(true);
    try {
      const response = await axios.post(
        `${API_BASE_URL}/api/Users/signup/request-otp`,
        { ...details, captchaToken },
        { withCredentials: true }
      );
      setShowResendCaptcha(false);
      resetCaptcha();
      setNotification({ message: response.data.message || "A new verification code was sent.", type: "success" });
    } catch (error) {
      setNotification({
        message: error.response?.data?.message || "We couldn't resend the code. Please try again.",
        type: "error",
      });
      resetCaptcha();
    } finally {
      setSubmitting(false);
    }
  };

  const backToDetails = () => {
    setStep("details");
    setShowResendCaptcha(false);
    setOtp("");
    resetCaptcha();
  };

  return (
    <main className={styles.createAccountPage}>
      <SEOTags
        title="Create Account | Arohan InfoTech"
        description="Create an Arohan InfoTech account with email verification."
        keywords="Arohan InfoTech signup, create account, email verification"
        noindex
      />
      <div className={styles.backgroundGlow} aria-hidden="true" />

      <section className={styles.createAccountContainer} aria-labelledby="signup-title">
        <img className={styles.brandLogo} src="/Arohan Insta Logo.png" alt="Arohan InfoTech" />
        <div className={styles.eyebrow}><Sparkles size={14} /> AROHAN INFOTECH</div>
        <h1 id="signup-title">{step === "details" ? "Create your account" : "Check your inbox"}</h1>
        <p className={styles.intro}>
          {step === "details"
            ? "A few details, one quick security check, and you're ready to get started."
            : <>We sent a 6-digit verification code to <strong>{details.useremail}</strong>.</>}
        </p>

        <div className={styles.progress} aria-label={`Step ${step === "details" ? "1" : "2"} of 2`}>
          <div className={`${styles.progressStep} ${styles.progressActive}`}>
            <span>{step === "verify" ? <CheckCircle2 size={16} /> : "1"}</span>
            <div><strong>Your details</strong><small>Account information</small></div>
          </div>
          <div className={`${styles.progressLine} ${step === "verify" ? styles.progressLineActive : ""}`} />
          <div className={`${styles.progressStep} ${step === "verify" ? styles.progressActive : ""}`}>
            <span>2</span>
            <div><strong>Verify email</strong><small>One-time code</small></div>
          </div>
        </div>

        <Notification
          message={notification.message}
          type={notification.type}
          onClose={() => setNotification({ message: "", type: "info" })}
        />

        {step === "details" ? (
          <form className={styles.form} onSubmit={requestOtp}>
            <div className={styles.field}>
              <label htmlFor="username">Full name</label>
              <input
                type="text"
                name="username"
                id="username"
                autoComplete="name"
                value={details.username}
                onChange={updateDetail}
                placeholder="Enter your full name"
                minLength={2}
                maxLength={80}
                required
              />
            </div>

            <div className={styles.field}>
              <label htmlFor="useremail">Email address</label>
              <input
                type="email"
                name="useremail"
                id="useremail"
                autoComplete="email"
                value={details.useremail}
                onChange={updateDetail}
                placeholder="you@example.com"
                required
              />
            </div>

            <div className={styles.field}>
              <label htmlFor="usermobile">Mobile number</label>
              <input
                type="tel"
                name="usermobile"
                id="usermobile"
                autoComplete="tel"
                value={details.usermobile}
                onChange={updateDetail}
                placeholder="Include country code if needed"
                maxLength={16}
                required
              />
            </div>

            <div className={styles.passwordRow}>
              <div className={styles.field}>
                <label htmlFor="userpassword">Password</label>
                <input
                  type="password"
                  name="userpassword"
                  id="userpassword"
                  autoComplete="new-password"
                  value={details.userpassword}
                  onChange={updateDetail}
                  placeholder="At least 8 characters"
                  minLength={8}
                  required
                />
              </div>
              <div className={styles.field}>
                <label htmlFor="userconfirmPassword">Confirm password</label>
                <input
                  type="password"
                  name="userconfirmPassword"
                  id="userconfirmPassword"
                  autoComplete="new-password"
                  value={details.userconfirmPassword}
                  onChange={updateDetail}
                  placeholder="Enter it again"
                  minLength={8}
                  required
                />
              </div>
            </div>

            <TurnstileWidget
              key={captchaResetKey}
              siteKey={TURNSTILE_SITE_KEY}
              onToken={setCaptchaToken}
              className={styles.captcha}
            />

            <button className={styles.primaryButton} type="submit" disabled={submitting || !captchaToken}>
              {submitting ? "Sending code..." : "Continue with email verification"}
              {!submitting && <ArrowRight size={18} />}
            </button>
          </form>
        ) : (
          <div className={styles.verificationPanel}>
            <div className={styles.emailIcon}><MailCheck size={25} /></div>
            <form className={styles.form} onSubmit={verifyOtp}>
              <div className={styles.field}>
                <label htmlFor="signup-otp">6-digit verification code</label>
                <input
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  name="otp"
                  id="signup-otp"
                  value={otp}
                  onChange={(event) => setOtp(event.target.value.replace(/\D/g, "").slice(0, 6))}
                  placeholder="000000"
                  pattern="\d{6}"
                  maxLength={6}
                  className={styles.otpInput}
                  required
                />
              </div>
              <p className={styles.expiryNote}><LockKeyhole size={14} /> Your code is valid for 10 minutes.</p>
              <button className={styles.primaryButton} type="submit" disabled={submitting || otp.length !== 6}>
                {submitting ? "Verifying..." : "Verify email and create account"}
                {!submitting && <CheckCircle2 size={18} />}
              </button>
            </form>

            <div className={styles.resendSection}>
              <span>Didn't get the email?</span>
              {!showResendCaptcha ? (
                <button
                  className={styles.textButton}
                  type="button"
                  onClick={() => {
                    resetCaptcha();
                    setShowResendCaptcha(true);
                  }}
                >
                  Send a new code
                </button>
              ) : (
                <div className={styles.resendChallenge}>
                  <TurnstileWidget
                    key={captchaResetKey}
                    siteKey={TURNSTILE_SITE_KEY}
                    onToken={setCaptchaToken}
                    className={styles.captcha}
                  />
                  <button
                    className={styles.secondaryButton}
                    type="button"
                    onClick={resendOtp}
                    disabled={submitting || !captchaToken}
                  >
                    {submitting ? "Sending..." : "Resend verification code"}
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
          <span>Your information is protected and your email is verified before account creation.</span>
        </div>
        <p className={styles.loginPrompt}>
          Already have an account? <button type="button" onClick={() => navigate("/login")}>Log in</button>
        </p>
      </section>
    </main>
  );
};

export default CreateAccount;
