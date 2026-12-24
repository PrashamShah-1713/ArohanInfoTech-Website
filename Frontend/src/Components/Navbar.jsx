import { useContext, useEffect, useRef, useState } from "react";
import { NavLink } from "react-router-dom";
import styles from "../Styles/navbar.module.css";
import Notification from "../Components/Notification.jsx";
import { AuthContext } from "../contexts/AuthContextValue.js";

const Navbar = () => {
  const [menuOpen, setMenuOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [notification, setNotification] = useState({ message: '', type: 'info' });
  const { user, authMethod, logout, loadingAuth } = useContext(AuthContext);

  const toggleMenu = () => {
    setProfileOpen(false);
    setMenuOpen((prev) => !prev);
  };

  const closeMenu = () => {
    setMenuOpen(false);
    setProfileOpen(false);
  };

  const toggleProfile = () => {
    setMenuOpen(false);
    setProfileOpen((prev) => !prev);
  };

  const profileRef = useRef(null);

  useEffect(() => {
    function handleOutside(e) {
      if (profileRef.current && !profileRef.current.contains(e.target)) {
        setProfileOpen(false);
      }
    }

    function handleEscape(e) {
      if (e.key === 'Escape') setProfileOpen(false);
    }

    if (profileOpen) {
      document.addEventListener('mousedown', handleOutside);
      document.addEventListener('keydown', handleEscape);
    }

    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [profileOpen]);

  return (
    <header className={styles.navbar}>
      <div className={styles.brand}>
        <div className={styles.logo}>
          <img src="/Arohan Insta Logo.png" alt="Arohan InfoTech logo" />
        </div>

        <div className={styles.companyName}>
          Arohan <span>InfoTech</span>
        </div>
      </div>

      <nav className={`${styles.navLinks} ${menuOpen ? styles.open : ""}`}>
        <NavLink to="/home" onClick={closeMenu} className={({ isActive }) => isActive ? `${styles.activeLink}` : ''}>Home</NavLink>
        <NavLink to="/company" onClick={closeMenu} className={({ isActive }) => isActive ? `${styles.activeLink}` : ''}>Company</NavLink>
        <NavLink to="/services" onClick={closeMenu} className={({ isActive }) => isActive ? `${styles.activeLink}` : ''}>Services</NavLink>
        <NavLink to="/technologies" onClick={closeMenu} className={({ isActive }) => isActive ? `${styles.activeLink}` : ''}>Technologies</NavLink>
        <NavLink to="/portfolio" onClick={closeMenu} className={({ isActive }) => isActive ? `${styles.activeLink}` : ''}>Portfolio</NavLink>
        <NavLink to="/careers" onClick={closeMenu} className={({ isActive }) => isActive ? `${styles.activeLink}` : ''}>Career</NavLink>

        {!loadingAuth && !user && (
          <NavLink to="/login" onClick={closeMenu} className={({ isActive }) => `${styles.loginLink} ${isActive ? styles.activeLink : ''}`.trim()}>
            Login
          </NavLink>
        )}

        {!loadingAuth && user?.role?.toLowerCase() === 'admin' && (
          <NavLink to="/admin" onClick={closeMenu} className={({ isActive }) => `${styles.adminLink} ${isActive ? styles.activeLink : ''}`.trim()}>
            Admin Panel
          </NavLink>
        )}
      </nav>

      {user && !loadingAuth ? (
        <div className={styles.profileContainer} ref={profileRef}>
          <button
            type="button"
            className={styles.profileButton}
            onClick={toggleProfile}
            aria-expanded={profileOpen}
            aria-label="Open profile menu"
          >
            <span className={styles.profileIcon}>
              {user.profileImage ? (
                <img src={user.profileImage} alt={user.username || 'avatar'} />
              ) : (
                (user.username && user.username.length > 0) ? user.username.charAt(0).toUpperCase() : 'U'
              )}
            </span>
            <span className={styles.profileButtonText}>
              {user.username || user.useremail || 'Profile'}
            </span>
          </button>

          <div className={`${styles.profileMenu} ${profileOpen ? styles.showMenu : ''}`}>
            <div className={styles.profileMenuHeader}>
              <div>
                <div className={styles.profileMenuTitle}>Hello, {user.username || 'User'}</div>
                <div className={styles.profileMenuSubtitle}>{user.useremail || user.email}</div>
              </div>
            </div>

            <div className={styles.profileMenuSection}>
              <div className={styles.profileMenuLabel}>Account</div>
              <div className={styles.profileMenuField}>
                <span>Name</span>
                <strong>{user.username || 'N/A'}</strong>
              </div>
              <div className={styles.profileMenuField}>
                <span>Email</span>
                <strong>{user.useremail || user.email || 'N/A'}</strong>
              </div>
            </div>

            <div className={styles.profileActions}>
              <button
                type="button"
                className={styles.profileActionButton}
                onClick={async () => {
                  setProfileOpen(false);
                  const result = await logout();
                  if (result && !result.success) {
                    setNotification({ message: result.message, type: 'error' });
                  }
                }}
              >
                Logout
              </button>
              {authMethod === 'auth0' && (
                <p className={styles.profileMenuNote}>Signed in securely with Auth0.</p>
              )}
            </div>
          </div>
        </div>
      ) : null}

      <Notification
        message={notification.message}
        type={notification.type}
        onClose={() => setNotification({ message: '', type: 'info' })}
      />

      <button
        type="button"
        className={`${styles.menu} ${menuOpen ? styles.open : ""}`}
        onClick={toggleMenu}
        aria-expanded={menuOpen}
        aria-label={menuOpen ? "Close navigation" : "Open navigation"}
      >
        {menuOpen ? (
          <span className={styles.arrow}>&larr;</span>
        ) : (
          <>
            <span className={styles.bar} />
            <span className={styles.bar} />
            <span className={styles.bar} />
          </>
        )}
      </button>

      <div
        className={`${styles.backdrop} ${menuOpen ? styles.show : ""}`}
        onClick={closeMenu}
      />
    </header>
  );
};

export default Navbar;