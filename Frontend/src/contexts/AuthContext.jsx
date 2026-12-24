import { useAuth0 } from '@auth0/auth0-react';
import { AuthContext } from './AuthContextValue.js';

export const AuthProvider = ({ children }) => {
  const {
    user: auth0User,
    isAuthenticated,
    isLoading,
    error,
    loginWithRedirect,
    logout: auth0Logout,
  } = useAuth0()

  const user = isAuthenticated && auth0User
    ? {
        ...auth0User,
        username: auth0User.name || auth0User.nickname || auth0User.email || 'User',
        useremail: auth0User.email || '',
        role: 'user',
      }
    : null

  const signup = (options = {}) => loginWithRedirect({
    ...options,
    authorizationParams: { ...options.authorizationParams, screen_hint: 'signup' },
  })
  const logout = () => auth0Logout({ logoutParams: { returnTo: window.location.origin } })

  return (
    <AuthContext.Provider
      value={{
        user,
        loadingAuth: isLoading,
        error,
        loginWithRedirect,
        signup,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};
