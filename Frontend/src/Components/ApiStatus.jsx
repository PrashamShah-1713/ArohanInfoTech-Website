import styles from '../Styles/apiStatus.module.css';

const ApiStatus = ({ loading, error, stale, onRetry }) => {
  if (loading) {
    return (
      <div className={styles.skeletonGrid} role="status" aria-label="Loading content">
        {[0, 1, 2].map((item) => (
          <div className={styles.skeletonCard} key={item} aria-hidden="true">
            <span className={styles.skeletonImage} />
            <span className={styles.skeletonLine} />
            <span className={styles.skeletonLineShort} />
          </div>
        ))}
        <span className={styles.srOnly}>Loading content from the server.</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className={styles.connectionMessage} role="alert">
        <p>We couldn&apos;t connect to the server right now. Your page is still available; please try again.</p>
        <button type="button" onClick={onRetry}>Try again</button>
      </div>
    );
  }

  if (stale) {
    return (
      <div className={styles.staleMessage} role="status">
        Showing saved public information. The server is temporarily unavailable.
        <button type="button" onClick={onRetry}>Refresh</button>
      </div>
    );
  }

  return null;
};

export default ApiStatus;
