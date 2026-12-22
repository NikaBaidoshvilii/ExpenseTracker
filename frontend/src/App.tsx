import AuthForm from "./components/AuthForm";
import Dashboard from "./components/Dashboard";
import { useAuth } from "./hooks/useAuth";

function App() {
  const auth = useAuth();

  if (auth.isCheckingAuth) {
    return <p className="loading">Loading...</p>;
  }

  if (auth.userEmail === null) {
    return (
      <>
        <h1 className="auth-title">Expense Tracker</h1>
        <AuthForm
          email={auth.email}
          password={auth.password}
          onEmailChange={auth.setEmail}
          onPasswordChange={auth.setPassword}
          errors={auth.authErrors}
          onLogin={auth.handleLogin}
          onRegister={auth.handleRegister}
          onDemoLogin={auth.handleDemoLogin}
        />
      </>
    );
  }

  return <Dashboard userEmail={auth.userEmail} onLogOut={auth.logOut} onSessionExpired={auth.endSession} />;
}

export default App;
