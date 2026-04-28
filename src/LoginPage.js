// src/LoginPage.js
import React from "react";
import { auth, provider } from "./firebase";
import { signInWithPopup } from "firebase/auth";

const ALLOWED_EMAILS = [
  "mohammedsahal2020cps@gmail.com",
  "u2303158@rajagiri.edu.in",
  "u2303161@rajagiri.edu.in",
  "u2303174@rajagiri.edu.in"
];

export default function LoginPage({ onLogin }) {
  const handleLogin = async () => {
    try {
      const result = await signInWithPopup(auth, provider);
      const user = result.user;
      if (!ALLOWED_EMAILS.includes(user.email)) {
        alert("❌ Unauthorized user");
        await auth.signOut();
        return;
      }
      onLogin(user);
    } catch (err) {
      console.error("Login failed", err);
      alert("Login failed. Try again.");
    }
  };

  return (
    <div style={{
      display: "flex",
      height: "100vh",
      justifyContent: "center",
      alignItems: "center",
      flexDirection: "column",
      background: "#f6f6f6"
    }}>
      <h1>Supermarket Dashboard</h1>
      <button
        onClick={handleLogin}
        style={{
          padding: "10px 20px",
          fontSize: "16px",
          cursor: "pointer",
          background: "#4285F4",
          color: "white",
          border: "none",
          borderRadius: "4px",
          marginTop: "20px"
        }}
      >
        Login with Google
      </button>
    </div>
  );
}
