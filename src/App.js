// src/App.js
import './App.css';
import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useNavigate, useLocation } from 'react-router-dom';
import { onAuthStateChanged, auth, signOut } from './firebase';

import Scanner from './Scanner';
import LoginPage from './LoginPage';
import MainApp from './MainApp';



function displayNotification(message) {
  const el = document.getElementById("notification");
  if (el) {
    el.textContent = message;
    el.classList.add("show");
    setTimeout(() => el.classList.remove("show"), 3000);
  } else {
    console.warn("⚠️ Notification element not found");
  }
}

// Show stored notification after reload
window.addEventListener("load", () => {
  const message = localStorage.getItem("pendingNotification");
  if (message) {
    setTimeout(() => {
      displayNotification(message);
      localStorage.removeItem("pendingNotification");
    }, 500);
  }
});


export default function App() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);          
  const [redirectCheckDone, setRedirectCheckDone] = useState(false);  

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      console.log("🔥 Firebase auth state:", currentUser);
      setUser(currentUser);
      setLoading(false);

      // ✅ If user already logged in (after redirect), skip waiting
      setRedirectCheckDone(true);
    });
    return unsubscribe;
  }, []);

  if (loading || !redirectCheckDone) {
    return (
      <div style={{
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        height: "100vh",
        fontSize: "20px"
      }}>
        Loading...
      </div>
    );
  }

  return (
    <Router>
      <AppRoutes
        user={user}
        setUser={setUser}
        setRedirectCheckDone={setRedirectCheckDone}
      />
    </Router>

  );
}

function AppRoutes({ user, setUser, setRedirectCheckDone }) {
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    if (user && location.pathname === '/login') {
      navigate('/', { replace: true });
    }
  }, [user, location.pathname, navigate]);

  return (
    <Routes>
      {/* Public Route */}
      <Route path="/scanner" element={<Scanner />} />

      {/* Login Route */}
      <Route
        path="/login"
        element={
          user
            ? <Navigate to="/" replace />
            : <LoginPage onLogin={(u) => setUser(u)} setRedirectCheckDone={setRedirectCheckDone} />
        }
      />

      {/* Protected Route */}
      <Route
        path="/"
        element={
          user ? (
            <>
              
              <div id="notification" className="notification"></div>

              <MainApp user={user} onLogout={() => signOut(auth)} />
            </>
          ) : (
            <Navigate to="/login" replace />
          )
        }
      />

      {/* Catch All */}
      <Route path="*" element={<Navigate to={user ? "/" : "/login"} replace />} />
    </Routes>
  );
}
