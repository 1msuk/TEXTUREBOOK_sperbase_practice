import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import SetupNotice from './components/SetupNotice';
import { AuthProvider } from './hooks/useAuth';
import { isSupabaseConfigured } from './lib/supabase';
import './index.css';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    {isSupabaseConfigured ? (
      <AuthProvider>
        <App />
      </AuthProvider>
    ) : (
      <SetupNotice />
    )}
  </StrictMode>,
);
