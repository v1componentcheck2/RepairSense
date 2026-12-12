import { useState } from "react";
import type { FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import logo from "../assets/RepairSenseLogo_RemovedBackground.png";
import { DEPARTMENTS, ROLES } from "../constants/requestOptions";
import { loginUser, signupUser } from "../services/api";
import "./Auth.css";

export default function Auth({ signup = false }: { signup?: boolean }) {
  const [visible, setVisible] = useState(false);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const email = String(data.get("email"));
    const password = String(data.get("password"));

    if (signup && password !== data.get("confirm")) {
      setMessage("Passwords do not match.");
      return;
    }

    try {
      setBusy(true);
      setMessage("");

      const user = signup
        ? await signupUser({
            name: String(data.get("name")),
            email,
            password,
            role: String(data.get("role")),
            department: String(data.get("department")),
          })
        : await loginUser(email, password);

      navigate(user.role.toLowerCase() === "admin" ? "/admin" : "/dashboard");
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="rs-auth">
      <header className="rs-auth-nav">
        <Link to="/" className="rs-auth-brand">
          <img src={logo} alt="" />
          Repair<span>Sense</span>
        </Link>
        <Link to="/">← Back to home</Link>
      </header>

      <main className="rs-auth-main">
        <section className="rs-auth-intro">
          <span className="rs-auth-eyebrow">Campus Maintenance System</span>
          <h1>Better campus facilities start with you.</h1>
          <p>Report maintenance issues and follow your repair requests every step of the way.</p>
          <div className="rs-auth-preview">
            <strong>Your request journey</strong>
            <div><span>✓</span> Request submitted</div>
            <div><span>◷</span> Pending review</div>
            <div><span>→</span> In progress</div>
            <div><span>✓</span> Resolved</div>
          </div>
        </section>

        <section className="rs-auth-panel">
          <span className="rs-auth-kicker">{signup ? "GET STARTED" : "WELCOME BACK"}</span>
          <h2>{signup ? "Create your account" : "Log in to RepairSense"}</h2>
          <p>
            {signup
              ? "Join RepairSense to report and track campus repairs."
              : "Access your requests and stay updated on their progress."}
          </p>

          <form onSubmit={submit} onChange={() => setMessage("")}>
            {signup && (
              <>
                <label htmlFor="full-name">Full name</label>
                <input id="full-name" name="name" autoComplete="name" placeholder="Enter your full name" required />

                <label htmlFor="role">Campus role</label>
                <select id="role" name="role" required defaultValue="">
                  <option value="" disabled>Select your role</option>
                  {ROLES.map((r) => (
                    <option key={r} value={r}>{r}</option>
                  ))}
                </select>

                <label htmlFor="department">Department</label>
                <select id="department" name="department" required defaultValue="">
                  <option value="" disabled>Select your department</option>
                  {DEPARTMENTS.map((d) => (
                    <option key={d} value={d}>{d}</option>
                  ))}
                </select>
              </>
            )}

            <label htmlFor="email">Email address</label>
            <input id="email" name="email" type="email" autoComplete="email" placeholder="you@example.edu" required />

            <label htmlFor="password">Password</label>
            <div className="rs-auth-password">
              <input
                id="password"
                name="password"
                type={visible ? "text" : "password"}
                autoComplete={signup ? "new-password" : "current-password"}
                placeholder="Enter your password"
                required
                minLength={signup ? 8 : undefined}
              />
              <button type="button" onClick={() => setVisible(!visible)} aria-pressed={visible}>
                {visible ? "Hide" : "Show"}
              </button>
            </div>

            {signup && (
              <>
                <small>Use at least 8 characters.</small>
                <label htmlFor="confirm">Confirm password</label>
                <input
                  id="confirm"
                  name="confirm"
                  type={visible ? "text" : "password"}
                  autoComplete="new-password"
                  required
                  minLength={8}
                  placeholder="Re-enter your password"
                />
              </>
            )}

            <button className="rs-auth-submit" type="submit" disabled={busy}>
              {busy ? "Please wait..." : signup ? "Create account" : "Log in"}
            </button>

            {message && <p className="rs-auth-message" role="status">{message}</p>}
          </form>

          <p className="rs-auth-switch">
            {signup ? "Already have an account?" : "Don't have an account?"}{" "}
            <Link to={signup ? "/login" : "/signup"}>{signup ? "Log in" : "Sign up"}</Link>
          </p>
        </section>
      </main>

      <footer className="rs-auth-footer">RepairSense · Campus Maintenance System</footer>
    </div>
  );
}