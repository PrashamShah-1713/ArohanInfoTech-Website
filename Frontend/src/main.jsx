import { createRoot, hydrateRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import { BrowserRouter } from 'react-router-dom'
import Auth0ProviderWithNavigate from './contexts/Auth0ProviderWithNavigate.jsx'
import { AuthProvider } from './contexts/AuthContext.jsx'

const application = (
  <BrowserRouter
    future={{
      v7_startTransition: true,
      v7_relativeSplatPath: true,
    }}
  >
    <Auth0ProviderWithNavigate>
      <AuthProvider>
        <App />
      </AuthProvider>
    </Auth0ProviderWithNavigate>
  </BrowserRouter>
)

const rootElement = document.getElementById('root')
if (rootElement.hasChildNodes()) {
  hydrateRoot(rootElement, application)
} else {
  createRoot(rootElement).render(application)
}
