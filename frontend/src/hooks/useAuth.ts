import React, { useCallback, useEffect, useState } from "react";
import { readErrors, sendJson } from "../api";
import type { UserInfo } from "../types";

const DEMO_EMAIL = "demo@expensetracker.dev";
const DEMO_PASSWORD = "Demo123!";

export function useAuth() {
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [authErrors, setAuthErrors] = useState<string[]>([]);
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);

  useEffect(() => {
    fetch("/auth/manage/info")
      .then(async (response) => {
        if (response.ok) {
          const info: UserInfo = await response.json();
          setUserEmail(info.email);
        }
      })
      .finally(() => setIsCheckingAuth(false));
  }, []);

  const endSession = useCallback(() => setUserEmail(null), []);

  async function logIn(loginEmail: string, loginPassword: string) {
    const response = await sendJson("/auth/login?useCookies=true", "POST", {
      email: loginEmail,
      password: loginPassword,
    });

    if (!response.ok) {
      setAuthErrors(["Wrong email or password."]);
      return;
    }

    setUserEmail(loginEmail);
    setPassword("");
    setAuthErrors([]);
  }

  async function handleLogin(e: React.SubmitEvent<HTMLFormElement>) {
    e.preventDefault();
    await logIn(email, password);
  }

  async function handleDemoLogin() {
    await logIn(DEMO_EMAIL, DEMO_PASSWORD);
  }

  async function handleRegister() {
    const response = await sendJson("/auth/register", "POST", { email, password });

    if (!response.ok) {
      setAuthErrors(await readErrors(response));
      return;
    }

    await logIn(email, password);
  }

  async function logOut() {
    await fetch("/auth/logout", { method: "POST" });
    endSession();
  }

  return {
    userEmail,
    isCheckingAuth,
    email,
    setEmail,
    password,
    setPassword,
    authErrors,
    handleLogin,
    handleRegister,
    handleDemoLogin,
    logOut,
    endSession,
  };
}
