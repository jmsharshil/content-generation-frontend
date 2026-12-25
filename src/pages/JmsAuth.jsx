import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Mail, Lock, ArrowRight, Building, Eye, EyeOff } from 'lucide-react';
import { useLoader } from '../context/LoaderContext';
import { useToast } from '../context/ToastContext';

const JmsAuth = () => {
  const [isLogin, setIsLogin] = useState(true);
  const [formData, setFormData] = useState({ email: '', password: '', businessName: '' });
  const [showPassword, setShowPassword] = useState(false);
  const passwordRef = React.useRef(null);
  const navigate = useNavigate();
  const { showLoader, hideLoader } = useLoader();
  const { showToast } = useToast();

  const handleInputChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    // Custom Validation
    if (!isLogin && !formData.businessName.trim()) {
      showToast('Please enter your business name.', 'error');
      return;
    }
    if (!formData.email.trim()) {
      showToast('Please enter your email address.', 'error');
      return;
    }
    if (!formData.password) {
      showToast('Please enter your password.', 'error');
      return;
    }

    showLoader(isLogin ? 'Authenticating...' : 'Creating Account...');
    try {
      const endpoint = isLogin ? '/api/auth/login/' : '/api/auth/signup/';
      const payload = isLogin 
        ? { username: formData.email, password: formData.password }
        : { email: formData.email, password: formData.password, business_name: formData.businessName };

      const response = await fetch(`${import.meta.env.VITE_API_URL}${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await response.json();

      if (response.ok) {
        if (!isLogin) {
          const loginRes = await fetch(`${import.meta.env.VITE_API_URL}/api/auth/login/`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username: formData.email, password: formData.password })
          });
          const loginData = await loginRes.json();
          if (loginRes.ok) {
            sessionStorage.clear();
            localStorage.setItem('jwt_token', loginData.access);
            localStorage.setItem('jwt_refresh', loginData.refresh);
            hideLoader(); showToast('Account created!', 'success'); navigate('/meta-connect');
          } else { throw new Error('Auto-login failed.'); }
        } else {
          sessionStorage.clear();
          localStorage.setItem('jwt_token', data.access);
          localStorage.setItem('jwt_refresh', data.refresh);

          let targetRoute = '/meta-connect';
          try {
            const metaRes = await fetch(`${import.meta.env.VITE_API_URL}/api/meta/status/`, {
              headers: { 'Authorization': `Bearer ${data.access}` }
            });
            if (metaRes.ok) {
              const metaData = await metaRes.json();
              if (metaData.is_connected) {
                targetRoute = '/dashboard';
              }
            }
          } catch (metaErr) {
            console.error('Meta status check error:', metaErr);
          }

          hideLoader();
          showToast('Welcome back!', 'success');
          navigate(targetRoute, { replace: true });
        }
      } else {
        hideLoader();
        const msg = data.detail || data.error || Object.values(data)[0]?.[0] || 'Authentication failed.';
        showToast(msg, 'error');
      }
    } catch (error) { hideLoader(); showToast('Network error.', 'error'); }
  };

  return (
    <div className="auth-wrapper" style={{ display: 'flex', minHeight: '100vh', width: '100vw', justifyContent: 'center', alignItems: 'center' }}>
      <div className="auth-container" style={{ display: 'flex', width: '100%', maxWidth: '1240px', alignItems: 'center' }}>
        
        {/* Left side — hidden on mobile */}
        <div className="auth-branding" style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', padding: '3rem' }}>
          <div>
            <img src="https://hrmsknowcraftstorage.blob.core.windows.net/media/JMS.png" alt="JMS" style={{ height: '54px', marginBottom: '2rem' }} />
            <h1 style={{ fontSize: '2.6rem', marginBottom: '0.85rem', lineHeight: '1.22', fontWeight: '700' }}>
              Automate your<br/><span className="text-gradient">content engine.</span>
            </h1>
            <p style={{ color: 'var(--color-text-muted)', fontSize: '1.08rem', maxWidth: '460px', lineHeight: '1.65' }}>
              Connect your Meta accounts, define your brand voice, and let AI generate your social calendar.
            </p>
          </div>
        </div>

        {/* Right side - Auth Form */}
        <div style={{ flex: 1, display: 'flex', justifyContent: 'center', alignItems: 'center', padding: '2rem' }}>
        <div className="glass-panel" style={{ width: '100%', maxWidth: '460px', padding: '2.5rem' }}>
          
          {/* Mobile logo */}
          <div className="auth-mobile-logo" style={{ display: 'none', textAlign: 'center', marginBottom: '1.25rem' }}>
            <img src="https://hrmsknowcraftstorage.blob.core.windows.net/media/JMS.png" alt="JMS" style={{ height: '42px' }} />
          </div>

          <h2 style={{ fontSize: '1.5rem', marginBottom: '1.75rem', textAlign: 'center', fontWeight: '600' }}>
            {isLogin ? 'Welcome back' : 'Create an account'}
          </h2>

          <form onSubmit={handleSubmit} noValidate style={{ display: 'flex', flexDirection: 'column', gap: '1.2rem' }}>
            {!isLogin && (
              <div>
                <label className="label" style={{ fontSize: '0.82rem', marginBottom: '0.45rem' }}>Business Name</label>
                <div style={{ position: 'relative' }}>
                  <Building size={18} color="var(--color-text-muted)" style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)' }} />
                  <input type="text" name="businessName" className="input-field" placeholder="Acme Corp" style={{ padding: '0.8rem 1rem 0.8rem 2.75rem', fontSize: '0.95rem' }} value={formData.businessName} onChange={handleInputChange} required />
                </div>
              </div>
            )}
            <div>
              <label className="label" style={{ fontSize: '0.82rem', marginBottom: '0.45rem' }}>Email</label>
              <div style={{ position: 'relative' }}>
                <Mail size={18} color="var(--color-text-muted)" style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)' }} />
                <input 
                  type="email" 
                  name="email" 
                  className="input-field" 
                  placeholder="you@company.com" 
                  style={{ padding: '0.8rem 1rem 0.8rem 2.75rem', fontSize: '0.95rem' }} 
                  value={formData.email} 
                  onChange={handleInputChange} 
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      passwordRef.current?.focus();
                    }
                  }}
                  required 
                />
              </div>
            </div>
            <div>
              <label className="label" style={{ fontSize: '0.82rem', marginBottom: '0.45rem' }}>Password</label>
              <div style={{ position: 'relative' }}>
                <Lock size={18} color="var(--color-text-muted)" style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)' }} />
                <input 
                  type={showPassword ? 'text' : 'password'} 
                  name="password" 
                  ref={passwordRef}
                  className="input-field" 
                  placeholder="••••••••" 
                  style={{ padding: '0.8rem 2.75rem 0.8rem 2.75rem', fontSize: '0.95rem' }} 
                  value={formData.password} 
                  onChange={handleInputChange} 
                  required 
                />
                <div 
                  onClick={() => setShowPassword(!showPassword)}
                  style={{ position: 'absolute', right: '14px', top: '50%', transform: 'translateY(-50%)', cursor: 'pointer', display: 'flex', color: 'var(--color-text-muted)' }}
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </div>
              </div>
            </div>
            <button type="submit" className="btn btn-primary" style={{ width: '100%', marginTop: '0.6rem', justifyContent: 'center', padding: '0.85rem', fontSize: '1rem' }}>
              <span>{isLogin ? 'Sign In' : 'Sign Up'}</span>
              <ArrowRight size={18} />
            </button>
          </form>

          <div style={{ marginTop: '1.5rem', textAlign: 'center', fontSize: '0.92rem', color: 'var(--color-text-muted)' }}>
            {isLogin ? "Don't have an account? " : "Already have an account? "}
            <span style={{ color: 'var(--color-primary)', cursor: 'pointer', fontWeight: '500' }} onClick={() => setIsLogin(!isLogin)}>
              {isLogin ? 'Sign up' : 'Sign in'}
            </span>
          </div>
        </div>
      </div>
      </div>
      
      <style>{`
        @media (max-width: 768px) {
          .auth-wrapper {
            flex-direction: column !important;
            height: auto !important;
            min-height: 100vh;
          }
          .auth-branding {
            display: none !important;
          }
          .auth-mobile-logo {
            display: block !important;
          }
        }
      `}</style>
    </div>
  );
};

export default JmsAuth;
