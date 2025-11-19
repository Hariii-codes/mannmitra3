import React from 'react';
import ReactDOM from 'react-dom/client';
import './index.css';
import App from './App';
import reportWebVitals from './reportWebVitals';

// Initialize Firebase if enabled
if (process.env.REACT_APP_ENABLE_NOTIFICATIONS === 'true') {
  import('./utils/firebase').then(({ initializeFirebase }) => {
    initializeFirebase();
  }).catch(err => {
    console.log('Firebase not initialized:', err.message);
  });
}

const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);

// Hide loading screen after React app mounts
setTimeout(() => {
  document.body.classList.add('loaded');
}, 500);

// If you want to start measuring performance in your app, pass a function
// to log results (for example: reportWebVitals(console.log))
// or send to an analytics endpoint. Learn more: https://bit.ly/CRA-vitals
reportWebVitals();