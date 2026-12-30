import React, { useState, useEffect } from 'react';
import SidebarLayout from '../components/SidebarLayout';
import { User, Building, Mail, Hash, Globe, Edit3, Save, X } from 'lucide-react';
import { useToast } from '../context/ToastContext';
import { useLoader } from '../context/LoaderContext';
import { useNavigate } from 'react-router-dom';
import { parseApiError, formatApiError } from '../utils/apiError';

const Profile = () => {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const { showLoader, hideLoader } = useLoader();
  const [profile, setProfile] = useState(() => {
    const id = localStorage.getItem('user_id');
    const email = localStorage.getItem('user_email');
    const name = localStorage.getItem('business_name');
    return (id || email || name) ? { id, email, business_name: name } : null;
  });
  
  const [metaInfo, setMetaInfo] = useState(() => {
    return { 
      isConnected: localStorage.getItem('meta_is_connected') === 'true', 
      pageId: localStorage.getItem('meta_page_id'), 
      pageName: localStorage.getItem('meta_page_name'),
      adAccountId: localStorage.getItem('meta_ad_account_id')
    };
  });
  const [isLoadingMeta, setIsLoadingMeta] = useState(() => localStorage.getItem('meta_is_connected') === null);

  const [pages, setPages] = useState([]);
  const [isEditingPage, setIsEditingPage] = useState(false);
  const [selectedPage, setSelectedPage] = useState('');

  const [adAccounts, setAdAccounts] = useState([]);
  const [isEditingAdAccount, setIsEditingAdAccount] = useState(false);
  const [selectedAdAccount, setSelectedAdAccount] = useState('');

  useEffect(() => {
    fetchProfile();
    fetchMetaStatus();
  }, []);

  const fetchMetaStatus = async () => {
    try {
      const response = await fetch(`${import.meta.env.VITE_API_URL}/api/meta/status/`, {
        headers: { 'Authorization': `Bearer ${localStorage.getItem('jwt_token')}` }
      });
      if (response.ok) {
        const data = await response.json();
        let pageName = localStorage.getItem('meta_page_name') || null;

        // Immediately reflect connection status without waiting for slower Meta Graph API calls
        setMetaInfo(prev => ({
          ...prev,
          isConnected: data.is_connected,
          pageId: data.page_id,
          adAccountId: data.ad_account_id,
        }));
        setIsLoadingMeta(false);
        setSelectedPage(data.page_id || '');
        setSelectedAdAccount(data.ad_account_id || '');
        localStorage.setItem('meta_is_connected', data.is_connected);
        if (data.page_id) localStorage.setItem('meta_page_id', data.page_id);
        if (data.ad_account_id) localStorage.setItem('meta_ad_account_id', data.ad_account_id);
        
        if (data.is_connected) {
          const authHeaders = { 'Authorization': `Bearer ${localStorage.getItem('jwt_token')}` };
          const [pagesRes, adRes] = await Promise.all([
            fetch(`${import.meta.env.VITE_API_URL}/api/meta/pages/`, { headers: authHeaders }),
            fetch(`${import.meta.env.VITE_API_URL}/api/meta/ad-accounts/`, { headers: authHeaders })
          ]);

          if (pagesRes.ok) {
            const pagesData = await pagesRes.json();
            const pagesArray = Array.isArray(pagesData) ? pagesData : (pagesData.pages || pagesData.data || []);
            setPages(pagesArray);
            
            if (data.page_id) {
              const connectedPage = pagesArray.find(p => p.id === data.page_id);
              if (connectedPage) pageName = connectedPage.name;
            }
          } else {
            const errMsg = await parseApiError(pagesRes, 'Failed to load Facebook pages');
            showToast(errMsg, 'error');
          }

          if (adRes.ok) {
            const adData = await adRes.json();
            const adArray = Array.isArray(adData) ? adData : (adData.ad_accounts || adData.data || []);
            setAdAccounts(adArray);
          } else {
            const errMsg = await parseApiError(adRes, 'Failed to load Meta Ad Accounts');
            showToast(errMsg, 'error');
          }
        }
        
        setMetaInfo({ isConnected: data.is_connected, pageId: data.page_id, pageName, adAccountId: data.ad_account_id });
        if (pageName) localStorage.setItem('meta_page_name', pageName);
      }
    } catch (error) {
      console.error('Failed to load meta status', error);
    } finally {
      setIsLoadingMeta(false);
    }
  };

  const fetchProfile = async () => {
    try {
      const response = await fetch(`${import.meta.env.VITE_API_URL}/api/auth/me/`, {
        headers: { 'Authorization': `Bearer ${localStorage.getItem('jwt_token')}` }
      });
      if (response.ok) {
        const data = await response.json();
        setProfile(data);
        if (data.id) localStorage.setItem('user_id', data.id);
        if (data.email) localStorage.setItem('user_email', data.email);
        if (data.business_name) localStorage.setItem('business_name', data.business_name);
      } else {
        showToast('Failed to load profile data', 'error');
      }
    } catch (error) {
      showToast('Could not load profile.', 'error');
    }
  };

  const handleSavePage = async () => {
    if (!selectedPage) {
      showToast('Please select a page first', 'info');
      return;
    }
    
    showLoader('Saving page selection...');
    try {
      const res = await fetch(`${import.meta.env.VITE_API_URL}/api/meta/pages/`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('jwt_token')}`
        },
        body: JSON.stringify({ page_id: selectedPage })
      });
      
      if (res.ok) {
        showToast('Facebook page updated successfully!', 'success');
        setIsEditingPage(false);
        fetchMetaStatus(); // Refresh to get updated names
      } else {
        const errMsg = await parseApiError(res, 'Failed to update page');
        showToast(errMsg, 'error');
      }
    } catch (err) {
      showToast('Network error', 'error');
    } finally {
      hideLoader();
    }
  };

  const handleSaveAdAccount = async () => {
    if (!selectedAdAccount) {
      showToast('Please select an Ad Account first', 'info');
      return;
    }
    
    showLoader('Saving ad account...');
    try {
      const res = await fetch(`${import.meta.env.VITE_API_URL}/api/meta/ad-accounts/`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('jwt_token')}`
        },
        body: JSON.stringify({ ad_account_id: selectedAdAccount })
      });
      
      if (res.ok) {
        showToast('Ad Account linked successfully!', 'success');
        setIsEditingAdAccount(false);
        fetchMetaStatus();
      } else {
        const errMsg = await parseApiError(res, 'Failed to link Ad Account');
        showToast(errMsg, 'error');
      }
    } catch (err) {
      showToast('Network error while saving Ad Account', 'error');
    } finally {
      hideLoader();
    }
  };

  const handleMetaConnect = async () => {
    showLoader('Connecting to Meta...');
    try {
      const response = await fetch(`${import.meta.env.VITE_API_URL}/api/meta/auth-url/`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('jwt_token')}`
        }
      });
      if (!response.ok) {
        const errMsg = await parseApiError(response, 'Could not fetch Meta login URL.');
        showToast(errMsg, 'error');
        hideLoader();
        return;
      }
      const data = await response.json();
      if (data.auth_url) {
        window.location.href = data.auth_url;
      } else {
        showToast(formatApiError(data, 'No valid URL from backend.'), 'error');
        hideLoader();
      }
    } catch (error) {
      showToast('Could not fetch Meta login URL.', 'error');
      hideLoader();
    }
  };

  const initials = (profile?.business_name || 'JM')
    .trim()
    .split(/\s+/)
    .map(w => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <SidebarLayout
      title="Profile"
      subtitle="Manage your business account details, connected Facebook Page, and Meta Ad Account."
      headerActions={
        <button
          onClick={handleMetaConnect}
          disabled={isLoadingMeta}
          className="btn btn-primary"
          style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', padding: '0.45rem 0.95rem', borderRadius: '9px' }}
        >
          <Globe size={14} />
          {isLoadingMeta ? 'Checking Meta...' : (metaInfo.isConnected ? 'Reconnect Meta' : 'Connect Meta')}
        </button>
      }
    >
      {profile ? (
        <div className="profile-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: '1rem', alignItems: 'stretch' }}>
          {/* Left Card: Business & Account Details */}
          <div style={{
            padding: '1.35rem 1.5rem',
            borderRadius: '14px',
            background: 'var(--color-bg-secondary)',
            border: '1px solid var(--color-border)',
            display: 'flex',
            flexDirection: 'column',
            gap: '1.15rem',
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.9rem', paddingBottom: '1rem', borderBottom: '1px solid var(--color-border)' }}>
              <div style={{
                width: '52px',
                height: '52px',
                borderRadius: '50%',
                background: 'var(--color-bg-tertiary)',
                border: '1px solid var(--color-border)',
                color: 'var(--color-primary)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontWeight: 700,
                fontSize: '1.05rem',
                flexShrink: 0,
              }}>
                {initials}
              </div>
              <div style={{ minWidth: 0 }}>
                <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 600, color: 'var(--color-text)' }}>
                  {profile.business_name || 'Business Name'}
                </h3>
                <p style={{ margin: '0.15rem 0 0 0', fontSize: '0.78rem', color: 'var(--color-text-muted)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {profile.email || 'No email provided'}
                </p>
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              {[
                { label: 'Email Address', value: profile.email || 'No email provided', icon: <Mail size={15} /> },
                { label: 'Business Name', value: profile.business_name || 'N/A', icon: <Building size={15} /> },
              ].map((row) => (
                <div key={row.label} style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.8rem',
                  padding: '0.75rem 0.9rem',
                  borderRadius: '10px',
                  background: 'var(--color-bg-tertiary)',
                  border: '1px solid var(--color-border)',
                }}>
                  <div style={{
                    width: '32px',
                    height: '32px',
                    borderRadius: '8px',
                    background: 'var(--color-bg-secondary)',
                    border: '1px solid var(--color-border)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: 'var(--color-primary)',
                    flexShrink: 0,
                  }}>
                    {row.icon}
                  </div>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontSize: '0.7rem', color: 'var(--color-text-muted)', textTransform: 'uppercase', letterSpacing: '0.04em', fontWeight: 600 }}>
                      {row.label}
                    </div>
                    <div style={{ fontWeight: 500, color: 'var(--color-text)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {row.value}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Right Card: Meta Integration & Linked Assets */}
          <div style={{
            padding: '1.35rem 1.5rem',
            borderRadius: '14px',
            background: 'var(--color-bg-secondary)',
            border: '1px solid var(--color-border)',
            display: 'flex',
            flexDirection: 'column',
            gap: '1rem',
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingBottom: '0.9rem', borderBottom: '1px solid var(--color-border)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                <div style={{ width: '32px', height: '32px', borderRadius: '8px', background: 'var(--color-bg-tertiary)', border: '1px solid var(--color-border)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--color-primary)' }}>
                  <Globe size={16} />
                </div>
                <div>
                  <h3 style={{ margin: 0, fontSize: '0.96rem', fontWeight: 600, color: 'var(--color-text)' }}>Meta Integration</h3>
                  <p style={{ margin: '0.1rem 0 0 0', fontSize: '0.74rem', color: 'var(--color-text-muted)' }}>Connected Facebook Page &amp; Ads Manager</p>
                </div>
              </div>
              <span style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.35rem',
                padding: '0.22rem 0.65rem',
                borderRadius: '999px',
                fontSize: '0.72rem',
                fontWeight: 600,
                background: 'var(--color-bg-tertiary)',
                border: '1px solid var(--color-border)',
                color: isLoadingMeta ? 'var(--color-text-muted)' : (metaInfo.isConnected ? 'var(--color-accent)' : 'var(--color-text-muted)'),
              }}>
                <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: isLoadingMeta ? 'var(--color-text-muted)' : (metaInfo.isConnected ? 'var(--color-accent)' : 'var(--color-text-muted)') }} />
                {isLoadingMeta ? 'Checking...' : (metaInfo.isConnected ? 'Connected' : 'Not Connected')}
              </span>
            </div>

            {/* Connected Facebook Page */}
            <div style={{ padding: '0.85rem 1rem', borderRadius: '10px', background: 'var(--color-bg-tertiary)', border: '1px solid var(--color-border)' }}>
              <div style={{ fontSize: '0.7rem', color: 'var(--color-text-muted)', textTransform: 'uppercase', letterSpacing: '0.04em', fontWeight: 600, marginBottom: '0.35rem' }}>
                Connected Facebook Page
              </div>
              {!isEditingPage ? (
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
                  <span style={{ fontWeight: 500, color: isLoadingMeta ? 'var(--color-text-muted)' : 'var(--color-text)' }}>
                    {isLoadingMeta
                      ? 'Loading...'
                      : metaInfo.pageName
                        ? metaInfo.pageName
                        : metaInfo.pageId || (metaInfo.isConnected ? 'Account linked, no page selected' : 'Not Connected')}
                  </span>
                  {metaInfo.isConnected && (
                    <button
                      onClick={() => setIsEditingPage(true)}
                      className="btn btn-secondary"
                      style={{ padding: '0.28rem 0.65rem', fontSize: '0.74rem' }}
                    >
                      <Edit3 size={12} /> Change Page
                    </button>
                  )}
                </div>
              ) : (
                <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', marginTop: '0.35rem' }}>
                  <select
                    className="input-field"
                    value={selectedPage}
                    onChange={(e) => setSelectedPage(e.target.value)}
                    style={{ flex: 1, padding: '0.4rem' }}
                  >
                    <option value="">-- Select a Facebook Page --</option>
                    {pages.map(p => (
                      <option key={p.id} value={p.id}>{p.name}</option>
                    ))}
                  </select>
                  <button className="btn btn-primary" onClick={handleSavePage} style={{ padding: '0.42rem 0.65rem' }}>
                    <Save size={14} />
                  </button>
                  <button className="btn btn-secondary" onClick={() => { setIsEditingPage(false); setSelectedPage(metaInfo.pageId || ''); }} style={{ padding: '0.42rem 0.65rem' }}>
                    <X size={14} />
                  </button>
                </div>
              )}
            </div>

            {/* Ads Manager Account */}
            <div style={{ padding: '0.85rem 1rem', borderRadius: '10px', background: 'var(--color-bg-tertiary)', border: '1px solid var(--color-border)' }}>
              <div style={{ fontSize: '0.7rem', color: 'var(--color-text-muted)', textTransform: 'uppercase', letterSpacing: '0.04em', fontWeight: 600, marginBottom: '0.35rem' }}>
                Ads Manager Account
              </div>
              {!isEditingAdAccount ? (
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
                  <span style={{ fontWeight: 500, color: isLoadingMeta ? 'var(--color-text-muted)' : 'var(--color-text)' }}>
                    {isLoadingMeta
                      ? 'Loading...'
                      : metaInfo.adAccountId
                        ? (() => {
                            const acc = adAccounts.find(a => a.id === metaInfo.adAccountId || a.account_id === metaInfo.adAccountId.replace('act_', ''));
                            return acc ? `${acc.name || 'Ad Account'} (${metaInfo.adAccountId})` : metaInfo.adAccountId;
                          })()
                        : (metaInfo.isConnected ? 'Account linked, no Ad Account selected' : 'Not Connected')}
                  </span>
                  {metaInfo.isConnected && (
                    <button
                      onClick={() => setIsEditingAdAccount(true)}
                      className="btn btn-secondary"
                      style={{ padding: '0.28rem 0.65rem', fontSize: '0.74rem' }}
                    >
                      <Edit3 size={12} /> Change Ad Account
                    </button>
                  )}
                </div>
              ) : (
                <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', marginTop: '0.35rem' }}>
                  <select
                    className="input-field"
                    value={selectedAdAccount}
                    onChange={(e) => setSelectedAdAccount(e.target.value)}
                    style={{ flex: 1, padding: '0.4rem' }}
                  >
                    <option value="">-- Select an Ad Account --</option>
                    {adAccounts.map(a => (
                      <option key={a.id} value={a.id}>{a.name || a.id}</option>
                    ))}
                  </select>
                  <button className="btn btn-primary" onClick={handleSaveAdAccount} style={{ padding: '0.42rem 0.65rem' }}>
                    <Save size={14} />
                  </button>
                  <button className="btn btn-secondary" onClick={() => { setIsEditingAdAccount(false); setSelectedAdAccount(metaInfo.adAccountId || ''); }} style={{ padding: '0.42rem 0.65rem' }}>
                    <X size={14} />
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      ) : (
        <div style={{ padding: '2.5rem', textAlign: 'center', color: 'var(--color-text-muted)', background: 'var(--color-bg-secondary)', border: '1px solid var(--color-border)', borderRadius: '14px' }}>
          Loading profile information...
        </div>
      )}

      <style>{`
        @media (max-width: 860px) {
          .profile-grid {
            grid-template-columns: 1fr !important;
          }
        }
      `}</style>
    </SidebarLayout>
  );
};

export default Profile;
