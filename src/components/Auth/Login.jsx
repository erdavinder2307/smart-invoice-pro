import React, { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import {
  Box,
  Card,
  CardContent,
  TextField,
  Button,
  Typography,
  Container,
  Grid,
  Alert,
  FormControlLabel,
  Checkbox,
  InputAdornment,
  IconButton,
  Link,
  CircularProgress
} from "@mui/material";
import {
  Visibility,
  VisibilityOff,
  Person,
  Lock,
  LoginOutlined,
  BugReport
} from "@mui/icons-material";
import { AnimatePresence, motion } from 'framer-motion';
import Header from '../Layout/Header';
import Footer from '../Layout/Footer';
import SeoHead from '../../seo/SeoHead';
import { useAuth } from "../../context/AuthContext";

// ── Dev-only autofill config (only active in NODE_ENV=development) ───────────
// Passwords come only from the local, git-ignored .env; a role without one is not shown.
const IS_DEV = process.env.NODE_ENV === 'development';

const DEV_USERS = IS_DEV
  ? [
      {
        role: 'Admin',
        color: '#dc2626',
        bg: 'rgba(220,38,38,0.12)',
        email: process.env.REACT_APP_DEV_ADMIN_EMAIL || 'dev.admin@solidevbooks.local',
        password: process.env.REACT_APP_DEV_ADMIN_PASSWORD || '',
        description: 'Full access to all modules',
      },
      {
        role: 'Manager',
        color: '#7c3aed',
        bg: 'rgba(124,58,237,0.12)',
        email: process.env.REACT_APP_DEV_MANAGER_EMAIL || 'dev.manager@solidevbooks.local',
        password: process.env.REACT_APP_DEV_MANAGER_PASSWORD || '',
        description: 'All modules except settings',
      },
      {
        role: 'Sales',
        color: '#059669',
        bg: 'rgba(5,150,105,0.12)',
        email: process.env.REACT_APP_DEV_SALES_EMAIL || 'dev.sales@solidevbooks.local',
        password: process.env.REACT_APP_DEV_SALES_PASSWORD || '',
        description: 'Invoices, quotes, customers',
      },
      {
        role: 'Accountant',
        color: '#0284c7',
        bg: 'rgba(2,132,199,0.12)',
        email: process.env.REACT_APP_DEV_ACCOUNTANT_EMAIL || 'dev.accountant@solidevbooks.local',
        password: process.env.REACT_APP_DEV_ACCOUNTANT_PASSWORD || '',
        description: 'Bills, expenses, reports',
      },
      {
        role: 'Purchaser',
        color: '#d97706',
        bg: 'rgba(217,119,6,0.12)',
        email: process.env.REACT_APP_DEV_PURCHASER_EMAIL || 'dev.purchaser@solidevbooks.local',
        password: process.env.REACT_APP_DEV_PURCHASER_PASSWORD || '',
        description: 'Vendors, purchase orders, bills',
      },
    ].filter((user) => user.password)
  : [];


const LoginPage = () => {
  const { login, sessionExpired, isAuthenticated, loading: authLoading } = useAuth();
  const [credentials, setCredentials] = useState({ username: "", password: "" });
  const [fieldErrors, setFieldErrors] = useState({ username: "", password: "" });
  const [error, setError] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const [activeDevRole, setActiveDevRole] = useState(null);

  // Redirect to dashboard only when AuthContext confirms an active session
  useEffect(() => {
    if (!authLoading && isAuthenticated) {
      navigate('/dashboard', { replace: true });
    }
  }, [authLoading, isAuthenticated, navigate]);

  // ── Dev autofill handler ──────────────────────────────────────────────────
  const handleDevAutofill = useCallback((user) => {
    setCredentials({ username: user.email, password: user.password });
    setFieldErrors({ username: '', password: '' });
    setError('');
    setActiveDevRole(user.role);
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setCredentials({ ...credentials, [name]: value });
    setFieldErrors((prev) => ({ ...prev, [name]: "" }));
  };

  const validateAuthForm = () => {
    const username = credentials.username.trim();
    const password = credentials.password;
    const nextFieldErrors = { username: '', password: '' };
    let firstError = '';

    if (!username) {
      nextFieldErrors.username = 'Username is required.';
      firstError = firstError || nextFieldErrors.username;
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(username)) {
      nextFieldErrors.username = 'Enter a valid email address.';
      firstError = firstError || nextFieldErrors.username;
    }
    if (!password.trim()) {
      nextFieldErrors.password = 'Password is required.';
      firstError = firstError || nextFieldErrors.password;
    }

    return {
      fieldErrors: nextFieldErrors,
      message: firstError
    };
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    const validation = validateAuthForm();
    setFieldErrors(validation.fieldErrors);
    if (validation.message) {
      setError(validation.message);
      return;
    }

    setLoading(true);

    try {
      await login({
        username: credentials.username.trim(),
        password: credentials.password
      });
      navigate("/dashboard");
    } catch (err) {
      setError("Invalid username or password");
    }
    setLoading(false);
  };

  const fadeInUp = {
    hidden: { opacity: 0, y: 30 },
    visible: {
      opacity: 1,
      y: 0,
      transition: { duration: 0.6, ease: 'easeOut' }
    }
  };

  const staggerContainer = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1,
        delayChildren: 0.2
      }
    }
  };

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
      <SeoHead
        title="Sign In to Invoice Management | Solidev Books"
        description="Sign in to your Solidev Books account to access your invoicing and financial management dashboard."
        canonicalPath="/login"
        robots="noindex,follow"
      />
      <Header />

      <Box
        component={motion.div}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.5 }}
        sx={{
          flex: 1,
          background: 'linear-gradient(135deg, #0a0e27 0%, #1e3a8a 50%, #0f172a 100%)',
          color: 'white',
          display: 'flex',
          alignItems: 'center',
          py: { xs: 4, md: 8 },
          position: 'relative',
          overflow: 'hidden'
        }}
      >
        {/* Background decorations */}
        <Box
          sx={{
            position: 'absolute',
            top: '10%',
            right: '-5%',
            width: '400px',
            height: '400px',
            borderRadius: '50%',
            background: 'radial-gradient(circle, rgba(30,58,138,0.3) 0%, transparent 70%)',
            filter: 'blur(60px)',
            pointerEvents: 'none'
          }}
        />
        <Box
          sx={{
            position: 'absolute',
            bottom: '10%',
            left: '-5%',
            width: '350px',
            height: '350px',
            borderRadius: '50%',
            background: 'radial-gradient(circle, rgba(59,130,246,0.2) 0%, transparent 70%)',
            filter: 'blur(60px)',
            pointerEvents: 'none'
          }}
        />

        <Container maxWidth="lg">
          <Grid container spacing={4} alignItems="center">
            <Grid size={{ xs: 12, md: 6, lg: 5 }} sx={{ mx: 'auto' }}>
              <motion.div
                initial="hidden"
                animate="visible"
                variants={staggerContainer}
              >
                <Card
                  elevation={24}
                  sx={{
                    backdropFilter: 'blur(20px)',
                    background: 'rgba(255, 255, 255, 0.98)',
                    borderRadius: 4,
                    overflow: 'visible',
                    boxShadow: '0 20px 60px rgba(0,0,0,0.3)',
                    maxHeight: 'none'
                  }}
                >
                  <CardContent sx={{ p: { xs: 3, md: 5 }, overflow: 'visible' }}>
                    {/* Header */}
                    <motion.div variants={fadeInUp}>
                      <Box sx={{ textAlign: 'center', mb: 4 }}>
                        <Box
                          sx={{
                            display: 'inline-flex',
                            p: 2,
                            borderRadius: '50%',
                            bgcolor: 'primary.main',
                            mb: 2
                          }}
                        >
                          <LoginOutlined sx={{ fontSize: 40, color: 'white' }} />
                        </Box>
                        <Typography variant="h4" fontWeight={700} color="primary.main" gutterBottom>
                          Welcome Back
                        </Typography>
                        <Typography variant="body1" color="text.secondary">
                          Sign in to access your dashboard
                        </Typography>
                      </Box>
                    </motion.div>

                    {/* Alerts — AnimatePresence avoids stagger-hidden opacity on dynamic errors */}
                    <AnimatePresence mode="wait">
                      {sessionExpired && !error && (
                        <motion.div
                          key="session-expired"
                          initial={{ opacity: 0, y: -8 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0 }}
                        >
                          <Alert severity="warning" sx={{ mb: 3, borderRadius: 2 }}>
                            Session expired. Please login again.
                          </Alert>
                        </motion.div>
                      )}
                      {error && (
                        <motion.div
                          key="login-error"
                          initial={{ opacity: 0, y: -8 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0 }}
                        >
                          <Alert severity="error" sx={{ mb: 3, borderRadius: 2 }}>
                            {error}
                          </Alert>
                        </motion.div>
                      )}
                    </AnimatePresence>

                    {/* Form */}
                    <Box component="form" onSubmit={handleSubmit} noValidate sx={{ width: '100%' }}>
                      {/* Username Field */}
                      <TextField
                        fullWidth
                        label="Username"
                        name="username"
                        type="email"
                        value={credentials.username}
                        onChange={handleChange}
                        error={Boolean(fieldErrors.username)}
                        helperText={fieldErrors.username || ' '}
                        variant="outlined"
                        margin="normal"
                        InputProps={{
                          startAdornment: (
                            <InputAdornment position="start">
                              <Person color="action" />
                            </InputAdornment>
                          ),
                        }}
                        sx={{ mb: 2 }}
                      />

                      {/* Password Field */}
                      <TextField
                        fullWidth
                        label="Password"
                        name="password"
                        type={showPassword ? 'text' : 'password'}
                        value={credentials.password}
                        onChange={handleChange}
                        error={Boolean(fieldErrors.password)}
                        helperText={fieldErrors.password || ' '}
                        variant="outlined"
                        margin="normal"
                        InputProps={{
                          startAdornment: (
                            <InputAdornment position="start">
                              <Lock color="action" />
                            </InputAdornment>
                          ),
                          endAdornment: (
                            <InputAdornment position="end">
                              <IconButton
                                onClick={() => setShowPassword(!showPassword)}
                                edge="end"
                              >
                                {showPassword ? <VisibilityOff /> : <Visibility />}
                              </IconButton>
                            </InputAdornment>
                          ),
                        }}
                        sx={{ mb: 2 }}
                      />

                      {/* Remember Me & Forgot Password */}
                      <motion.div variants={fadeInUp}>
                        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
                          <FormControlLabel
                            control={
                              <Checkbox
                                checked={rememberMe}
                                onChange={(e) => setRememberMe(e.target.checked)}
                                color="primary"
                              />
                            }
                            label="Remember me"
                          />
                          <Link
                            component="button"
                            type="button"
                            variant="body2"
                            onClick={() => console.log('Forgot password clicked')}
                            sx={{ textDecoration: 'none' }}
                          >
                            Forgot Password?
                          </Link>
                        </Box>
                      </motion.div>

                      {/* ── Dev RBAC Autofill Panel (development only) ── */}
                      {IS_DEV && DEV_USERS.length > 0 && (
                        <Box
                          sx={{
                            mb: 3,
                            p: 2,
                            borderRadius: 2,
                            border: '1.5px dashed #f59e0b',
                            background: 'rgba(254,243,199,0.7)',
                            backdropFilter: 'blur(4px)',
                          }}
                        >
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75, mb: 1.5 }}>
                            <BugReport sx={{ fontSize: 16, color: '#b45309' }} />
                            <Typography
                              variant="caption"
                              fontWeight={700}
                              sx={{ color: '#92400e', textTransform: 'uppercase', letterSpacing: '0.08em' }}
                            >
                              Dev — Quick Login
                            </Typography>
                          </Box>
                          <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
                            {DEV_USERS.map((user) => (
                              <Box
                                key={user.role}
                                component="button"
                                type="button"
                                id={`dev-autofill-${user.role.toLowerCase()}`}
                                onClick={() => handleDevAutofill(user)}
                                title={user.description}
                                sx={{
                                  cursor: 'pointer',
                                  border: activeDevRole === user.role
                                    ? `2px solid ${user.color}`
                                    : `1.5px solid ${user.color}55`,
                                  borderRadius: '20px',
                                  px: 1.5,
                                  py: 0.5,
                                  background: activeDevRole === user.role ? user.bg : 'white',
                                  color: user.color,
                                  fontSize: '0.78rem',
                                  fontWeight: activeDevRole === user.role ? 700 : 500,
                                  fontFamily: 'inherit',
                                  transition: 'all 0.15s ease',
                                  outline: 'none',
                                  '&:hover': {
                                    background: user.bg,
                                    borderColor: user.color,
                                    fontWeight: 700,
                                    transform: 'scale(1.04)',
                                  },
                                }}
                              >
                                {user.role}
                              </Box>
                            ))}
                          </Box>
                          {activeDevRole && (
                            <Typography
                              variant="caption"
                              sx={{ display: 'block', mt: 1, color: '#78350f', fontSize: '0.7rem' }}
                            >
                              Filled as <strong>{activeDevRole}</strong> — press Sign In to continue
                            </Typography>
                          )}
                        </Box>
                      )}

                     {/* Submit Button */}
                      <motion.div variants={fadeInUp}>
                        <Button
                          component={motion.button}
                          whileHover={{ scale: 1.02 }}
                          whileTap={{ scale: 0.98 }}
                          type="submit"
                          fullWidth
                          variant="contained"
                          size="large"
                          disabled={loading}
                          sx={{
                            mb: 2,
                            py: 1.5,
                            background: 'linear-gradient(135deg, #0057e7 0%, #1976d2 100%)',
                            borderRadius: 2,
                            fontSize: '1.1rem',
                            fontWeight: 600,
                            textTransform: 'none',
                            boxShadow: '0 4px 12px rgba(0, 87, 231, 0.3)',
                            '&:hover': {
                              background: 'linear-gradient(135deg, #003fa3 0%, #1565c0 100%)',
                              boxShadow: '0 6px 16px rgba(0, 87, 231, 0.4)',
                            }
                          }}
                          startIcon={loading && <CircularProgress size={20} color="inherit" />}
                        >
                          {loading ? 'Please wait...' : 'Sign In'}
                        </Button>
                      </motion.div>

                      {/* Customer Portal Link */}
                      <motion.div variants={fadeInUp}>
                        <Button
                          component={motion.button}
                          whileHover={{ scale: 1.02 }}
                          whileTap={{ scale: 0.98 }}
                          fullWidth
                          variant="outlined"
                          size="large"
                          onClick={() => navigate('/customer/login')}
                          sx={{
                            py: 1.5,
                            mb: 2,
                            borderRadius: 2,
                            fontSize: '1rem',
                            fontWeight: 600,
                            textTransform: 'none',
                            borderColor: 'secondary.main',
                            color: 'secondary.main',
                            '&:hover': {
                              bgcolor: 'secondary.main',
                              color: 'white',
                              borderColor: 'secondary.main'
                            }
                          }}
                        >
                          Customer Portal Login
                        </Button>
                      </motion.div>

                      {/* Sign up */}
                      <motion.div variants={fadeInUp}>
                        <Button
                          component={motion.button}
                          whileHover={{ scale: 1.02 }}
                          whileTap={{ scale: 0.98 }}
                          fullWidth
                          variant="text"
                          size="large"
                          onClick={() => navigate('/signup')}
                          sx={{
                            py: 1.5,
                            borderRadius: 2,
                            fontSize: '1rem',
                            fontWeight: 600,
                            textTransform: 'none',
                            color: 'primary.main',
                            '&:hover': {
                              bgcolor: 'primary.50'
                            }
                          }}
                        >
                          Don&apos;t have an account? Sign Up
                        </Button>
                      </motion.div>
                    </Box>

                    {/* Footer Text */}
                    <Typography
                      variant="body2"
                      color="text.secondary"
                      align="center"
                      sx={{ mt: 3 }}
                    >
                      By continuing, you agree to our{' '}
                      <Link href="/terms" underline="hover">Terms of Service</Link>
                      {' '}and{' '}
                      <Link href="/privacy" underline="hover">Privacy Policy</Link>
                    </Typography>
                  </CardContent>
                </Card>
              </motion.div>
            </Grid>
          </Grid>
        </Container>
      </Box>

      <Footer />
    </Box>
  );
};

export default LoginPage;
