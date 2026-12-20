import { useContext, useEffect, useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import styles from "../Styles/login.module.css";
import SEOTags from "../Components/SEOTags.jsx";
import Notification from "../Components/Notification.jsx";
import { AuthContext } from "../contexts/AuthContextValue.js";
import { api } from "../api.js";

const Login = () => {
  const { user, setUser } = useContext(AuthContext);
  const [username, setUsername] = useState("");
  const [userpassword, setUserpassword] = useState("");
  const [notification, setNotification] = useState({ message: "", type: "info" });
  const [submitting, setSubmitting] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from?.pathname || "/";

  useEffect(() => {
    if (user?.role === "admin") {
      navigate("/admin");
    } else if (user) {
      navigate(from);
    }
  }, [user, navigate, from]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;

    setSubmitting(true);
    try {
      const response = await api.post('/api/Users/login', { username, userpassword });

      if (response.data.success) {
        const userData = response.data.user;
        setUser(userData);
        
        if (userData.role?.toLowerCase() === "admin") {
          navigate("/admin");
        } else {
          navigate(from, { replace: true });
        }
      } else {
        setNotification({ message: response.data.message || "Login failed", type: "error" });
      }
    } catch (err) {
      setNotification({ message: err.response?.data?.message || "Unable to connect right now. Your details are still here; please try again.", type: "error" });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className={styles.loginPage}>
      <SEOTags page="login" />
      <div className={styles.loginOverlay}>
        <div className={styles.loginCard}>
          <Notification
            message={notification.message}
            type={notification.type}
            onClose={() => setNotification({ message: "", type: "info" })}
          />

          <div className={styles.popupHeader}>
            <div className={styles.popupBadge}>🔐</div>
            <div>
              <h1>Namaste 🙏</h1>
              <h2>Welcome to Arohan InfoTech</h2>
            </div>
          </div>
          <p>Login to access career opportunities, courses and your dashboard.</p>

          <form className={styles.loginDetails} onSubmit={handleSubmit}>
          <label htmlFor="login-username">Username or email</label>
          <input
            id="login-username"
            type="text"
            autoComplete="username"
            placeholder="Enter your username or email"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            required
          />

          <label htmlFor="login-password">Password</label>
          <input
            id="login-password"
            type="password"
            autoComplete="current-password"
            placeholder="Enter your password"
            value={userpassword}
            onChange={(e) => setUserpassword(e.target.value)}
            required
          />

          <button className={styles.loginBtn} type="submit" disabled={submitting}>
            {submitting ? 'Signing in...' : 'Login'}
          </button>
        </form>

        <div className={styles.utilityRow}>
          <button
            type="button"
            className={styles.linkButton}
            onClick={() => navigate('/forgot-password')}
          >
            <br></br>
            Forgot password?
          </button>
        </div>

        <div className={styles.divider}>
          <span>OR</span>
        </div>

          <div className={styles.signupText}>
            <span>Don't have an account?</span>
            <span
              className={styles.signupLink}
              onClick={() => {
                navigate('/create-account');
              }}
            >
              Create Account
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;