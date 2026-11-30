import { Link, useLocation, useNavigate } from "react-router-dom";
import api from "../../services/api";
import { getErrorMessage } from "../../services/errors";
import { useState } from "react";
import { toast } from "react-toastify";

export default function Login() {
  const navigate = useNavigate();
  const location = useLocation();
  const [error, setError] = useState("");
  const [message] = useState(location.state?.message || "");
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleLogin(e) {
    e.preventDefault();
    if (isSubmitting) return;

    const formData = new FormData(e.currentTarget);
    setError("");
    setIsSubmitting(true);

    try {
      const { data } = await api.post("/auth/login", { email: formData.get("email"), password: formData.get("password") });
      localStorage.setItem("token", data.token);
      localStorage.setItem("user", JSON.stringify(data.user));
      toast.success("Login realizado com sucesso!");
      navigate("/dashboard");
    } catch (err) {
      const errorMessage = getErrorMessage(err);
      setError(errorMessage);
      toast.error(errorMessage);
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="auth-page">
      <div className="auth-card">
        <h1 className="auth-title">Comunidade DevEstudo</h1>
        <p className="auth-subtitle">Faça login para continuar</p>

        <form className="auth-form" onSubmit={handleLogin} aria-busy={isSubmitting}>
          {message && <p role="status">{message}</p>}
          {error && <p role="alert">{error}</p>}
          <div className="input-group">
            <label>E-mail</label>
            <input name="email" type="email" placeholder="seu@email.com" required disabled={isSubmitting} />
          </div>

          <div className="input-group">
            <label>Senha</label>
            <input name="password" type="password" placeholder="••••••••" required disabled={isSubmitting} />
          </div>

          <button className="btn btn--primary" type="submit" disabled={isSubmitting}>
            {isSubmitting ? "Entrando..." : "Entrar"}
          </button>
        </form>

        <div className="auth-actions">
          <Link to="/forgot-password">Esqueci minha senha</Link>
          <Link to="/register">Criar conta</Link>
        </div>

        <Link className="admin-link" to="/admin-login">
          Login Administrativo
        </Link>
      </div>
    </div>
  );
}
