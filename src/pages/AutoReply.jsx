import React, { useEffect, useState, useMemo } from 'react';
import SidebarLayout from '../components/SidebarLayout';
import { useLoader } from '../context/LoaderContext';
import { useToast } from '../context/ToastContext';
import { parseApiError } from '../utils/apiError';
import Skeleton from '../components/Skeleton';
import { MessageSquareReply, Heart, Send, AlertCircle, CheckCircle2, XCircle, History, Image, AlignLeft } from 'lucide-react';

const ToggleSwitch = ({ checked, onChange }) => (
  <label style={{ display: 'flex', alignItems: 'center', cursor: 'pointer' }}>
    <div style={{
      width: '44px', height: '22px', background: checked ? 'var(--color-primary)' : 'var(--color-border)',
      borderRadius: '22px', position: 'relative', transition: 'all 0.3s'
    }}>
      <div style={{
        width: '18px', height: '18px', background: checked ? 'var(--color-btn-primary-text)' : '#ffffff', borderRadius: '50%',
        position: 'absolute', top: '2px', left: checked ? '24px' : '2px', transition: 'all 0.3s',
        boxShadow: '0 1px 3px rgba(0,0,0,0.3)'
      }} />
    </div>
    <input type="checkbox" hidden checked={checked} onChange={onChange} />
  </label>
);

const TabButton = ({ id, activeTab, setActiveTab, icon, label, count }) => (
  <button
    onClick={() => setActiveTab(id)}
    style={{
      display: 'flex', alignItems: 'center', gap: '0.5rem',
      padding: '0.6rem 1rem',
      background: activeTab === id ? 'rgba(59,130,246,0.15)' : 'transparent',
      color: activeTab === id ? 'var(--color-primary)' : 'var(--color-text-muted)',
      border: activeTab === id ? '1px solid rgba(59,130,246,0.3)' : '1px solid var(--color-border)',
      borderRadius: '8px', cursor: 'pointer',
      letterSpacing: '0.01em', fontWeight: activeTab === id ? 600 : 500, transition: 'all 0.2s'
    }}
  >
    {icon}
    <span>{label}</span>
    {count > 0 && (
      <span style={{
        background: activeTab === id ? 'var(--color-primary)' : 'var(--color-border)',
        color: activeTab === id ? 'var(--color-btn-primary-text)' : 'var(--color-text)', fontSize: '0.7rem', padding: '0.1rem 0.4rem',
        borderRadius: '10px', fontWeight: 600, minWidth: '20px', textAlign: 'center'
      }}>{count}</span>
    )}
  </button>
);

const RenderComment = ({ text }) => {
  if (!text) return <span>No comment text</span>;
  const match = text.match(/\[MEDIA:(.+?)\]/);
  if (match) {
    const textPart = text.replace(match[0], '').trim();
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem', marginTop: '0.2rem' }}>
        {textPart && <span>{textPart}</span>}
        <img src={match[1]} alt="Sticker/GIF" style={{ maxWidth: '100px', borderRadius: '8px' }} />
      </div>
    );
  }
  return <span>{text}</span>;
};

const AutomationCard = ({ icon, iconBg, title, subtitle, heartColor, checked, onToggle, textValue, onTextChange, placeholder, infoText }) => (
  <div className="glass-panel" style={{ padding: '1.5rem' }}>
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '0.75rem' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
        <div style={{
          width: '42px', height: '42px', borderRadius: '12px',
          background: iconBg,
          display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0
        }}>
          {icon}
        </div>
        <div>
          <h3 style={{ margin: 0, fontSize: '1rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
            {title}
            {heartColor && <Heart size={14} color={heartColor} fill={heartColor} />}
          </h3>
          <p style={{ margin: 0, color: 'var(--color-text-muted)', fontSize: '0.8rem' }}>{subtitle}</p>
        </div>
      </div>
      <ToggleSwitch checked={checked} onChange={onToggle} />
    </div>

    <div style={{ opacity: checked ? 1 : 0.4, transition: 'opacity 0.3s', pointerEvents: checked ? 'auto' : 'none' }}>
      <label className="label">Message Template</label>
      <textarea
        className="input-field"
        rows="3"
        placeholder={placeholder}
        value={textValue}
        onChange={onTextChange}
        style={{ width: '100%', resize: 'vertical', fontSize: '0.85rem', padding: '0.75rem' }}
      />
      {infoText && (
        <div style={{
          display: 'flex', alignItems: 'flex-start', gap: '0.5rem', marginTop: '0.75rem',
          padding: '0.65rem 0.85rem', borderRadius: '8px',
          background: 'rgba(251,191,36,0.08)', border: '1px solid rgba(251,191,36,0.2)'
        }}>
          <AlertCircle size={16} color="#fbbf24" style={{ flexShrink: 0, marginTop: '1px' }} />
          <p style={{ margin: 0, fontSize: '0.78rem', color: 'var(--color-text-muted)', lineHeight: 1.5 }}>{infoText}</p>
        </div>
      )}
    </div>
  </div>
);

const fbIcon = <svg width="20" height="20" viewBox="0 0 24 24" fill="none"><path d="M18 2H15C13.6739 2 12.4021 2.52678 11.4645 3.46447C10.5268 4.40215 10 5.67392 10 7V10H7V14H10V22H14V14H17L18 10H14V7C14 6.73478 14.1054 6.48043 14.2929 6.29289C14.4804 6.10536 14.7348 6 15 6H18V2Z" stroke="#1877F2" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>;
const igIcon = <svg width="20" height="20" viewBox="0 0 24 24" fill="none"><rect x="2" y="2" width="20" height="20" rx="5" stroke="#E4405F" strokeWidth="2" /><circle cx="12" cy="12" r="5" stroke="#E4405F" strokeWidth="2" /><circle cx="17.5" cy="6.5" r="1.5" fill="#E4405F" /></svg>;

const PostGroupedHistory = ({ logs, logRenderer, icon, emptyMessage }) => {
  const [activePostId, setActivePostId] = useState(null);
  const [postDetailsCache, setPostDetailsCache] = useState({});

  const logsByPost = useMemo(() => {
    return logs.reduce((acc, log) => {
      const pid = log.post_id || 'Unknown Post';
      if (!acc[pid]) acc[pid] = [];
      acc[pid].push(log);
      return acc;
    }, {});
  }, [logs]);
  const postIds = useMemo(() => Object.keys(logsByPost), [logsByPost]);

  useEffect(() => {
    if (!activePostId && postIds.length > 0) {
      setActivePostId(postIds[0]);
    }
  }, [postIds, activePostId]);

  // Fetch Post Details from new Backend Endpoint
  useEffect(() => {
    postIds.forEach(async (pid) => {
      if (pid === 'Unknown Post' || postDetailsCache[pid]) return;
      try {
        const firstLog = logsByPost[pid][0];
        const platform = firstLog?.platform || 'instagram';
        const res = await fetch(`${import.meta.env.VITE_API_URL}/api/meta/post-details/${pid}/?platform=${platform}`, {
          headers: { 'Authorization': `Bearer ${localStorage.getItem('jwt_token')}` }
        });
        if (res.ok) {
          const data = await res.json();
          // Extract the image and link depending on FB or IG format
          const imageUrl = data.media_url || data.thumbnail_url || data.full_picture || data.picture;
          const linkUrl = data.permalink || data.permalink_url;
          const mediaType = data.media_type || (imageUrl?.match(/\.(mp4|webm|ogg|mov)/i) ? 'VIDEO' : 'IMAGE');
          
          setPostDetailsCache(prev => ({
            ...prev,
            [pid]: { image: imageUrl, link: linkUrl, mediaType }
          }));
        }
      } catch (e) {
        console.error("Failed to fetch post details for", pid);
      }
    });
  }, [postIds]); // Fetch whenever new post IDs appear

  if (logs.length === 0) {
    return (
      <div style={{ textAlign: 'center', padding: '3rem 1rem', background: 'var(--color-bg-tertiary)', borderRadius: '8px', border: '1px dashed var(--color-border)' }}>
        <div style={{ display: 'flex', justifyContent: 'center', opacity: 0.4, marginBottom: '0.75rem' }}>{icon}</div>
        <p style={{ color: 'var(--color-text-muted)', margin: 0, fontSize: '0.9rem' }}>{emptyMessage}</p>
      </div>
    );
  }

  return (
    <div>
      {/* Swipe Swipe UI for Posts */}
      <div style={{ 
        display: 'flex', overflowX: 'auto', paddingBottom: '1rem', marginBottom: '1rem',
        scrollSnapType: 'x mandatory', WebkitOverflowScrolling: 'touch',
        scrollbarWidth: 'none', msOverflowStyle: 'none'
      }}>
        <style>{`.hide-scroll::-webkit-scrollbar { display: none; }`}</style>
        <div className="hide-scroll" style={{ display: 'flex', gap: '1rem', width: 'max-content' }}>
          {postIds.map(pid => {
            const details = postDetailsCache[pid];
            return (
              <div 
                key={pid}
                onClick={() => {
                  if (activePostId === pid && details?.link) {
                    window.open(details.link, '_blank'); // Open post on double-click/tap
                  }
                  setActivePostId(pid);
                }}
                style={{
                  scrollSnapAlign: 'start', flexShrink: 0,
                  width: '140px', height: '150px', borderRadius: '12px',
                  background: activePostId === pid ? 'var(--color-primary)' : 'var(--color-bg-tertiary)',
                  border: `1px solid ${activePostId === pid ? 'var(--color-primary)' : 'var(--color-border)'}`,
                  display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'flex-start',
                  cursor: 'pointer', transition: 'all 0.2s', overflow: 'hidden',
                  boxShadow: activePostId === pid ? '0 4px 12px rgba(59,130,246,0.3)' : 'none',
                  position: 'relative'
                }}
              >
                {/* Thumbnail Image */}
                <div style={{ 
                  width: '100%', height: '80px', background: 'var(--color-bg-tertiary)', 
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  borderBottom: `1px solid ${activePostId === pid ? 'var(--color-border)' : 'var(--color-bg-tertiary)'}`
                }}>
                  {details?.image ? (
                    details.mediaType === 'VIDEO' || details.image.match(/\.(mp4|webm|ogg|mov)/i) ? (
                      <video src={details.image} style={{ width: '100%', height: '100%', objectFit: 'cover' }} muted loop autoPlay playsInline />
                    ) : (
                      <img src={details.image} alt="Post thumbnail" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                    )
                  ) : (
                    pid === 'Unknown Post' || !details ? (
                      <Image size={24} color={activePostId === pid ? '#fff' : 'var(--color-text-muted)'} />
                    ) : (
                      <AlignLeft size={24} color={activePostId === pid ? '#fff' : 'var(--color-text-muted)'} />
                    )
                  )}
                </div>

                <div style={{ padding: '0.5rem', textAlign: 'center', width: '100%' }}>
                  <p style={{ margin: 0, fontSize: '0.65rem', color: activePostId === pid ? 'var(--color-btn-primary-text)' : 'var(--color-text)', fontWeight: 600, wordBreak: 'break-all', display: '-webkit-box', WebkitLineClamp: 1, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                    {pid === 'Unknown Post' ? 'Unknown Post' : pid}
                  </p>
                  <span style={{ fontSize: '0.65rem', color: activePostId === pid ? 'var(--color-btn-primary-text)' : 'var(--color-text-muted)', opacity: activePostId === pid ? 0.85 : 1, marginTop: '0.2rem', display: 'block' }}>
                    {logsByPost[pid].length} Logs
                  </span>
                  {details?.link && (
                    <span style={{ fontSize: '0.55rem', color: activePostId === pid ? 'var(--color-btn-primary-text)' : 'var(--color-primary)', marginTop: '0.2rem', display: 'block', textDecoration: 'underline' }}>
                      Click again to view
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
      
      {/* Logs List */}
      <h4 style={{ margin: '0 0 1rem 0', fontSize: '0.9rem', color: 'var(--color-text)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
        <History size={16} color="var(--color-primary)" />
        History for {activePostId === 'Unknown Post' ? 'Unknown Post' : 'Selected Post'}
      </h4>
      
      {activePostId && logsByPost[activePostId] && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
           {logsByPost[activePostId].map(log => logRenderer(log))}
        </div>
      )}
    </div>
  );
};

const AUTOREPLY_CACHE_KEY = 'jms_autoreply_settings';
const AUTOREPLY_LOGS_KEY = 'jms_autoreply_logs';
const AUTODM_LOGS_KEY = 'jms_autodm_logs';

const readCache = (key) => {
  try {
    const raw = sessionStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

const AutoReply = ({ section = 'settings' }) => {
  const { showLoader, hideLoader } = useLoader();
  const { showToast } = useToast();
  const cached = useMemo(() => readCache(AUTOREPLY_CACHE_KEY), []);
  const cachedReplyLogs = useMemo(() => readCache(AUTOREPLY_LOGS_KEY), []);
  const cachedDmLogs = useMemo(() => readCache(AUTODM_LOGS_KEY), []);

  // Facebook: Auto-reply to comments
  const [fbReplyText, setFbReplyText] = useState(() => cached?.fb_reply_text || '');
  const [fbAutoReplyActive, setFbAutoReplyActive] = useState(() => cached?.fb_auto_reply_active || false);

  // Instagram: Auto-reply to comments
  const [igReplyText, setIgReplyText] = useState(() => cached?.ig_reply_text || '');
  const [igAutoReplyActive, setIgAutoReplyActive] = useState(() => cached?.ig_auto_reply_active || false);

  // Facebook DM on Like
  const [fbDmText, setFbDmText] = useState(() => cached?.fb_dm_text || '');
  const [fbDmOnLikeActive, setFbDmOnLikeActive] = useState(() => cached?.fb_dm_on_like_active || false);

  // Instagram DM on Like
  const [igDmText, setIgDmText] = useState(() => cached?.ig_dm_text || '');
  const [igDmOnLikeActive, setIgDmOnLikeActive] = useState(() => cached?.ig_dm_on_like_active || false);

  const [isSaving, setIsSaving] = useState(false);
  const [isLoadingSettings, setIsLoadingSettings] = useState(() => !cached);

  // Logs (hydrated from sessionStorage for instant switch)
  const [autoReplyLogs, setAutoReplyLogs] = useState(() => cachedReplyLogs || []);
  const [autoDmLogs, setAutoDmLogs] = useState(() => cachedDmLogs || []);
  const [isLoadingLogs, setIsLoadingLogs] = useState(() => !cachedReplyLogs);
  const [isLoadingDmLogs, setIsLoadingDmLogs] = useState(() => !cachedDmLogs);

  // Active section from route
  const activeTab = ['settings', 'comment-history', 'dm-history'].includes(section) ? section : 'settings';

  useEffect(() => {
    return () => {
      hideLoader();
    };
  }, []);

  useEffect(() => {
    const fetchSettings = async () => {
      if (!readCache(AUTOREPLY_CACHE_KEY)) {
        setIsLoadingSettings(true);
      }
      try {
        const res = await fetch(`${import.meta.env.VITE_API_URL}/api/meta/auto-reply-settings/`, {
          headers: { 'Authorization': `Bearer ${localStorage.getItem('jwt_token')}` }
        });
        if (res.ok) {
          const data = await res.json();
          const normalized = {
            fb_reply_text: data.fb_reply_text || data.reply_text || '',
            fb_auto_reply_active: data.fb_auto_reply_active || false,
            ig_reply_text: data.ig_reply_text || data.reply_text || '',
            ig_auto_reply_active: data.ig_auto_reply_active || false,
            fb_dm_text: data.fb_dm_text || '',
            fb_dm_on_like_active: data.fb_dm_on_like_active || false,
            ig_dm_text: data.ig_dm_text || '',
            ig_dm_on_like_active: data.ig_dm_on_like_active || false,
          };
          setFbReplyText(normalized.fb_reply_text);
          setFbAutoReplyActive(normalized.fb_auto_reply_active);
          setIgReplyText(normalized.ig_reply_text);
          setIgAutoReplyActive(normalized.ig_auto_reply_active);
          setFbDmText(normalized.fb_dm_text);
          setFbDmOnLikeActive(normalized.fb_dm_on_like_active);
          setIgDmText(normalized.ig_dm_text);
          setIgDmOnLikeActive(normalized.ig_dm_on_like_active);
          try {
            sessionStorage.setItem(AUTOREPLY_CACHE_KEY, JSON.stringify(normalized));
          } catch {
            // ignore storage errors
          }
        }
      } catch (error) { console.error(error); }
      finally {
        setIsLoadingSettings(false);
      }
    };

    const fetchAutoReplyLogs = async () => {
      if (!readCache(AUTOREPLY_LOGS_KEY)) {
        setIsLoadingLogs(true);
      }
      try {
        const res = await fetch(`${import.meta.env.VITE_API_URL}/api/auto-reply-logs/`, {
          headers: { 'Authorization': `Bearer ${localStorage.getItem('jwt_token')}` }
        });
        if (res.ok) {
          const data = await res.json();
          const list = Array.isArray(data) ? data : (data?.results || []);
          setAutoReplyLogs(list);
          try { sessionStorage.setItem(AUTOREPLY_LOGS_KEY, JSON.stringify(list)); } catch {}
        }
      } catch (error) { console.error("Error fetching logs:", error); }
      finally {
        setIsLoadingLogs(false);
      }
    };

    const fetchDmLogs = async () => {
      if (!readCache(AUTODM_LOGS_KEY)) {
        setIsLoadingDmLogs(true);
      }
      try {
        const res = await fetch(`${import.meta.env.VITE_API_URL}/api/auto-dm-logs/`, {
          headers: { 'Authorization': `Bearer ${localStorage.getItem('jwt_token')}` }
        });
        if (res.ok) {
          const data = await res.json();
          const list = Array.isArray(data) ? data : (data?.results || []);
          setAutoDmLogs(list);
          try { sessionStorage.setItem(AUTODM_LOGS_KEY, JSON.stringify(list)); } catch {}
        }
      } catch (error) { console.error("Error fetching DM logs:", error); }
      finally {
        setIsLoadingDmLogs(false);
      }
    };

    if (activeTab === 'settings') fetchSettings();
    else if (activeTab === 'comment-history') fetchAutoReplyLogs();
    else if (activeTab === 'dm-history') fetchDmLogs();
  }, [activeTab]);

  const saveSettings = async (overrides = {}) => {
    setIsSaving(true);
    try {
      const payload = {
        fb_reply_text: fbReplyText,
        fb_auto_reply_active: fbAutoReplyActive,
        ig_reply_text: igReplyText,
        ig_auto_reply_active: igAutoReplyActive,
        fb_dm_text: fbDmText,
        fb_dm_on_like_active: fbDmOnLikeActive,
        ig_dm_text: igDmText,
        ig_dm_on_like_active: igDmOnLikeActive,
        ...overrides
      };

      const res = await fetch(`${import.meta.env.VITE_API_URL}/api/meta/auto-reply-settings/`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('jwt_token')}`
        },
        body: JSON.stringify(payload)
      });
      if (res.ok) {
        try {
          sessionStorage.setItem(AUTOREPLY_CACHE_KEY, JSON.stringify(payload));
        } catch {
          // ignore storage errors
        }
        showToast('Settings saved!', 'success');
      }
      else {
        const errMsg = await parseApiError(res, 'Failed to save settings');
        showToast(errMsg, 'error');
      }
    } catch (error) {
      showToast('Network error', 'error');
    } finally {
      setIsSaving(false);
    }
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-IN', {
      day: '2-digit', month: 'short', year: 'numeric',
      hour: '2-digit', minute: '2-digit'
    });
  };

  const pageMeta = {
    settings: {
      title: 'Auto-Reply Rules',
      subtitle: 'Configure automated comment replies and DM triggers for Facebook and Instagram.',
    },
    'comment-history': {
      title: 'Reply History',
      subtitle: 'Review all automated comment replies sent on your Facebook and Instagram posts.',
    },
    'dm-history': {
      title: 'DM History',
      subtitle: 'Track all automated direct messages sent to users who engaged with your posts.',
    },
  }[activeTab] || {
    title: 'Automation Settings',
    subtitle: 'Configure automated comment replies, DM triggers, and review engagement logs.',
  };

  return (
    <SidebarLayout
      title={pageMeta.title}
      subtitle={pageMeta.subtitle}
      headerActions={
        activeTab === 'settings' ? (
          <button
            className="btn btn-primary"
            onClick={() => saveSettings()}
            disabled={isSaving || isLoadingSettings}
            style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', padding: '0.48rem 1.05rem', borderRadius: '9px' }}
          >
            {isSaving ? 'Saving...' : 'Save Rules'}
          </button>
        ) : null
      }
    >
      <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: '1.35rem' }}>

        {/* ==================== SETTINGS TAB ==================== */}
        {activeTab === 'settings' && (
          isLoadingSettings ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.35rem' }}>
              {[0, 1].map((sectionIdx) => (
                <div key={sectionIdx} style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
                  <Skeleton type="text" width="180px" height="22px" />
                  <div className="ar-two-col" style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: '1rem' }}>
                    {[0, 1].map((cardIdx) => (
                      <div key={cardIdx} className="glass-panel" style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center', flex: 1 }}>
                            <Skeleton type="rect" width="42px" height="42px" style={{ borderRadius: '12px' }} />
                            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                              <Skeleton type="text" width="45%" height="16px" />
                              <Skeleton type="text" width="70%" height="12px" />
                            </div>
                          </div>
                          <Skeleton type="rect" width="44px" height="22px" style={{ borderRadius: '22px' }} />
                        </div>
                        <Skeleton type="rect" width="100%" height="84px" style={{ borderRadius: '8px' }} />
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          ) : (
          <>
            {/* Section 1: Auto-Reply to Comments (2-column) */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem' }}>
                <div style={{ width: '28px', height: '28px', borderRadius: '8px', background: 'var(--color-bg-tertiary)', border: '1px solid var(--color-border)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--color-primary)' }}>
                  <MessageSquareReply size={15} />
                </div>
                <h2 style={{ margin: 0, fontSize: '0.96rem', fontWeight: 600, color: 'var(--color-text)' }}>Auto-Reply to Comments</h2>
              </div>

              <div className="ar-two-col" style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: '1rem' }}>
                <AutomationCard
                  icon={fbIcon}
                  iconBg="linear-gradient(135deg, rgba(24,119,242,0.15), rgba(59,130,246,0.1))"
                  title="Facebook Auto-Reply"
                  subtitle="Reply to comments on your Facebook Page posts"
                  checked={fbAutoReplyActive}
                  onToggle={(e) => {
                    const checked = e.target.checked;
                    setFbAutoReplyActive(checked);
                    saveSettings({ fb_auto_reply_active: checked });
                  }}
                  textValue={fbReplyText}
                  onTextChange={(e) => setFbReplyText(e.target.value)}
                  placeholder="e.g. Thanks for your comment! We appreciate your feedback"
                />

                <AutomationCard
                  icon={igIcon}
                  iconBg="linear-gradient(135deg, rgba(228,64,95,0.15), rgba(252,175,69,0.1))"
                  title="Instagram Auto-Reply"
                  subtitle="Reply to comments on your Instagram posts"
                  checked={igAutoReplyActive}
                  onToggle={(e) => {
                    const checked = e.target.checked;
                    setIgAutoReplyActive(checked);
                    saveSettings({ ig_auto_reply_active: checked });
                  }}
                  textValue={igReplyText}
                  onTextChange={(e) => setIgReplyText(e.target.value)}
                  placeholder="e.g. Hey! Thanks for commenting. We'll get back to you soon!"
                />
              </div>
            </div>

            {/* Section 2: Auto DM on Comment (2-column) */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem' }}>
                <div style={{ width: '28px', height: '28px', borderRadius: '8px', background: 'var(--color-bg-tertiary)', border: '1px solid var(--color-border)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--color-primary)' }}>
                  <Send size={14} />
                </div>
                <h2 style={{ margin: 0, fontSize: '0.96rem', fontWeight: 600, color: 'var(--color-text)' }}>Auto DM on Comment</h2>
              </div>

              <div className="ar-two-col" style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: '1rem' }}>
                <AutomationCard
                  icon={fbIcon}
                  iconBg="linear-gradient(135deg, rgba(24,119,242,0.15), rgba(59,130,246,0.1))"
                  title="Facebook Auto-DM"
                  subtitle="Send a private DM to users who comment on your Facebook posts"
                  checked={fbDmOnLikeActive}
                  onToggle={(e) => {
                    const checked = e.target.checked;
                    setFbDmOnLikeActive(checked);
                    saveSettings({ fb_dm_on_like_active: checked });
                  }}
                  textValue={fbDmText}
                  onTextChange={(e) => setFbDmText(e.target.value)}
                  placeholder="e.g. Hey! Thanks for your comment! Here is the link..."
                />

                <AutomationCard
                  icon={igIcon}
                  iconBg="linear-gradient(135deg, rgba(228,64,95,0.15), rgba(252,175,69,0.1))"
                  title="Instagram Auto-DM"
                  subtitle="Send a private DM to users who comment on your Instagram posts"
                  checked={igDmOnLikeActive}
                  onToggle={(e) => {
                    const checked = e.target.checked;
                    setIgDmOnLikeActive(checked);
                    saveSettings({ ig_dm_on_like_active: checked });
                  }}
                  textValue={igDmText}
                  onTextChange={(e) => setIgDmText(e.target.value)}
                  placeholder="e.g. Thanks for your comment! Here is the link you requested..."
                />
              </div>
            </div>

            <style>{`
              @media (max-width: 860px) {
                .ar-two-col {
                  grid-template-columns: 1fr !important;
                }
              }
            `}</style>
          </>
          )
        )}

        {/* ==================== COMMENT REPLY HISTORY TAB ==================== */}
        {activeTab === 'comment-history' && (
          <div className="glass-panel" style={{ padding: '1.5rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1.25rem' }}>
              <div style={{ width: '40px', height: '40px', borderRadius: '10px', background: 'rgba(59,130,246,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <MessageSquareReply size={20} color="var(--color-primary)" />
              </div>
              <div>
                <h3 style={{ margin: 0, fontSize: '1rem' }}>Comment Auto-Reply History</h3>
                <p style={{ margin: 0, color: 'var(--color-text-muted)', fontSize: '0.8rem' }}>{autoReplyLogs.length} replies sent</p>
              </div>
            </div>

            {isLoadingLogs ? (
              <div style={{ textAlign: 'center', padding: '2rem', color: 'var(--color-text-muted)' }}>Loading...</div>
            ) : autoReplyLogs.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '3rem 1rem', background: 'var(--color-bg-tertiary)', borderRadius: '8px', border: '1px dashed var(--color-border)' }}>
                <MessageSquareReply size={32} color="var(--color-text-muted)" style={{ opacity: 0.4, marginBottom: '0.75rem' }} />
                <p style={{ color: 'var(--color-text-muted)', margin: 0, fontSize: '0.9rem' }}>No auto-replies sent yet.</p>
              </div>
            ) : (
              <PostGroupedHistory 
                logs={autoReplyLogs}
                icon={<MessageSquareReply size={32} />}
                emptyMessage="No auto-replies sent yet."
                logRenderer={(log) => (
                  <div key={log.id || Math.random()} style={{
                    padding: '0.85rem 1rem', borderRadius: '8px',
                    background: 'var(--color-bg-tertiary)', border: '1px solid var(--color-bg-tertiary)'
                  }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.4rem', flexWrap: 'wrap', gap: '0.4rem' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <span style={{
                          padding: '0.15rem 0.5rem', borderRadius: '4px', fontSize: '0.7rem', fontWeight: 600,
                          background: log.platform?.toLowerCase() === 'facebook' ? 'rgba(24,119,242,0.15)' : 'rgba(228,64,95,0.15)',
                          color: log.platform?.toLowerCase() === 'facebook' ? '#1877F2' : '#E4405F'
                        }}>
                          {log.platform?.toUpperCase()}
                        </span>
                        <span style={{ fontWeight: 500, fontSize: '0.9rem' }}>{log.commenter_name}</span>
                      </div>
                      <span style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>{formatDate(log.created_at)}</span>
                    </div>
                    <div style={{ margin: '0.3rem 0', fontSize: '0.85rem', color: 'var(--color-text-muted)' }}>
                      <RenderComment text={log.comment_text} />
                    </div>
                    <p style={{ margin: 0, fontSize: '0.8rem', color: 'var(--color-primary)', display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                      <MessageSquareReply size={12} /> {log.reply_text}
                    </p>
                  </div>
                )}
              />
            )}
          </div>
        )}

        {/* ==================== DM HISTORY TAB ==================== */}
        {activeTab === 'dm-history' && (
          <div className="glass-panel" style={{ padding: '1.5rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1.25rem' }}>
              <div style={{ width: '40px', height: '40px', borderRadius: '10px', background: 'linear-gradient(135deg, rgba(239,68,68,0.1), rgba(252,175,69,0.1))', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Send size={20} color="#ef4444" />
              </div>
              <div>
                <h3 style={{ margin: 0, fontSize: '1rem' }}>Auto DM History</h3>
                <p style={{ margin: 0, color: 'var(--color-text-muted)', fontSize: '0.8rem' }}>{autoDmLogs.length} DMs sent on likes</p>
              </div>
            </div>

            {isLoadingDmLogs ? (
              <div style={{ textAlign: 'center', padding: '2rem', color: 'var(--color-text-muted)' }}>Loading...</div>
            ) : autoDmLogs.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '3rem 1rem', background: 'var(--color-bg-tertiary)', borderRadius: '8px', border: '1px dashed var(--color-border)' }}>
                <Heart size={32} color="var(--color-text-muted)" style={{ opacity: 0.4, marginBottom: '0.75rem' }} />
                <p style={{ color: 'var(--color-text-muted)', margin: 0, fontSize: '0.9rem' }}>No auto DMs sent yet.</p>
                <p style={{ color: 'var(--color-text-muted)', margin: '0.5rem 0 0', fontSize: '0.8rem' }}>Enable "DM on Like" in Settings and wait for likes!</p>
              </div>
            ) : (
              <PostGroupedHistory 
                logs={autoDmLogs}
                icon={<Heart size={32} />}
                emptyMessage="No auto DMs sent yet."
                logRenderer={(log) => (
                  <div key={log.id || Math.random()} style={{
                    padding: '0.85rem 1rem', borderRadius: '8px',
                    background: 'var(--color-bg-tertiary)', border: '1px solid var(--color-bg-tertiary)'
                  }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.4rem', flexWrap: 'wrap', gap: '0.4rem' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <span style={{
                          padding: '0.15rem 0.5rem', borderRadius: '4px', fontSize: '0.7rem', fontWeight: 600,
                          background: log.platform?.toLowerCase() === 'facebook' ? 'rgba(24,119,242,0.15)' : 'rgba(228,64,95,0.15)',
                          color: log.platform?.toLowerCase() === 'facebook' ? '#1877F2' : '#E4405F'
                        }}>
                          {log.platform?.toUpperCase()}
                        </span>
                        <span style={{ fontWeight: 500, fontSize: '0.9rem' }}>{log.recipient_name || 'Unknown'}</span>
                        {log.status === 'sent' ? (
                          <CheckCircle2 size={14} color="#10b981" />
                        ) : (
                          <XCircle size={14} color="#ef4444" />
                        )}
                      </div>
                      <span style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>{formatDate(log.created_at)}</span>
                    </div>
                    
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', marginBottom: '0.3rem', flexWrap: 'wrap' }}>
                      {log.trigger_type === 'comment' ? (
                        <MessageSquareReply size={12} color="#3b82f6" />
                      ) : (
                        <Heart size={12} color="#ef4444" fill="#ef4444" />
                      )}
                      
                      <div style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)' }}>
                        {log.trigger_type === 'comment' ? (log.comment_text ? <RenderComment text={log.comment_text} /> : 'Commented on your post') : 'Liked your post'}
                      </div>
                      
                      {log.trigger_type && (
                        <span style={{ 
                          padding: '0.1rem 0.4rem', borderRadius: '4px', fontSize: '0.65rem',
                          background: log.trigger_type === 'comment' ? 'rgba(59,130,246,0.1)' : 'rgba(239,68,68,0.1)', 
                          color: log.trigger_type === 'comment' ? '#3b82f6' : '#ef4444', 
                          fontWeight: 500
                        }}>
                          {log.trigger_type}
                        </span>
                      )}
                      
                      {log.post_id && (
                        <span style={{ 
                          fontSize: '0.7rem', color: 'var(--color-text-muted)', opacity: 0.7, 
                          marginLeft: 'auto', background: 'var(--color-bg-tertiary)', 
                          padding: '0.1rem 0.4rem', borderRadius: '4px', fontFamily: 'monospace' 
                        }}>
                          Post ID: {log.post_id}
                        </span>
                      )}
                    </div>
                    
                    <p style={{ margin: 0, fontSize: '0.8rem', color: 'var(--color-primary)', display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                      <Send size={12} /> {log.dm_text}
                    </p>
                    {log.status === 'failed' && log.error_message && (
                      <div style={{
                        marginTop: '0.5rem', padding: '0.4rem 0.6rem', borderRadius: '6px',
                        background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.15)',
                        fontSize: '0.75rem', color: '#ef4444', display: 'flex', alignItems: 'center', gap: '0.3rem'
                      }}>
                        <AlertCircle size={12} />
                        {log.error_message}
                      </div>
                    )}
                  </div>
                )}
              />
            )}
          </div>
        )}

      </div>
    </SidebarLayout>
  );
};

export default AutoReply;

