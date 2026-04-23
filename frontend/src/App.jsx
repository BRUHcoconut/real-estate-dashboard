import React, { useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';

export default function App() {
  const [auth, setAuth] = useState(localStorage.getItem('isLoggedIn') === 'true');

  const login = () => {
    localStorage.setItem('isLoggedIn', 'true');
    setAuth(true);
  };

  const logout = () => {
    localStorage.removeItem('isLoggedIn');
    localStorage.removeItem('userId');
    setAuth(false);
  };

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={!auth ? <Login onLoginSuccess={login} /> : <Navigate to="/dashboard" />} />
        <Route path="/dashboard" element={auth ? <Dashboard onLogout={logout} /> : <Navigate to="/login" />} />
        <Route path="*" element={<Navigate to={auth ? "/dashboard" : "/login"} />} />
      </Routes>
    </BrowserRouter>
  );
}