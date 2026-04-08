import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App'
import axios from 'axios'
import { AuthProvider } from './context/AuthContext'  // ← ADD THIS

axios.defaults.baseURL = 'http://localhost:5000';
axios.defaults.withCredentials = true;

createRoot(document.getElementById('root')).render(
  <AuthProvider>   
    <App />
  </AuthProvider>
)
