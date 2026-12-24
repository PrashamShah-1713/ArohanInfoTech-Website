import { useCallback, useEffect, useState } from 'react'
import { useAuth0 } from '@auth0/auth0-react'
import { api } from '../api.js'
import { AuthContext } from './AuthContextValue.js'

function hasSessionHint() {
  try {
    return window.localStorage.getItem('authSession') === '1' ||
      Boolean(window.localStorage.getItem('authUser'))
  } catch (error) {
    console.warn('Unable to read the legacy authentication session hint:', error)
    return false
  }
}

export const AuthProvider = ({ children }) => {
  const {
    user: auth0User,
    isAuthenticated,
    isLoading: loadingAuth0,
    error,
    loginWithRedirect,
    logout: auth0Logout,
  } = useAuth0()
  const [legacyUser, setLegacyUser] = useState(null)
  const [loadingLegacy, setLoadingLegacy] = useState(hasSessionHint)
  const [authUnavailable, setAuthUnavailable] = useState(false)

  const persistLegacyUser = useCallback((nextUser) => {
    setLegacyUser(nextUser)
    setAuthUnavailable(false)

    try {
      if (nextUser) {
        window.localStorage.setItem('authSession', '1')
      } else {
        window.localStorage.removeItem('authSession')
        window.localStorage.removeItem('authUser')
        window.localStorage.removeItem('authToken')
      }
    } catch (storageError) {
      console.warn('Unable to update the legacy authentication session hint:', storageError)
    }
  }, [])

  const refreshAuth = useCallback(async () => {
    setLoadingLegacy(true)
    setAuthUnavailable(false)

    try {
      const response = await api.get('/api/Users/me')
      if (response.data.success && response.data.user) {
        persistLegacyUser(response.data.user)
      } else {
        persistLegacyUser(null)
      }
    } catch (requestError) {
      if (requestError.response?.status === 401 || requestError.response?.status === 404) {
        persistLegacyUser(null)
      } else {
        setLegacyUser(null)
        setAuthUnavailable(true)
      }
    } finally {
      setLoadingLegacy(false)
    }
  }, [persistLegacyUser])

  useEffect(() => {
    let restorationTimer
    if (hasSessionHint()) {
      restorationTimer = window.setTimeout(refreshAuth, 0)
    }

    const syncSession = (event) => {
      if (event.key !== 'authSession') return
      if (event.newValue === '1') {
        refreshAuth()
      } else {
        setLegacyUser(null)
        setLoadingLegacy(false)
      }
    }

    window.addEventListener('storage', syncSession)
    return () => {
      if (restorationTimer) window.clearTimeout(restorationTimer)
      window.removeEventListener('storage', syncSession)
    }
  }, [refreshAuth])

  const setUser = persistLegacyUser

  const signup = (options = {}) => loginWithRedirect({
    ...options,
    authorizationParams: { ...options.authorizationParams, screen_hint: 'signup' },
  })

  const logout = async () => {
    if (isAuthenticated) {
      if (legacyUser) {
        try {
          await api.post('/api/Users/logout', {})
          persistLegacyUser(null)
        } catch (requestError) {
          return {
            success: false,
            message: requestError.response?.data?.message ||
              'Unable to end your existing account session. Please try again.',
          }
        }
      }
      await auth0Logout({ logoutParams: { returnTo: window.location.origin } })
      return { success: true }
    }

    try {
      const response = await api.post('/api/Users/logout', {})
      persistLegacyUser(null)
      return response.data
    } catch (requestError) {
      return {
        success: false,
        message: requestError.response?.data?.message ||
          'Unable to reach the server to end your session. Please try again.',
      }
    }
  }

  const updateProfile = async (profile) => {
    try {
      const response = await api.patch('/api/Users/profile', profile)
      if (response.data.success) setLegacyUser(response.data.user)
      return response.data
    } catch (requestError) {
      return {
        success: false,
        message: requestError.response?.data?.message || 'Unable to update profile. Please try again.',
      }
    }
  }

  const auth0Profile = isAuthenticated && auth0User
    ? {
        ...auth0User,
        username: auth0User.name || auth0User.nickname || auth0User.email || 'User',
        useremail: auth0User.email || '',
        role: 'user',
      }
    : null
  const user = auth0Profile || legacyUser
  const authMethod = auth0Profile ? 'auth0' : legacyUser ? 'legacy' : null

  return (
    <AuthContext.Provider
      value={{
        user,
        authMethod,
        setUser,
        loadingAuth: loadingAuth0 || loadingLegacy,
        authUnavailable,
        refreshAuth,
        error,
        loginWithRedirect,
        signup,
        logout,
        updateProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}
