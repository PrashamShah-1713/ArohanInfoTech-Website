import { useEffect, useState } from "react";
import axios from "axios";
import { RefreshCw, ShieldCheck } from "lucide-react";
import styles from "../Styles/SignupCaptcha.module.css";

const API_BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:3000";

const SignupCaptcha = ({ onProof, className = "" }) => {
  const [challenge, setChallenge] = useState(null);
  const [selectedAnswer, setSelectedAnswer] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [refreshVersion, setRefreshVersion] = useState(0);

  useEffect(() => {
    let active = true;

    const loadChallenge = async () => {
      setLoading(true);
      setError("");
      setChallenge(null);
      setSelectedAnswer("");
      onProof(null);

      try {
        const response = await axios.post(
          `${API_BASE_URL}/api/Users/signup/captcha`,
          {},
          { withCredentials: true }
        );
        if (active) {
          setChallenge(response.data.challenge);
        }
      } catch (requestError) {
        if (active) {
          setError(requestError.response?.data?.message || "Couldn't load the security check. Try again.");
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    loadChallenge();
    return () => {
      active = false;
    };
  }, [onProof, refreshVersion]);

  const chooseAnswer = (answer) => {
    setSelectedAnswer(String(answer));
    onProof({
      captchaChallengeId: challenge.challengeId,
      captchaAnswer: String(answer),
    });
  };

  const refreshChallenge = () => {
    setRefreshVersion((version) => version + 1);
  };

  return (
    <section className={`${styles.captcha} ${className}`} aria-label="Signup security check">
      <div className={styles.header}>
        <span className={styles.icon}><ShieldCheck size={17} /></span>
        <div>
          <strong>Quick security check</strong>
          <small>Choose the correct answer to continue</small>
        </div>
        <button
          className={styles.refresh}
          type="button"
          onClick={refreshChallenge}
          aria-label="Get a new security question"
          title="Get a new question"
        >
          <RefreshCw size={16} />
        </button>
      </div>

      {loading ? (
        <p className={styles.status} role="status">Loading a security question...</p>
      ) : error ? (
        <p className={styles.error} role="alert">{error}</p>
      ) : challenge ? (
        <>
          <p className={styles.prompt}>{challenge.prompt}</p>
          <div className={styles.choices} role="group" aria-label={challenge.prompt}>
            {challenge.choices.map((choice) => (
              <button
                key={choice}
                className={`${styles.choice} ${selectedAnswer === String(choice) ? styles.selected : ""}`}
                type="button"
                aria-pressed={selectedAnswer === String(choice)}
                onClick={() => chooseAnswer(choice)}
              >
                {choice}
              </button>
            ))}
          </div>
        </>
      ) : null}
    </section>
  );
};

export default SignupCaptcha;
