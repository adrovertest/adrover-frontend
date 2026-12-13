import { useRef, useState, type FormEvent } from "react";
import { checkPasswordResetEmail, completePasswordReset, sendPasswordReset } from "../lib/clientAuth";

export function ForgotPassword({ initialEmail, onBack }: { initialEmail: string; onBack: (email: string) => void }) {
  const [email, setEmail] = useState(initialEmail);
  const [checkedEmail, setCheckedEmail] = useState("");
  const [checking, setChecking] = useState(false);
  const checkSequence = useRef(0);
  const pendingEmail = useRef("");
  const [sentTo, setSentTo] = useState("");
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [complete, setComplete] = useState(false);

  async function checkEmail() {
    const recipient = email.trim().toLowerCase();
    if (!recipient || recipient === checkedEmail || recipient === pendingEmail.current) return;
    const sequence = ++checkSequence.current;
    pendingEmail.current = recipient;
    setChecking(true);
    setError("");
    try {
      await checkPasswordResetEmail(recipient);
      if (sequence === checkSequence.current) setCheckedEmail(recipient);
    } catch (failure) {
      if (sequence === checkSequence.current) {
        setCheckedEmail("");
        setError(failure instanceof Error ? failure.message : "Could not check the account.");
      }
    } finally {
      if (sequence === checkSequence.current) {
        pendingEmail.current = "";
        setChecking(false);
      }
    }
  }

  async function sendCode() {
    const recipient = email.trim().toLowerCase();
    if (!recipient || recipient !== checkedEmail) { setError("Check your email before requesting a code."); return; }
    setBusy(true);
    setError("");
    try {
      await sendPasswordReset(recipient);
      setSentTo(recipient);
      setCode("");
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Could not request a reset code.");
    } finally { setBusy(false); }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || checking || !event.currentTarget.reportValidity()) return;
    if (!sentTo) {
      if (checkedEmail !== email.trim().toLowerCase()) await checkEmail();
      else await sendCode();
      return;
    }
    if (password !== confirm) { setError("Passwords do not match."); return; }
    if (new TextEncoder().encode(password).length > 72) { setError("Password must be at most 72 UTF-8 bytes."); return; }
    setBusy(true);
    setError("");
    try {
      await completePasswordReset(sentTo, code, password);
      setPassword("");
      setConfirm("");
      setCode("");
      setComplete(true);
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Could not reset your password.");
    } finally { setBusy(false); }
  }

  return (
    <>
      <div className="login-form-heading">
        <span className="eyebrow">ACCOUNT RECOVERY</span>
        <h2>{complete ? "Password updated" : "Reset your password"}</h2>
        <p>{complete ? "Your password has been changed. Sign in with your new password." : "Enter your account email to check whether you can reset your password."}</p>
      </div>
      {!complete && <form className="login-form" onSubmit={handleSubmit}>
        <div className="field">
          <label htmlFor="reset-email">Email address</label>
          <input id="reset-email" type="email" autoComplete="email" required value={email} readOnly={Boolean(sentTo) || busy} onBlur={(event) => { if (!sentTo && event.currentTarget.validity.valid) void checkEmail(); }} onChange={(event) => { checkSequence.current++; pendingEmail.current = ""; setChecking(false); setCheckedEmail(""); setEmail(event.target.value); setError(""); }} />
        </div>
        {!sentTo && checking && <p className="reset-hint" role="status">Checking your email...</p>}
        {!sentTo && checkedEmail && <p className="reset-notice" role="status">Account found. You can request a reset code.</p>}
        {sentTo && <>
          <p className="reset-notice" role="status">If an active account exists, a code has been sent. Check your inbox and spam folder. The code expires in 10 minutes.</p>
          <div className="field">
            <label htmlFor="reset-code">Reset code</label>
            <input id="reset-code" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} required value={code} onChange={(event) => setCode(event.target.value)} />
          </div>
          <div className="field">
            <label htmlFor="reset-password">New password</label>
            <input id="reset-password" type="password" autoComplete="new-password" required minLength={8} pattern="(?=.*[a-z])(?=.*[A-Z])(?=.*[0-9])(?=.*[!@#$%^&amp;*]).{8,}" aria-describedby="reset-password-hint" value={password} onChange={(event) => setPassword(event.target.value)} />
            <p className="reset-hint" id="reset-password-hint">At least 8 characters, including uppercase, lowercase, a number and ! @ # $ % ^ &amp; or *.</p>
          </div>
          <div className="field">
            <label htmlFor="reset-confirm">Confirm new password</label>
            <input id="reset-confirm" type="password" autoComplete="new-password" required value={confirm} onChange={(event) => setConfirm(event.target.value)} />
          </div>
          <div className="reset-actions">
            <button type="button" className="reset-link" disabled={busy} onClick={() => void sendCode()}>Resend code</button>
            <button type="button" className="reset-link" disabled={busy} onClick={() => { setSentTo(""); setCheckedEmail(""); setCode(""); setError(""); }}>Change email</button>
          </div>
        </>}
        <button className="button yellow login-submit" type="submit" disabled={busy || checking}>{busy ? "Please wait..." : checking ? "Checking email..." : sentTo ? "Update password" : checkedEmail ? "Send reset code" : "Check email"}</button>
        {error && <p className="reset-error" role="alert">{error}</p>}
      </form>}
      <button type="button" className="reset-back" disabled={busy} onClick={() => onBack(email)}>Back to sign in</button>
    </>
  );
}
