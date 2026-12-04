import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App.jsx';
import { AuthProvider } from './context/AuthContext.jsx';
import { DeliveryLocationProvider } from './context/DeliveryLocationContext.jsx';
import './index.css';

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <AuthProvider>
        <DeliveryLocationProvider>
          <App />
        </DeliveryLocationProvider>
      </AuthProvider>
    </BrowserRouter>
  </React.StrictMode>
);
