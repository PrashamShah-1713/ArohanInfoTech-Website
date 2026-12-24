import { useCallback } from 'react'
import { Auth0Provider } from '@auth0/auth0-react'
import { useNavigate } from 'react-router-dom'

const Auth0ProviderWithNavigate = ({ children }) => {
  const navigate = useNavigate()
  const onRedirectCallback = useCallback((appState) => {
    navigate(appState?.returnTo || window.location.pathname, { replace: true })
  }, [navigate])

  return (
    <Auth0Provider
      domain={import.meta.env.VITE_AUTH0_DOMAIN || 'dev-wx762yo3vbro47sz.us.auth0.com'}
      clientId={import.meta.env.VITE_AUTH0_CLIENT_ID || 'CK1CrBVHCxIhzeAJvvkk9HV9WHOBHtRi'}
      authorizationParams={{ redirect_uri: window.location.origin }}
      onRedirectCallback={onRedirectCallback}
    >
      {children}
    </Auth0Provider>
  )
}

export default Auth0ProviderWithNavigate
