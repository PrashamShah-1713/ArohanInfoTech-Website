import { useCallback, useEffect, useState } from 'react';
import { api } from '../api.js';
import { AuthContext } from './AuthContextValue.js';

function hasSessionHint() {
  if (typeof window === 'undefined') {
    return false;
  }

  try {
    return window.localStorage.getItem('authSession') === '1' || Boolean(window.localStorage.getItem('authUser'));
  } catch (error) {
    console.warn('Unable to read the local authentication session hint:', error);
    return false;
  }
}

function clearLegacyAuthData() {
  if (typeof window === 'undefined') {
    return;
  }

  try {
    window.localStorage.removeItem('authUser');
    window.localStorage.removeItem('authToken');
  } catch (error) {
    console.warn('Unable to clear legacy authentication data from browser storage:', error);
  }
}

export const AuthProvider = ({ children }) => {
  const [user, setUserState] = useState(null);
  const [authToken] = useState(null);
  const [loadingAuth, setLoadingAuth] = useState(hasSessionHint);
  const [authUnavailable, setAuthUnavailable] = useState(false);

  const persistUser = useCallback((nextUser) => {
    setUserState(nextUser);
    setAuthUnavailable(false);

    if (typeof window !== 'undefined') {
      try {
        if (nextUser) {
          window.localStorage.setItem('authSession', '1');
        } else {
          window.localStorage.removeItem('authSession');
        }
      } catch (error) {
        console.warn('Unable to update the local authentication session hint:', error);
      }
    }
  }, []);

  const refreshAuth = useCallback(async () => {
    setLoadingAuth(true);
    setAuthUnavailable(false);

    try {
      const response = await api.get('/api/Users/me');
      if (response.data.success && response.data.user) {
        persistUser(response.data.user);
      } else {
        persistUser(null);
      }
    } catch (error) {
      if (error.response?.status === 401 || error.response?.status === 404) {
        persistUser(null);
      } else {
        setUserState(null);
        setAuthUnavailable(true);
      }
    } finally {
      setLoadingAuth(false);
    }
  }, [persistUser]);

  useEffect(() => {
    const shouldRestoreSession = hasSessionHint();
    clearLegacyAuthData();
    let restorationTimer;

    if (shouldRestoreSession) {
      restorationTimer = window.setTimeout(refreshAuth, 0);
    }

    const syncSession = (event) => {
      if (event.key !== 'authSession') {
        return;
      }

      if (event.newValue === '1') {
        refreshAuth();
      } else {
        persistUser(null);
        setLoadingAuth(false);
      }
    };

    window.addEventListener('storage', syncSession);
    return () => {
      if (restorationTimer) {
        window.clearTimeout(restorationTimer);
      }
      window.removeEventListener('storage', syncSession);
    };
  }, [persistUser, refreshAuth]);

  const logout = async () => {
    try {
      const response = await api.post('/api/Users/logout', {});
      persistUser(null);
      return response.data;
    } catch (error) {
      return {
        success: false,
        message: error.response?.data?.message || 'Unable to reach the server to end your session. Please try again.',
      };
    }
  };

  const deleteAccount = async () => {
    try {
      const response = await api.post('/api/Users/logout', {});
      persistUser(null);
      return response.data;
    } catch (error) {
      return {
        success: false,
        message: error.response?.data?.message || 'Unable to reach the server to end your session. Please try again.',
      };
    }
  };

  const updateProfile = async (profile) => {
    try {
      const response = await api.patch('/api/Users/profile', profile);

      if (response.data.success) {
        setUserState(response.data.user);
      }

      return response.data;
    } catch (error) {
      const message = error.response?.data?.message || 'Unable to update profile. Please try again.';
      return { success: false, message };
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        setUser: persistUser,
        authToken,
        logout,
        deleteAccount,
        updateProfile,
        loadingAuth,
        authUnavailable,
        refreshAuth,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};
