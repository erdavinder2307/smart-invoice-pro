import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Alert,
  Box,
  Button,
  Card,
  CircularProgress,
  Container,
  IconButton,
  InputAdornment,
  TextField,
  Typography
} from '@mui/material';
import { ArrowBack, Visibility, VisibilityOff } from '@mui/icons-material';
import Header from '../components/Layout/Header';
import Footer from '../components/Layout/Footer';
import SeoHead from '../seo/SeoHead';
import { createApiUrl } from '../config/api';

// The rules of the sign-up form. The API trims a password, so one with a space at either end would not work at login.
const PASSWORD_RULES = [
  ['At least 8 characters', (value) => value.length >= 8],
  ['One uppercase letter', (value) => /[A-Z]/.test(value)],
  ['One lowercase letter', (value) => /[a-z]/.test(value)],
  ['One number', (value) => /\d/.test(value)],
  ['One special character', (value) => /[!@#$%^&*(),.?":{}|<>]/.test(value)],
  ['No space at the start or end', (value) => value === value.trim()]
];

const passwordProblem = (password) => {
  const missing = PASSWORD_RULES.filter(([, isMet]) => !isMet(password)).map(([text]) => text.toLowerCase());
  return missing.length ? `Still needed: ${missing.join(', ')}` : '';
};

/** Returns '' when all went well, else what to tell the user. */
const post = async (path, body) => {
  let response;
  try {
    response = await fetch(createApiUrl(path), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    });
  } catch {
    return 'We could not reach the server. Check your connection, then try again.';
  }
  if (response.ok) return '';
  if (response.status === 429) return 'Too many tries. Wait 15 minutes, then try again.';
  const data = await response.json().catch(() => null);
  return data?.error || 'Something went wrong. Please try again.';
};

/**
 * Password reset in one page: the email, then the emailed code with a new password.
 * The code and the password stay in this component: never in the address, browser storage or a log.
 */
const ForgotPassword = () => {
  const navigate = useNavigate();
  const [step, setStep] = useState('email');
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [problems, setProblems] = useState({});
  const [error, setError] = useState('');
  const [resent, setResent] = useState(false);
  const [loading, setLoading] = useState(false);

  const send = async (path, body) => {
    setError('');
    setResent(false);
    setLoading(true);
    const failure = await post(path, body);
    setLoading(false);
    setError(failure);
    return !failure;
  };

  const requestCode = () => send('/api/auth/password-reset/request', { email: email.trim() });

  const submitEmail = async (event) => {
    event.preventDefault();
    if (loading) return;
    const valid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
    setProblems(valid ? {} : { email: 'Enter a valid email address' });
    if (valid && await requestCode()) setStep('code');
  };

  const sendNewCode = async () => {
    setProblems({});
    if (await requestCode()) {
      setCode('');
      setResent(true);
    }
  };

  const submitPassword = async (event) => {
    event.preventDefault();
    if (loading) return;
    const found = {
      code: code.trim() ? '' : 'Enter the code from the email',
      password: passwordProblem(password),
      confirm: confirm === password ? '' : 'Passwords do not match'
    };
    setProblems(found);
    if (Object.values(found).some(Boolean)) return;
    if (await send('/api/auth/password-reset/confirm', { token: code.trim(), new_password: password })) {
      forgetSecrets();
      setStep('done');
    }
  };

  const forgetSecrets = () => {
    setCode('');
    setPassword('');
    setConfirm('');
    setShowPassword(false);
  };

  const changeEmail = () => {
    forgetSecrets();
    setProblems({});
    setError('');
    setResent(false);
    setStep('email');
  };

  const input = (name, label, value, setValue, props = {}) => (
    <TextField
      fullWidth
      margin="normal"
      id={`reset-${name}`}
      name={name}
      label={label}
      value={value}
      onChange={(event) => {
        setValue(event.target.value);
        setProblems((current) => ({ ...current, [name]: '' }));
      }}
      error={Boolean(problems[name])}
      helperText={problems[name] || props.hint}
      disabled={loading}
      type={props.type}
      autoFocus={props.autoFocus}
      autoComplete={props.autoComplete}
      inputProps={{ autoCapitalize: 'none', spellCheck: false }}
      InputProps={props.InputProps}
    />
  );

  const submitButton = (label) => (
    <Button fullWidth variant="contained" size="large" type="submit" disabled={loading} sx={{ mt: 2, mb: 1, py: 1.5 }}>
      {loading ? <CircularProgress size={24} aria-label="Sending" /> : label}
    </Button>
  );

  const backToSignIn = (
    <Button fullWidth startIcon={<ArrowBack />} onClick={() => navigate('/login')} disabled={loading}>
      Back to sign in
    </Button>
  );

  const passwordType = showPassword ? 'text' : 'password';
  const showPasswordButton = (
    <InputAdornment position="end">
      <IconButton
        aria-label={showPassword ? 'Hide passwords' : 'Show passwords'}
        onClick={() => setShowPassword(!showPassword)}
        edge="end"
      >
        {showPassword ? <VisibilityOff /> : <Visibility />}
      </IconButton>
    </InputAdornment>
  );

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
      <SeoHead
        title="Reset your password"
        description="Reset your Solidev Books password with a code sent to your email."
        canonicalPath="/forgot-password"
        robots="noindex,follow"
      />
      <Header />

      <Box
        sx={{
          flex: 1,
          background: 'linear-gradient(135deg, #0a0e27 0%, #1e3a8a 50%, #0f172a 100%)',
          display: 'flex',
          alignItems: 'center',
          py: { xs: 4, md: 8 }
        }}
      >
        <Container maxWidth="sm">
          <Card sx={{ p: { xs: 3, md: 4 }, borderRadius: 2 }}>
            <Typography component="h1" variant="h5" sx={{ fontWeight: 700, mb: 1 }}>
              {{ email: 'Reset your password', code: 'Check your email', done: 'Password reset' }[step]}
            </Typography>

            {error && <Alert severity="error" sx={{ my: 2 }}>{error}</Alert>}

            {step === 'email' && (
              <form onSubmit={submitEmail} noValidate>
                <Typography color="text.secondary">
                  Enter the email address of your account. We will send you a code to set a new password.
                </Typography>
                {input('email', 'Email address', email, setEmail, { type: 'email', autoComplete: 'email' })}
                {submitButton('Send reset code')}
                {backToSignIn}
              </form>
            )}

            {step === 'code' && (
              <form onSubmit={submitPassword} noValidate aria-label="Set a new password">
                {/* The same text whether or not the email has an account. */}
                <Typography color="text.secondary">
                  If that email is registered, a password reset code has been sent to it. The code works once, for
                  30 minutes. Check your spam folder too.
                </Typography>
                {resent && (
                  <Alert severity="info" sx={{ my: 2 }}>
                    If that email is registered, a new code has been sent to it. Only the newest code works.
                  </Alert>
                )}
                {input('code', 'Reset code', code, setCode, { autoFocus: true, autoComplete: 'one-time-code' })}
                {input('password', 'New password', password, setPassword, {
                  type: passwordType,
                  autoComplete: 'new-password',
                  hint: 'At least 8 characters, with an uppercase and a lowercase letter, a number and a special character',
                  InputProps: { endAdornment: showPasswordButton }
                })}
                {input('confirm', 'Confirm new password', confirm, setConfirm, {
                  type: passwordType,
                  autoComplete: 'new-password'
                })}
                {submitButton('Reset password')}
                <Button fullWidth onClick={sendNewCode} disabled={loading}>Send a new code</Button>
                <Button fullWidth onClick={changeEmail} disabled={loading}>Use a different email</Button>
                {backToSignIn}
              </form>
            )}

            {step === 'done' && (
              <>
                <Alert severity="success" sx={{ my: 2 }}>
                  Your password has been reset. Sign in with your new password.
                </Alert>
                <Button fullWidth variant="contained" size="large" onClick={() => navigate('/login')}>Sign in</Button>
              </>
            )}
          </Card>
        </Container>
      </Box>

      <Footer />
    </Box>
  );
};

export default ForgotPassword;
