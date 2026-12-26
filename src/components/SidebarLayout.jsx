import React, { useState } from 'react';
import { NavLink, useNavigate, useLocation } from 'react-router-dom';
import { LayoutDashboard, BookOpen, PenTool, LogOut, Sun, Moon, Menu, X, User, PanelLeftClose, PanelLeftOpen, Megaphone, MessageSquareReply, Clock, ChevronDown, ChevronRight, Rocket, List, BarChart3, Settings, History, Send } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import { useToast } from '../context/ToastContext';

const SidebarLayout = ({ children, title, subtitle, headerActions }) => {
  const { isDark, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const location = useLocation();
  const { showToast } = useToast();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [isCollapsed, setIsCollapsed] = useState(() => localStorage.getItem('sidebar_collapsed') === 'true');
  const [expandedMenus, setExpandedMenus] = useState(() => {
    try {
      const saved = localStorage.getItem('sidebar_expanded_menus');
      const parsed = saved ? JSON.parse(saved) : {};
      return {
        ...parsed,
        ...(location.pathname.startsWith('/ad-campaigns') ? { '/ad-campaigns': true } : {}),
        ...(location.pathname.startsWith('/auto-reply') ? { '/auto-reply': true } : {}),
      };
    } catch {
      return {
        '/ad-campaigns': location.pathname.startsWith('/ad-campaigns'),
        '/auto-reply': location.pathname.startsWith('/auto-reply'),
      };
    }
  });

  const updateExpandedMenus = (updater) => {
    setExpandedMenus(prev => {
      const next = typeof updater === 'function' ? updater(prev) : updater;
      try {
        localStorage.setItem('sidebar_expanded_menus', JSON.stringify(next));
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  };
  const [hoveredItem, setHoveredItem] = useState(null);
  const hoverCloseTimer = React.useRef(null);

  const openHoverMenu = (item, el) => {
    if (!isCollapsed) return;
    if (hoverCloseTimer.current) clearTimeout(hoverCloseTimer.current);
    const rect = el.getBoundingClientRect();
    setHoveredItem({ item, top: rect.top });
  };

  const scheduleCloseHoverMenu = () => {
    if (hoverCloseTimer.current) clearTimeout(hoverCloseTimer.current);
    hoverCloseTimer.current = setTimeout(() => {
      setHoveredItem(null);
    }, 120);
  };

  const cancelCloseHoverMenu = () => {
    if (hoverCloseTimer.current) clearTimeout(hoverCloseTimer.current);
  };

  const toggleCollapse = () => {
    setHoveredItem(null);
    setIsCollapsed(prev => {
      const next = !prev;
      localStorage.setItem('sidebar_collapsed', String(next));
      return next;
    });
  };
  const [businessName, setBusinessName] = useState(() => localStorage.getItem('business_name') || 'JMS Automation');
  const [userEmail, setUserEmail] = useState(() => localStorage.getItem('user_email') || '');

  const sidebarWidth = isCollapsed ? '72px' : '245px';

  React.useEffect(() => {
    document.documentElement.style.setProperty('--sidebar-current-width', sidebarWidth);
    return () => {
      document.documentElement.style.setProperty('--sidebar-current-width', '0px');
    };
  }, [sidebarWidth]);

  React.useEffect(() => {
    // Only verify auth/me and meta/status once per session so page switches don't fire 2 extra API calls every time
    if (sessionStorage.getItem('jms_sidebar_verified') === 'true') {
      return;
    }

    const fetchMe = async () => {
      try {
        const response = await fetch(`${import.meta.env.VITE_API_URL}/api/auth/me/`, {
          headers: { 'Authorization': `Bearer ${localStorage.getItem('jwt_token')}` }
        });
        if (response.ok) {
          const data = await response.json();
          setBusinessName(data.business_name || 'JMS Automation');
          setUserEmail(data.email || '');
          localStorage.setItem('business_name', data.business_name || 'JMS Automation');
          localStorage.setItem('user_email', data.email || '');
        }
      } catch (err) {
        console.error('Failed to fetch user info', err);
      }
    };

    const fetchMetaStatus = async () => {
      try {
        const res = await fetch(`${import.meta.env.VITE_API_URL}/api/meta/status/`, {
          headers: { 'Authorization': `Bearer ${localStorage.getItem('jwt_token')}` }
        });
        if (res.ok) {
          const data = await res.json();
          if (!data.is_connected) {
            showToast('No meta account added, please add one first.', 'info');
            navigate('/meta-connect');
          } else {
            sessionStorage.setItem('jms_sidebar_verified', 'true');
          }
        }
      } catch (err) {
        console.error('Failed to fetch Meta status', err);
      }
    };

    fetchMe();
    fetchMetaStatus();
  }, [navigate, showToast]);

  React.useEffect(() => {
    if (location.pathname.startsWith('/ad-campaigns')) {
      updateExpandedMenus(prev => (prev['/ad-campaigns'] ? prev : { ...prev, '/ad-campaigns': true }));
    } else if (location.pathname.startsWith('/auto-reply')) {
      updateExpandedMenus(prev => (prev['/auto-reply'] ? prev : { ...prev, '/auto-reply': true }));
    }
  }, [location.pathname]);

  const navGroups = [
    {
      label: 'Overview',
      items: [
        { name: 'Dashboard', path: '/dashboard', icon: <LayoutDashboard size={19} /> },
      ],
    },
    {
      label: 'Setup & Content',
      items: [
        { name: 'Brand Setup', path: '/brand-setup', icon: <BookOpen size={19} /> },
        { name: 'Content Studio', path: '/studio', icon: <PenTool size={19} /> },
        { name: 'History', path: '/history', icon: <Clock size={19} /> },
      ],
    },
    {
      label: 'Automation & Ads',
      items: [
        {
          name: 'Ad Campaigns',
          path: '/ad-campaigns',
          defaultPath: '/ad-campaigns/create',
          icon: <Megaphone size={19} />,
          subItems: [
            { name: 'Create Campaign', path: '/ad-campaigns/create', icon: <Rocket size={15} /> },
            { name: 'Campaign History', path: '/ad-campaigns/history', icon: <List size={15} /> },
            { name: 'Performance', path: '/ad-campaigns/performance', icon: <BarChart3 size={15} /> },
          ],
        },
        {
          name: 'Auto-Reply',
          path: '/auto-reply',
          defaultPath: '/auto-reply/settings',
          icon: <MessageSquareReply size={19} />,
          subItems: [
            { name: 'Reply Rules', path: '/auto-reply/settings', icon: <Settings size={15} /> },
            { name: 'Reply History', path: '/auto-reply/reply-history', icon: <History size={15} /> },
            { name: 'DM History', path: '/auto-reply/dm-history', icon: <Send size={15} /> },
          ],
        },
      ],
    },
    {
      label: 'Account',
      items: [
        { name: 'Profile', path: '/profile', icon: <User size={19} /> },
      ],
    },
  ];

  const handleParentClick = (item) => {
    if (isCollapsed) {
      navigate(item.defaultPath || item.path);
      setSidebarOpen(false);
      return;
    }
    updateExpandedMenus(prev => ({ ...prev, [item.path]: !prev[item.path] }));
  };

  const handleLogout = async () => {
    try {
      const refresh = localStorage.getItem('jwt_refresh');
      if (refresh) {
        await fetch(`${import.meta.env.VITE_API_URL}/api/auth/logout/`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ refresh })
        });
      }
    } catch (err) {
      console.error('Logout error', err);
    }
    localStorage.removeItem('jwt_token');
    localStorage.removeItem('jwt_refresh');
    localStorage.removeItem('user_id');
    localStorage.removeItem('business_name');
    localStorage.removeItem('user_email');
    localStorage.removeItem('meta_is_connected');
    localStorage.removeItem('meta_page_id');
    localStorage.removeItem('meta_page_name');
    localStorage.removeItem('meta_ad_account_id');
    sessionStorage.clear();
    showToast('Logged out successfully', 'success');
    navigate('/auth');
  };

  const handleNavClick = () => {
    setSidebarOpen(false); // Close sidebar on mobile after nav click
  };

  return (
    <div style={{ display: 'flex', minHeight: '100vh' }}>

      {/* Mobile overlay */}
      {sidebarOpen && (
        <div
          onClick={() => setSidebarOpen(false)}
          style={{
            position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)',
            zIndex: 19, display: 'none'
          }}
          className="sidebar-overlay"
        />
      )}

      {/* Sidebar */}
      <div
        className={`sidebar ${sidebarOpen ? 'sidebar-open' : ''}`}
        style={{
          width: sidebarWidth,
          background: 'var(--color-bg-secondary)',
          borderRight: '1px solid var(--color-border)',
          display: 'flex',
          flexDirection: 'column',
          padding: isCollapsed ? '1rem 0.5rem' : '1rem 0.85rem',
          position: 'fixed',
          height: '100vh',
          zIndex: 20,
          boxShadow: '2px 0 12px rgba(0, 0, 0, 0.05)',
          transition: 'width 0.25s cubic-bezier(0.4, 0, 0.2, 1), transform 0.25s cubic-bezier(0.4, 0, 0.2, 1)'
        }}
      >
        {/* Header: Centered Logo */}
        <div
          style={{
            position: 'relative',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '0.35rem 0 0.9rem',
            marginBottom: '0.75rem',
            borderBottom: '1px solid var(--color-border)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '40px', width: '100%' }}>
            <img
              src="https://hrmsknowcraftstorage.blob.core.windows.net/media/JMS.png"
              alt="JMS Logo"
              style={{ height: isCollapsed ? '26px' : '38px', maxWidth: '100%', objectFit: 'contain', transition: 'all 0.25s' }}
            />
          </div>

          {/* Close button for mobile */}
          <button
            className="sidebar-close-btn"
            onClick={() => setSidebarOpen(false)}
            style={{
              background: 'none', border: 'none', color: 'var(--color-text-muted)',
              cursor: 'pointer', padding: '6px', display: 'none', position: 'absolute', right: '4px', top: '6px'
            }}
          >
            <X size={20} />
          </button>
        </div>

        <nav className="sidebar-nav" style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '0.75rem', overflowY: 'auto', paddingRight: '2px' }}>
          {navGroups.map((group, groupIndex) => (
            <div key={group.label} style={{ display: 'flex', flexDirection: 'column', gap: '3px' }}>
              {!isCollapsed ? (
                <div
                  style={{
                    fontSize: '0.7rem',
                    fontWeight: 600,
                    textTransform: 'uppercase',
                    letterSpacing: '0.06em',
                    color: 'var(--color-text-muted)',
                    opacity: 0.75,
                    padding: '0 0.75rem 0.2rem',
                  }}
                >
                  {group.label}
                </div>
              ) : (
                groupIndex > 0 && (
                  <div style={{ height: '1px', background: 'var(--color-border)', margin: '0.15rem 0.5rem 0.35rem' }} />
                )
              )}

              {group.items.map(item => {
                if (item.subItems) {
                  const isParentActive = location.pathname.startsWith(item.path);
                  const isExpanded = !!expandedMenus[item.path];

                  return (
                    <div key={item.path} style={{ display: 'flex', flexDirection: 'column', gap: '3px' }}>
                      <button
                        type="button"
                        onClick={() => handleParentClick(item)}
                        onMouseEnter={(e) => openHoverMenu(item, e.currentTarget)}
                        onMouseLeave={scheduleCloseHoverMenu}
                        className={`sidebar-nav-item ${isParentActive ? 'active' : ''}`}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: isCollapsed ? 'center' : 'space-between',
                          gap: '0.75rem',
                          padding: isCollapsed ? '0.65rem 0' : '0.58rem 0.8rem',
                          borderRadius: 'var(--radius-md)',
                          letterSpacing: '0.01em',
                          color: isParentActive ? 'var(--color-nav-active-text)' : 'var(--color-text-muted)',
                          background: isParentActive ? 'var(--color-nav-active-bg)' : 'transparent',
                          border: isParentActive ? '1px solid var(--color-nav-active-border)' : '1px solid transparent',
                          fontWeight: isParentActive ? '600' : '500',
                          transition: 'all var(--transition-fast)',
                          cursor: 'pointer',
                          width: '100%',
                          textAlign: 'left',
                        }}
                      >
                        <span style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', minWidth: 0 }}>
                          <span style={{ display: 'flex', flexShrink: 0 }}>{item.icon}</span>
                          {!isCollapsed && <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{item.name}</span>}
                        </span>
                        {!isCollapsed && (
                          <span style={{ display: 'flex', flexShrink: 0, opacity: 0.7 }}>
                            {isExpanded ? <ChevronDown size={15} /> : <ChevronRight size={15} />}
                          </span>
                        )}
                      </button>

                      {!isCollapsed && isExpanded && (
                        <div
                          style={{
                            display: 'flex',
                            flexDirection: 'column',
                            gap: '2px',
                            marginLeft: '1.3rem',
                            paddingLeft: '0.65rem',
                            marginTop: '2px',
                            marginBottom: '4px',
                            borderLeft: '1.5px solid var(--color-border)',
                          }}
                        >
                          {item.subItems.map(sub => {
                            const isSubActive = location.pathname === sub.path;

                            return (
                              <NavLink
                                key={sub.path}
                                to={sub.path}
                                onClick={handleNavClick}
                                className={`sidebar-sub-item ${isSubActive ? 'active' : ''}`}
                                style={{
                                  display: 'flex',
                                  alignItems: 'center',
                                  gap: '0.6rem',
                                  padding: '0.45rem 0.7rem',
                                  borderRadius: 'var(--radius-sm)',
                                  letterSpacing: '0.01em',
                                  color: isSubActive ? 'var(--color-nav-active-text)' : 'var(--color-text-muted)',
                                  background: isSubActive ? 'var(--color-subnav-active-bg)' : 'transparent',
                                  fontWeight: isSubActive ? '600' : '500',
                                  transition: 'all var(--transition-fast)',
                                  textDecoration: 'none',
                                }}
                              >
                                <span style={{ display: 'flex', flexShrink: 0, opacity: isSubActive ? 1 : 0.8 }}>{sub.icon}</span>
                                <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{sub.name}</span>
                              </NavLink>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                }

                return (
                  <NavLink
                    key={item.path}
                    to={item.path}
                    onClick={handleNavClick}
                    onMouseEnter={(e) => openHoverMenu(item, e.currentTarget)}
                    onMouseLeave={scheduleCloseHoverMenu}
                    className={({ isActive }) => `sidebar-nav-item ${isActive ? 'active' : ''}`}
                    style={({ isActive }) => ({
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: isCollapsed ? 'center' : 'flex-start',
                      gap: '0.75rem',
                      padding: isCollapsed ? '0.65rem 0' : '0.58rem 0.8rem',
                      borderRadius: 'var(--radius-md)',
                      letterSpacing: '0.01em',
                      color: isActive ? 'var(--color-nav-active-text)' : 'var(--color-text-muted)',
                      background: isActive ? 'var(--color-nav-active-bg)' : 'transparent',
                      border: isActive ? '1px solid var(--color-nav-active-border)' : '1px solid transparent',
                      fontWeight: isActive ? '600' : '500',
                      transition: 'all var(--transition-fast)',
                      textDecoration: 'none'
                    })}
                  >
                    <span style={{ display: 'flex', flexShrink: 0 }}>{item.icon}</span>
                    {!isCollapsed && <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{item.name}</span>}
                  </NavLink>
                );
              })}
            </div>
          ))}
        </nav>

        {/* User profile & footer actions */}
        <div style={{ borderTop: '1px solid var(--color-border)', paddingTop: '0.75rem', marginTop: '0.5rem', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
          {!isCollapsed ? (
            <div style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '0.6rem',
              padding: '0.25rem 0.25rem 0.5rem',
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', minWidth: 0, flex: 1 }}>
                <div style={{
                  width: '36px',
                  height: '36px',
                  borderRadius: '50%',
                  background: 'var(--color-bg-tertiary)',
                  border: '1px solid var(--color-border)',
                  color: 'var(--color-primary)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontWeight: 600,
                  flexShrink: 0,
                  fontSize: '0.82rem',
                }}>
                  {businessName
                    ? businessName.trim().split(/\s+/).map(w => w[0]).join('').slice(0, 2).toUpperCase()
                    : 'JM'}
                </div>
                <div style={{ minWidth: 0, flex: 1 }}>
                  <div style={{ fontWeight: 600, color: 'var(--color-text)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {businessName}
                  </div>
                  {userEmail && (
                    <div style={{ fontSize: '0.78rem', color: 'var(--color-text-muted)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {userEmail}
                    </div>
                  )}
                </div>
              </div>

              <button
                onClick={handleLogout}
                title="Logout"
                className="sidebar-logout-btn"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: 'var(--color-text-muted)',
                  padding: '6px',
                  background: 'transparent',
                  border: 'none',
                  cursor: 'pointer',
                  borderRadius: 'var(--radius-md)',
                  flexShrink: 0,
                  transition: 'all var(--transition-fast)',
                }}
              >
                <LogOut size={18} />
              </button>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.5rem', paddingBottom: '0.35rem' }}>
              <div
                title={businessName}
                style={{
                  width: '34px',
                  height: '34px',
                  borderRadius: '50%',
                  background: 'var(--color-bg-tertiary)',
                  border: '1px solid var(--color-border)',
                  color: 'var(--color-primary)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontWeight: 600,
                  fontSize: '0.8rem',
                }}
              >
                {businessName
                  ? businessName.trim().split(/\s+/).map(w => w[0]).join('').slice(0, 2).toUpperCase()
                  : 'JM'}
              </div>
              <button
                onClick={handleLogout}
                title="Logout"
                className="sidebar-logout-btn"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: 'var(--color-text-muted)',
                  padding: '6px',
                  background: 'transparent',
                  border: 'none',
                  cursor: 'pointer',
                  borderRadius: 'var(--radius-md)',
                  transition: 'all var(--transition-fast)',
                }}
              >
                <LogOut size={17} />
              </button>
            </div>
          )}

          {/* Bottom divider + Collapse/Expand toggle */}
          <div
            className="desktop-only"
            style={{
              borderTop: '1px solid var(--color-border)',
              paddingTop: '0.5rem',
              display: 'flex',
              justifyContent: isCollapsed ? 'center' : 'flex-end',
            }}
          >
            <button
              onClick={toggleCollapse}
              className="sidebar-icon-btn"
              title={isCollapsed ? "Expand Sidebar" : "Collapse Sidebar"}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: 'var(--color-text-muted)',
                padding: '6px',
                background: 'transparent',
                border: '1px solid transparent',
                cursor: 'pointer',
                borderRadius: 'var(--radius-md)',
                transition: 'all var(--transition-fast)',
              }}
            >
              {isCollapsed ? <PanelLeftOpen size={18} /> : <PanelLeftClose size={18} />}
            </button>
          </div>
        </div>
      </div>

      {/* Collapsed Hover Popover (Label + Clickable Submenus) */}
      {isCollapsed && hoveredItem && (
        <div
          onMouseEnter={cancelCloseHoverMenu}
          onMouseLeave={scheduleCloseHoverMenu}
          style={{
            position: 'fixed',
            left: '78px',
            top: `${hoveredItem.top}px`,
            zIndex: 50,
            minWidth: hoveredItem.item.subItems ? '195px' : 'max-content',
            background: 'var(--color-bg-secondary)',
            border: '1px solid var(--color-border)',
            borderRadius: 'var(--radius-md)',
            boxShadow: '0 8px 24px rgba(0, 0, 0, 0.16)',
            padding: hoveredItem.item.subItems ? '0.45rem' : '0.45rem 0.75rem',
            display: 'flex',
            flexDirection: 'column',
            gap: '3px',
          }}
        >
          <div
            style={{
              fontWeight: 600,
              color: 'var(--color-text)',
              padding: hoveredItem.item.subItems ? '0.3rem 0.55rem 0.4rem' : '0',
              borderBottom: hoveredItem.item.subItems ? '1px solid var(--color-border)' : 'none',
              marginBottom: hoveredItem.item.subItems ? '2px' : '0',
              whiteSpace: 'nowrap',
            }}
          >
            {hoveredItem.item.name}
          </div>

          {hoveredItem.item.subItems && hoveredItem.item.subItems.map(sub => {
            const isSubActive = location.pathname === sub.path;

            return (
              <NavLink
                key={sub.path}
                to={sub.path}
                onClick={() => {
                  setHoveredItem(null);
                  handleNavClick();
                }}
                className={`sidebar-sub-item ${isSubActive ? 'active' : ''}`}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.6rem',
                  padding: '0.45rem 0.6rem',
                  borderRadius: 'var(--radius-sm)',
                  color: isSubActive ? 'var(--color-nav-active-text)' : 'var(--color-text-muted)',
                  background: isSubActive ? 'var(--color-subnav-active-bg)' : 'transparent',
                  fontWeight: isSubActive ? '600' : '500',
                  textDecoration: 'none',
                  whiteSpace: 'nowrap',
                  transition: 'all var(--transition-fast)',
                }}
              >
                <span style={{ display: 'flex', flexShrink: 0 }}>{sub.icon}</span>
                <span>{sub.name}</span>
              </NavLink>
            );
          })}
        </div>
      )}

      {/* Main Content */}
      <div className="main-content" style={{ flex: 1, marginLeft: sidebarWidth, padding: '1.25rem 1.5rem', transition: 'margin-left 0.25s ease-in-out' }}>
        <header style={{
          marginBottom: '1.25rem',
          paddingBottom: subtitle ? '0.9rem' : '0',
          borderBottom: subtitle ? '1px solid var(--color-border)' : 'none',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '0.75rem'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            {/* Hamburger button for mobile */}
            <button
              className="hamburger-btn"
              onClick={() => setSidebarOpen(true)}
              style={{
                background: 'none', border: 'none', color: 'var(--color-text)',
                cursor: 'pointer', padding: '4px', display: 'none'
              }}
            >
              <Menu size={20} />
            </button>
            <div>
              <h1 style={{ margin: 0 }}>{title}</h1>
              {subtitle && (
                <p style={{ margin: '0.2rem 0 0 0', fontSize: '0.82rem', color: 'var(--color-text-muted)' }}>
                  {subtitle}
                </p>
              )}
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
            {headerActions}
            <button
              className="btn btn-secondary"
              style={{ padding: '0.4rem', borderRadius: '50%' }}
              onClick={toggleTheme}
            >
              {isDark ? <Sun size={15} /> : <Moon size={15} />}
            </button>
          </div>
        </header>
        <main className="animate-fade-in">
          {children}
        </main>
      </div>

      {/* Responsive & interaction styles injected as a <style> tag */}
      <style>{`
        .sidebar-nav::-webkit-scrollbar {
          width: 4px;
        }
        .sidebar-nav::-webkit-scrollbar-thumb {
          background: var(--color-border);
          border-radius: 4px;
        }
        .sidebar-nav-item:not(.active):hover,
        .sidebar-sub-item:not(.active):hover {
          background: var(--color-bg-tertiary) !important;
          color: var(--color-text) !important;
        }
        .sidebar-icon-btn:hover {
          color: var(--color-text) !important;
          border-color: var(--color-primary) !important;
        }
        .sidebar-logout-btn:hover {
          color: var(--color-danger) !important;
          background: rgba(239, 68, 68, 0.1) !important;
        }
        @media (max-width: 768px) {
          :root {
            --sidebar-current-width: 0px !important;
          }
          .desktop-only {
            display: none !important;
          }
          .sidebar {
            transform: translateX(-100%);
            width: 250px !important;
          }
          .sidebar.sidebar-open {
            transform: translateX(0) !important;
          }
          .sidebar-overlay {
            display: block !important;
          }
          .sidebar-close-btn {
            display: block !important;
          }
          .hamburger-btn {
            display: flex !important;
          }
          .main-content {
            margin-left: 0 !important;
            padding: 1rem !important;
          }
        }
        @media (max-width: 480px) {
          .main-content {
            padding: 0.75rem !important;
          }
        }
      `}</style>
    </div>
  );
};

export default SidebarLayout;

