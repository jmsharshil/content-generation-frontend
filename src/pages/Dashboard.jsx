import React, { useState, useEffect, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import SidebarLayout from '../components/SidebarLayout';
import { 
  Activity, Clock, CheckCircle2, Rocket, MessageSquare, Send, 
  Sparkles, Calendar, ArrowUpRight, RefreshCw, Layers, PlusCircle, Megaphone, ChevronRight, ChevronLeft, TrendingUp, Info, ExternalLink
} from 'lucide-react';
import { 
  AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid
} from 'recharts';
import { useToast } from '../context/ToastContext';

const DASHBOARD_CACHE_KEY = 'jms_dashboard_cache';

const getCachedDashboard = () => {
  try {
    const raw = sessionStorage.getItem(DASHBOARD_CACHE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

const Dashboard = () => {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const cached = useMemo(() => getCachedDashboard(), []);

  // Exact real data from backend API (hydrated from cache for instant render)
  const [stats, setStats] = useState(() => cached?.stats || {
    published_posts: 0,
    scheduled_posts: 0,
    auto_replies_sent: 0,
    auto_dms_sent: 0,
    ad_campaigns_total: 0,
    recent_activity: []
  });

  const [postsList, setPostsList] = useState(() => cached?.postsList || []);
  const [adCampaignsList, setAdCampaignsList] = useState(() => cached?.adCampaignsList || []);
  const [businessName, setBusinessName] = useState(() => localStorage.getItem('business_name') || 'Your Brand');
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [chartRange, setChartRange] = useState(7); // 7 | 14 | 30
  const [feedTab, setFeedTab] = useState('activity'); // 'activity' | 'scheduled'
  const [calendarMonth, setCalendarMonth] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });
  const [selectedDateKey, setSelectedDateKey] = useState(() => new Date().toISOString().split('T')[0]);
  const [hoveredCalCell, setHoveredCalCell] = useState(null);
  const calHoverTimer = React.useRef(null);

  const openCalPopover = (cell, el) => {
    if (!cell || cell.total === 0) {
      setHoveredCalCell(null);
      return;
    }
    if (calHoverTimer.current) clearTimeout(calHoverTimer.current);
    const rect = el.getBoundingClientRect();
    const popoverWidth = 240;
    const left = Math.min(Math.max(12, rect.left + rect.width / 2 - popoverWidth / 2), window.innerWidth - popoverWidth - 12);
    const showAbove = rect.bottom + 180 > window.innerHeight;
    const top = showAbove ? rect.top - 8 : rect.bottom + 8;
    setHoveredCalCell({ cell, left, top, showAbove });
  };

  const scheduleCloseCalPopover = () => {
    if (calHoverTimer.current) clearTimeout(calHoverTimer.current);
    calHoverTimer.current = setTimeout(() => setHoveredCalCell(null), 130);
  };

  const cancelCloseCalPopover = () => {
    if (calHoverTimer.current) clearTimeout(calHoverTimer.current);
  };

  const scheduledPosts = useMemo(() => {
    if (Array.isArray(stats.upcoming_scheduled_posts) && stats.upcoming_scheduled_posts.length > 0) {
      return stats.upcoming_scheduled_posts;
    }
    return postsList.filter(p => p.status === 'APPROVED').slice(0, 5);
  }, [stats.upcoming_scheduled_posts, postsList]);

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async (manual = false) => {
    setIsRefreshing(true);

    try {
      const [statsRes, postsRes, adsRes] = await Promise.allSettled([
        fetchStats(),
        fetchPostsHistory(),
        fetchAdsHistory(),
      ]);

      const nextCache = {
        stats: statsRes.status === 'fulfilled' && statsRes.value ? statsRes.value : stats,
        postsList: postsRes.status === 'fulfilled' && postsRes.value ? postsRes.value : postsList,
        adCampaignsList: adsRes.status === 'fulfilled' && adsRes.value ? adsRes.value : adCampaignsList,
      };
      try {
        sessionStorage.setItem(DASHBOARD_CACHE_KEY, JSON.stringify(nextCache));
      } catch {
        // Ignore storage quota errors
      }
      if (manual) showToast('Dashboard refreshed', 'success');
    } catch (err) {
      console.error('Error fetching dashboard', err);
    } finally {
      setIsRefreshing(false);
    }
  };

  const fetchStats = async () => {
    try {
      const response = await fetch(`${import.meta.env.VITE_API_URL}/api/dashboard/stats/`, {
        headers: { 'Authorization': `Bearer ${localStorage.getItem('jwt_token')}` }
      });
      if (response.ok) {
        const data = await response.json();
        setStats(data);
        return data;
      }
      if (response.status === 401) {
        localStorage.removeItem('jwt_token');
        localStorage.removeItem('jwt_refresh');
        showToast('Session expired. Please log in again.', 'error');
        navigate('/auth', { replace: true });
        return null;
      }
      const errData = await response.json().catch(() => ({}));
      showToast(errData.error || errData.detail || 'Could not load dashboard stats.', 'error');
    } catch (error) {
      console.error('Stats error:', error);
      showToast('Could not load dashboard stats.', 'error');
    }
    return null;
  };

  const fetchPostsHistory = async () => {
    try {
      const res = await fetch(`${import.meta.env.VITE_API_URL}/api/posts/`, {
        headers: { 'Authorization': `Bearer ${localStorage.getItem('jwt_token')}` }
      });
      if (res.ok) {
        const data = await res.json();
        const results = Array.isArray(data) ? data : (data.results || []);
        setPostsList(results);
        return results;
      }
    } catch (err) {
      console.error('Error loading posts list', err);
    }
    return null;
  };

  const fetchAdsHistory = async () => {
    try {
      const res = await fetch(`${import.meta.env.VITE_API_URL}/api/ads/history/`, {
        headers: { 'Authorization': `Bearer ${localStorage.getItem('jwt_token')}` }
      });
      if (res.ok) {
        const data = await res.json();
        const results = Array.isArray(data) ? data : (data.results || []);
        setAdCampaignsList(results);
        return results;
      }
    } catch (err) {
      console.error('Error loading ads history', err);
    }
    return null;
  };

  // Compute Activity Trend Breakdown for selected range (7D / 14D / 30D)
  const { chartData, total7DaysPosts, total7DaysCampaigns, total7DaysActions } = useMemo(() => {
    const days = [];
    const postsCountMap = {};
    const adsCountMap = {};

    for (let i = chartRange - 1; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const key = d.toISOString().split('T')[0]; // YYYY-MM-DD
      const shortDay = chartRange === 7
        ? d.toLocaleDateString('en-US', { weekday: 'short' })
        : d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      const fullDate = d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
      days.push({ key, label: fullDate, shortLabel: shortDay });
      postsCountMap[key] = 0;
      adsCountMap[key] = 0;
    }

    // 1. Group ONLY Published Posts by date (must match card count)
    const publishedPostsList = postsList.filter(p => p.status === 'PUBLISHED' || p.is_published);
    publishedPostsList.forEach(post => {
      const dateStr = post.published_at || post.date || post.created_at || post.scheduled_at;
      if (dateStr) {
        const key = dateStr.split('T')[0];
        if (postsCountMap[key] !== undefined) {
          postsCountMap[key] += 1;
        }
      }
    });

    // 2. Group Ad Campaigns by created date
    adCampaignsList.forEach(camp => {
      const dateStr = camp.created_at || camp.date;
      if (dateStr) {
        const key = dateStr.split('T')[0];
        if (adsCountMap[key] !== undefined) {
          adsCountMap[key] += 1;
        }
      }
    });

    // If ad campaigns API is empty or didn't return dates, fallback to stats.recent_activity type === 'AD'
    if (adCampaignsList.length === 0 && (stats.recent_activity || []).length > 0) {
      (stats.recent_activity || []).forEach(act => {
        if (act.type === 'AD' && act.date) {
          const key = act.date.split('T')[0];
          if (adsCountMap[key] !== undefined) {
            adsCountMap[key] += 1;
          }
        }
      });
    }

    let pSum = 0;
    let aSum = 0;

    const data = days.map(d => {
      const p = postsCountMap[d.key] || 0;
      const a = adsCountMap[d.key] || 0;
      pSum += p;
      aSum += a;
      return {
        key: d.key,
        name: d.shortLabel,
        fullDate: d.label,
        'Published Posts': p,
        'Ad Campaigns': a,
        total: p + a
      };
    });

    return {
      chartData: data,
      total7DaysPosts: pSum,
      total7DaysCampaigns: aSum,
      total7DaysActions: pSum + aSum
    };
  }, [postsList, adCampaignsList, stats.recent_activity, chartRange]);

  // Automation Mix Donut Data
  const { mixData, mixTotal } = useMemo(() => {
    const items = [
      { name: 'Published Posts', value: stats.published_posts || 0, color: 'var(--color-primary)' },
      { name: 'Ad Campaigns', value: stats.ad_campaigns_total || 0, color: 'var(--color-accent)' },
      { name: 'Auto Replies', value: stats.auto_replies_sent || 0, color: 'var(--color-secondary)' },
      { name: 'Auto DMs', value: stats.auto_dms_sent || 0, color: 'var(--color-text-muted)' },
    ];
    const sum = items.reduce((acc, it) => acc + it.value, 0);
    return { mixData: items, mixTotal: sum };
  }, [stats]);

  // Compute Monthly Calendar activity counts per day (Posts + Scheduled + Ads)
  const { calendarCells, monthLabel, monthPostsTotal, monthAdsTotal, selectedDayStats } = useMemo(() => {
    const year = calendarMonth.getFullYear();
    const month = calendarMonth.getMonth();
    const firstDayOfWeek = new Date(year, month, 1).getDay(); // 0 = Sun
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const label = calendarMonth.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });

    const countsByDate = {};
    const ensure = (k) => {
      if (!countsByDate[k]) countsByDate[k] = { posts: 0, scheduled: 0, ads: 0, total: 0, items: [] };
      return countsByDate[k];
    };

    postsList.forEach(post => {
      const dateStr = post.published_at || post.scheduled_time || post.scheduled_at || post.date || post.created_at;
      if (!dateStr) return;
      const key = String(dateStr).split('T')[0];
      const bucket = ensure(key);
      if (post.status === 'APPROVED') {
        bucket.scheduled += 1;
        bucket.items.push({
          type: 'QUEUED',
          title: post.topic || post.content || 'Scheduled Post',
          path: '/studio',
        });
      } else {
        bucket.posts += 1;
        bucket.items.push({
          type: 'POST',
          title: post.topic || post.content || 'Published Post',
          path: '/history',
        });
      }
      bucket.total += 1;
    });

    adCampaignsList.forEach(camp => {
      const dateStr = camp.created_at || camp.date;
      if (!dateStr) return;
      const key = String(dateStr).split('T')[0];
      const bucket = ensure(key);
      bucket.ads += 1;
      bucket.total += 1;
      bucket.items.push({
        type: 'AD',
        title: camp.name || camp.campaign_name || camp.objective || 'Ad Campaign',
        path: '/ad-campaigns?tab=history',
      });
    });

    const cells = [];
    for (let i = 0; i < firstDayOfWeek; i++) {
      cells.push(null);
    }

    let mPosts = 0;
    let mAds = 0;
    const todayKey = new Date().toISOString().split('T')[0];

    for (let day = 1; day <= daysInMonth; day++) {
      const mm = String(month + 1).padStart(2, '0');
      const dd = String(day).padStart(2, '0');
      const key = `${year}-${mm}-${dd}`;
      const stat = countsByDate[key] || { posts: 0, scheduled: 0, ads: 0, total: 0 };
      mPosts += stat.posts + stat.scheduled;
      mAds += stat.ads;
      cells.push({ day, key, isToday: key === todayKey, ...stat });
    }

    const sel = countsByDate[selectedDateKey] || { posts: 0, scheduled: 0, ads: 0, total: 0, items: [] };
    return {
      calendarCells: cells,
      monthLabel: label,
      monthPostsTotal: mPosts,
      monthAdsTotal: mAds,
      selectedDayStats: sel,
    };
  }, [calendarMonth, postsList, adCampaignsList, selectedDateKey]);

  // Selected Stat Cards (modern SaaS KPI bento)
  const statCards = [
    { 
      label: 'Published Posts', 
      value: stats.published_posts || 0, 
      hint: 'View post history',
      icon: <CheckCircle2 size={17} />, 
      action: () => navigate('/history')
    },
    { 
      label: 'Ad Campaigns', 
      value: stats.ad_campaigns_total || 0, 
      hint: 'Manage Meta ads',
      icon: <Rocket size={17} />, 
      action: () => navigate('/ad-campaigns')
    },
    { 
      label: 'Auto Replies', 
      value: stats.auto_replies_sent || 0, 
      hint: 'Comment automation',
      icon: <MessageSquare size={17} />, 
      action: () => navigate('/auto-reply?tab=comment-history')
    },
    { 
      label: 'Auto DMs Sent', 
      value: stats.auto_dms_sent || 0, 
      hint: 'Direct message logs',
      icon: <Send size={17} />, 
      action: () => navigate('/auto-reply?tab=dm-history')
    },
  ];

  const quickActions = [
    { title: 'Create Post', desc: 'AI content studio', icon: <Sparkles size={15} />, path: '/studio' },
    { title: 'Launch Ad', desc: 'Meta ad campaigns', icon: <Megaphone size={15} />, path: '/ad-campaigns?tab=create' },
    { title: 'Auto-Reply', desc: 'Comment & DM rules', icon: <MessageSquare size={15} />, path: '/auto-reply?tab=settings' },
    { title: 'Brand Setup', desc: 'Voice & guidelines', icon: <Layers size={15} />, path: '/brand-setup' },
  ];

  const greetingText = useMemo(() => {
    const h = new Date().getHours();
    if (h < 12) return 'Good morning';
    if (h < 17) return 'Good afternoon';
    return 'Good evening';
  }, []);

  // Custom informative tooltip for the graph
  const CustomTooltip = ({ active, payload }) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      return (
        <div style={{
          backgroundColor: 'var(--color-bg-secondary)',
          border: '1px solid var(--color-border)',
          borderRadius: '10px',
          padding: '0.65rem 0.9rem',
          boxShadow: '0 10px 28px rgba(0,0,0,0.16)',
          fontSize: '0.78rem'
        }}>
          <p style={{ margin: '0 0 0.4rem 0', fontWeight: 700, color: 'var(--color-text)' }}>
            {data.fullDate}
          </p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '1.25rem', color: 'var(--color-primary)' }}>
              <span>• Published Posts</span>
              <strong>{data['Published Posts']}</strong>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '1.25rem', color: 'var(--color-accent)' }}>
              <span>• Ad Campaigns</span>
              <strong>{data['Ad Campaigns']}</strong>
            </div>
            <div style={{ borderTop: '1px solid var(--color-border)', marginTop: '0.3rem', paddingTop: '0.3rem', display: 'flex', justifyContent: 'space-between', color: 'var(--color-text)', fontWeight: 600 }}>
              <span>Total</span>
              <span>{data.total}</span>
            </div>
          </div>
        </div>
      );
    }
    return null;
  };

  return (
    <SidebarLayout
      title="Dashboard"
      subtitle="Overview of your automated posts, Meta ad campaigns, and engagement."
      headerActions={
        <>
          {stats.meta_connection?.page_url && (
            <a
              href={stats.meta_connection.page_url}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-secondary"
              style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', padding: '0.45rem 0.75rem', borderRadius: '9px', textDecoration: 'none' }}
            >
              FB Page <ExternalLink size={13} />
            </a>
          )}
          {stats.meta_connection?.ads_manager_url && (
            <a
              href={stats.meta_connection.ads_manager_url}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-secondary"
              style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', padding: '0.45rem 0.75rem', borderRadius: '9px', textDecoration: 'none' }}
            >
              Ads Manager <ExternalLink size={13} />
            </a>
          )}
          <button
            className="btn btn-secondary"
            onClick={() => loadDashboardData(true)}
            disabled={isRefreshing}
            style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', padding: '0.45rem 0.85rem', borderRadius: '9px' }}
          >
            <RefreshCw size={14} className={isRefreshing ? 'animate-spin' : ''} />
            {isRefreshing ? 'Syncing...' : 'Refresh'}
          </button>
          <button
            className="btn btn-primary"
            onClick={() => navigate('/studio')}
            style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', padding: '0.45rem 0.95rem', borderRadius: '9px' }}
          >
            <PlusCircle size={15} />
            Create Content
          </button>
        </>
      }
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: '1.15rem' }}>

        {/* KPI Bento Row (4 Cards with Share Bar) */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '0.9rem' }}>
          {statCards.map((card, idx) => {
            const share = mixTotal > 0 ? Math.round((card.value / mixTotal) * 100) : 0;
            return (
              <div
                key={idx}
                onClick={card.action}
                className="dash-card"
                style={{
                  padding: '1.1rem 1.2rem',
                  borderRadius: '14px',
                  background: 'var(--color-bg-secondary)',
                  border: '1px solid var(--color-border)',
                  cursor: 'pointer',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.75rem',
                  transition: 'all 0.18s ease',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ color: 'var(--color-text-muted)', fontSize: '0.78rem', fontWeight: 500 }}>
                    {card.label}
                  </span>
                  <div style={{
                    width: '30px',
                    height: '30px',
                    borderRadius: '8px',
                    background: 'var(--color-bg-tertiary)',
                    border: '1px solid var(--color-border)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: 'var(--color-primary)',
                  }}>
                    {card.icon}
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between' }}>
                  <span style={{ fontSize: '1.75rem', fontWeight: 700, color: 'var(--color-text)', lineHeight: 1.1, fontVariantNumeric: 'tabular-nums' }}>
                    {card.value}
                  </span>
                  <span style={{ fontSize: '0.72rem', fontWeight: 600, color: 'var(--color-text-muted)' }}>
                    {share}% share
                  </span>
                </div>

                {/* Subtle metric share bar */}
                <div style={{ width: '100%', height: '4px', borderRadius: '999px', background: 'var(--color-bg-tertiary)', overflow: 'hidden' }}>
                  <div style={{ width: `${Math.max(share, card.value > 0 ? 6 : 0)}%`, height: '100%', borderRadius: '999px', background: 'var(--color-primary)', transition: 'width 0.4s ease' }} />
                </div>

                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '0.73rem', color: 'var(--color-text-muted)' }}>
                  <span>{card.hint}</span>
                  <ArrowUpRight size={13} />
                </div>
              </div>
            );
          })}
        </div>

        {/* Row 3: Activity Trend AreaChart (7D/14D/30D) + Automation Mix Donut */}
        <div className="dash-analytics-grid" style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1.55fr) minmax(0, 1fr)', gap: '0.9rem' }}>
          {/* Left: Smooth Gradient AreaChart */}
          <div style={{
            padding: '1.2rem 1.35rem',
            borderRadius: '14px',
            background: 'var(--color-bg-secondary)',
            border: '1px solid var(--color-border)',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
          }}>
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '0.75rem', marginBottom: '1rem' }}>
                <div>
                  <h3 style={{ margin: 0, fontSize: '0.95rem', fontWeight: 600, color: 'var(--color-text)' }}>
                    Publishing &amp; Campaign Trend
                  </h3>
                  <p style={{ margin: '0.15rem 0 0 0', fontSize: '0.74rem', color: 'var(--color-text-muted)' }}>
                    {total7DaysPosts} posts · {total7DaysCampaigns} ads · {total7DaysActions} total in last {chartRange} days
                  </p>
                </div>

                {/* Segmented Range Switcher */}
                <div style={{ display: 'inline-flex', background: 'var(--color-bg-tertiary)', border: '1px solid var(--color-border)', borderRadius: '8px', padding: '2px', gap: '2px' }}>
                  {[7, 14, 30].map((r) => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => setChartRange(r)}
                      style={{
                        border: 'none',
                        borderRadius: '6px',
                        padding: '0.25rem 0.6rem',
                        fontSize: '0.72rem',
                        fontWeight: 600,
                        cursor: 'pointer',
                        background: chartRange === r ? 'var(--color-primary)' : 'transparent',
                        color: chartRange === r ? 'var(--color-btn-primary-text)' : 'var(--color-text-muted)',
                        transition: 'all 0.15s ease',
                      }}
                    >
                      {r}D
                    </button>
                  ))}
                </div>
              </div>

              <div style={{ width: '100%', height: '235px' }}>
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={chartData} margin={{ top: 8, right: 8, left: -24, bottom: 0 }}>
                    <defs>
                      <linearGradient id="dashPostsGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="var(--color-primary)" stopOpacity={0.32} />
                        <stop offset="95%" stopColor="var(--color-primary)" stopOpacity={0.02} />
                      </linearGradient>
                      <linearGradient id="dashAdsGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="var(--color-accent)" stopOpacity={0.28} />
                        <stop offset="95%" stopColor="var(--color-accent)" stopOpacity={0.02} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" opacity={0.6} vertical={false} />
                    <XAxis dataKey="name" stroke="var(--color-text-muted)" fontSize={11} tickLine={false} axisLine={false} minTickGap={16} />
                    <YAxis stroke="var(--color-text-muted)" fontSize={11} tickLine={false} axisLine={false} allowDecimals={false} />
                    <Tooltip content={<CustomTooltip />} />
                    <Area type="monotone" dataKey="Published Posts" stroke="var(--color-primary)" strokeWidth={2.2} fill="url(#dashPostsGrad)" />
                    <Area type="monotone" dataKey="Ad Campaigns" stroke="var(--color-accent)" strokeWidth={2.2} fill="url(#dashAdsGrad)" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Right: Interactive Monthly Activity Calendar */}
          <div style={{
            padding: '1.2rem 1.35rem',
            borderRadius: '14px',
            background: 'var(--color-bg-secondary)',
            border: '1px solid var(--color-border)',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
          }}>
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem', marginBottom: '0.85rem' }}>
                <div>
                  <h3 style={{ margin: 0, fontSize: '0.95rem', fontWeight: 600, color: 'var(--color-text)' }}>
                    {monthLabel}
                  </h3>
                  <p style={{ margin: '0.1rem 0 0 0', fontSize: '0.73rem', color: 'var(--color-text-muted)' }}>
                    {monthPostsTotal} Posts · {monthAdsTotal} Campaigns
                  </p>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                  <button
                    type="button"
                    onClick={() => setCalendarMonth(new Date(calendarMonth.getFullYear(), calendarMonth.getMonth() - 1, 1))}
                    className="btn btn-secondary"
                    style={{ padding: '0.28rem 0.42rem', borderRadius: '7px' }}
                    title="Previous Month"
                  >
                    <ChevronLeft size={14} />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const now = new Date();
                      setCalendarMonth(new Date(now.getFullYear(), now.getMonth(), 1));
                      setSelectedDateKey(now.toISOString().split('T')[0]);
                    }}
                    className="btn btn-secondary"
                    style={{ padding: '0.26rem 0.55rem', fontSize: '0.72rem', borderRadius: '7px' }}
                  >
                    Today
                  </button>
                  <button
                    type="button"
                    onClick={() => setCalendarMonth(new Date(calendarMonth.getFullYear(), calendarMonth.getMonth() + 1, 1))}
                    className="btn btn-secondary"
                    style={{ padding: '0.28rem 0.42rem', borderRadius: '7px' }}
                    title="Next Month"
                  >
                    <ChevronRight size={14} />
                  </button>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: '4px', marginBottom: '4px', textAlign: 'center' }}>
                {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d, i) => (
                  <div key={i} style={{ fontSize: '0.7rem', fontWeight: 600, color: 'var(--color-text-muted)', padding: '0.15rem 0' }}>
                    {d}
                  </div>
                ))}
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: '4px' }}>
                {calendarCells.map((cell, idx) => {
                  if (!cell) return <div key={`empty-${idx}`} style={{ height: '36px' }} />;
                  const isSelected = cell.key === selectedDateKey;
                  return (
                    <button
                      key={cell.key}
                      type="button"
                      onClick={(e) => {
                        setSelectedDateKey(cell.key);
                        openCalPopover(cell, e.currentTarget);
                      }}
                      onMouseEnter={(e) => openCalPopover(cell, e.currentTarget)}
                      onMouseLeave={scheduleCloseCalPopover}
                      style={{
                        height: '36px',
                        borderRadius: '8px',
                        border: isSelected
                          ? '1.5px solid var(--color-primary)'
                          : cell.isToday
                          ? '1px solid var(--color-primary)'
                          : '1px solid transparent',
                        background: isSelected
                          ? 'var(--color-nav-active-bg)'
                          : cell.total > 0
                          ? 'var(--color-bg-tertiary)'
                          : 'transparent',
                        color: 'var(--color-text)',
                        cursor: 'pointer',
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '2px',
                        padding: '2px',
                        transition: 'all 0.14s ease',
                      }}
                    >
                      <span style={{ fontSize: '0.75rem', fontWeight: isSelected || cell.isToday ? 700 : 500, lineHeight: 1 }}>
                        {cell.day}
                      </span>
                      {cell.total > 0 && (
                        <span style={{
                          fontSize: '0.6rem',
                          fontWeight: 700,
                          lineHeight: 1,
                          padding: '1px 5px',
                          borderRadius: '999px',
                          background: 'var(--color-primary)',
                          color: 'var(--color-btn-primary-text)',
                        }}>
                          {cell.total}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            <div style={{
              marginTop: '0.75rem',
              paddingTop: '0.65rem',
              borderTop: '1px solid var(--color-border)',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '0.4rem',
              fontSize: '0.74rem',
            }}>
              <span style={{ color: 'var(--color-text)', fontWeight: 600 }}>
                {new Date(`${selectedDateKey}T00:00:00`).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
              </span>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem', color: 'var(--color-text-muted)' }}>
                <span>Posts <strong style={{ color: 'var(--color-text)' }}>{selectedDayStats.posts}</strong></span>
                <span>Queued <strong style={{ color: 'var(--color-text)' }}>{selectedDayStats.scheduled}</strong></span>
                <span>Ads <strong style={{ color: 'var(--color-text)' }}>{selectedDayStats.ads}</strong></span>
              </div>
            </div>
          </div>
        </div>

        {/* Row 4: Recent Activity + Scheduled Queue (2-Column Side-by-Side) */}
        <div className="dash-analytics-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: '0.9rem' }}>
          {/* Left: Recent Activity */}
          <div style={{
            padding: '1.2rem 1.35rem',
            borderRadius: '14px',
            background: 'var(--color-bg-secondary)',
            border: '1px solid var(--color-border)',
            display: 'flex',
            flexDirection: 'column',
            minHeight: '260px',
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem' }}>
                <Activity size={16} color="var(--color-primary)" />
                <h3 style={{ margin: 0, fontSize: '0.95rem', fontWeight: 600, color: 'var(--color-text)' }}>
                  Recent Activity ({stats.recent_activity?.length || 0})
                </h3>
              </div>
              <button
                onClick={() => navigate('/history')}
                style={{ background: 'none', border: 'none', color: 'var(--color-primary)', fontSize: '0.76rem', cursor: 'pointer', fontWeight: 600 }}
              >
                View all →
              </button>
            </div>

            {stats.recent_activity && stats.recent_activity.length > 0 ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.55rem' }}>
                {stats.recent_activity.slice(0, 5).map((activity, idx) => {
                  const typeIcon = activity.type === 'AD'
                    ? <Rocket size={13} />
                    : activity.type === 'AUTO_REPLY'
                    ? <MessageSquare size={13} />
                    : activity.type === 'AUTO_DM'
                    ? <Send size={13} />
                    : <Activity size={13} />;

                  const handleActivityClick = () => {
                    if (activity.external_url) {
                      window.open(activity.external_url, '_blank', 'noopener,noreferrer');
                    } else if (activity.type === 'AD') {
                      navigate('/ad-campaigns?tab=history');
                    } else if (activity.type === 'AUTO_REPLY') {
                      navigate('/auto-reply?tab=comment-history');
                    } else if (activity.type === 'AUTO_DM') {
                      navigate('/auto-reply?tab=dm-history');
                    } else {
                      navigate('/history');
                    }
                  };

                  return (
                    <div
                      key={activity.id || idx}
                      onClick={handleActivityClick}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        padding: '0.65rem 0.85rem',
                        background: 'var(--color-bg-tertiary)',
                        borderRadius: '10px',
                        border: '1px solid var(--color-border)',
                        cursor: 'pointer',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.7rem', minWidth: 0 }}>
                        <div style={{
                          width: '30px',
                          height: '30px',
                          borderRadius: '8px',
                          background: 'var(--color-bg-secondary)',
                          border: '1px solid var(--color-border)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          flexShrink: 0,
                          color: activity.type === 'AD' ? 'var(--color-accent)' : 'var(--color-primary)',
                        }}>
                          {typeIcon}
                        </div>
                        <div style={{ minWidth: 0 }}>
                          <div style={{ fontWeight: 600, color: 'var(--color-text)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {activity.title}
                          </div>
                          <div style={{ fontSize: '0.72rem', color: 'var(--color-text-muted)', display: 'flex', alignItems: 'center', gap: '0.3rem', marginTop: '0.1rem' }}>
                            <Clock size={11} />
                            {new Date(activity.date).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })}
                          </div>
                        </div>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', flexShrink: 0, marginLeft: '0.5rem' }}>
                        <span style={{
                          fontSize: '0.68rem',
                          padding: '0.18rem 0.55rem',
                          borderRadius: '999px',
                          background: 'var(--color-bg-secondary)',
                          border: '1px solid var(--color-border)',
                          color: activity.type === 'AD' ? 'var(--color-accent)' : 'var(--color-primary)',
                          fontWeight: 600,
                        }}>
                          {(activity.type || 'POST').replace('_', ' ')}
                        </span>
                        {activity.external_url && <ExternalLink size={12} color="var(--color-text-muted)" />}
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div style={{ textAlign: 'center', padding: '2.5rem 1rem' }}>
                <Activity size={28} color="var(--color-text-muted)" style={{ opacity: 0.4, marginBottom: '0.6rem' }} />
                <p style={{ color: 'var(--color-text-muted)', fontSize: '0.82rem', margin: 0 }}>No recent activity logged yet.</p>
                <button className="btn btn-secondary" onClick={() => navigate('/studio')} style={{ marginTop: '0.8rem' }}>
                  Create First Post
                </button>
              </div>
            )}
          </div>

          {/* Right: Scheduled Queue */}
          <div style={{
            padding: '1.2rem 1.35rem',
            borderRadius: '14px',
            background: 'var(--color-bg-secondary)',
            border: '1px solid var(--color-border)',
            display: 'flex',
            flexDirection: 'column',
            minHeight: '260px',
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem' }}>
                <Calendar size={16} color="var(--color-primary)" />
                <h3 style={{ margin: 0, fontSize: '0.95rem', fontWeight: 600, color: 'var(--color-text)' }}>
                  Scheduled Queue ({scheduledPosts.length})
                </h3>
              </div>
              <button
                onClick={() => navigate('/studio')}
                style={{ background: 'none', border: 'none', color: 'var(--color-primary)', fontSize: '0.76rem', cursor: 'pointer', fontWeight: 600 }}
              >
                Open Studio →
              </button>
            </div>

            {scheduledPosts.length > 0 ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.55rem' }}>
                {scheduledPosts.map((post) => {
                  const schedTime = post.scheduled_at || post.scheduled_time;
                  const platformLabel = post.published_platform || post.platform || 'Both Platforms';
                  return (
                    <div
                      key={post.id}
                      onClick={() => navigate('/studio')}
                      style={{
                        padding: '0.65rem 0.85rem',
                        background: 'var(--color-bg-tertiary)',
                        borderRadius: '10px',
                        border: '1px solid var(--color-border)',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.75rem',
                        cursor: 'pointer',
                      }}
                    >
                      {post.media_url && (
                        <img
                          src={post.media_url}
                          alt={post.topic || 'Scheduled post'}
                          style={{ width: '38px', height: '38px', borderRadius: '8px', objectFit: 'cover', flexShrink: 0, border: '1px solid var(--color-border)' }}
                        />
                      )}
                      <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem' }}>
                          <span style={{ fontSize: '0.68rem', color: 'var(--color-primary)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.03em' }}>
                            {platformLabel}
                          </span>
                          <span style={{ fontSize: '0.72rem', color: 'var(--color-text-muted)', display: 'flex', alignItems: 'center', gap: '0.3rem', flexShrink: 0 }}>
                            <Clock size={11} />
                            {schedTime ? new Date(schedTime).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' }) : 'Queued'}
                          </span>
                        </div>
                        <p style={{ margin: 0, color: 'var(--color-text)', fontWeight: 500, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {post.topic || post.content || 'Scheduled post'}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div style={{ textAlign: 'center', padding: '2.5rem 1rem' }}>
                <Calendar size={28} color="var(--color-text-muted)" style={{ opacity: 0.4, marginBottom: '0.6rem' }} />
                <p style={{ color: 'var(--color-text-muted)', fontSize: '0.82rem', margin: 0 }}>No scheduled posts in the queue.</p>
                <button className="btn btn-secondary" onClick={() => navigate('/studio')} style={{ marginTop: '0.8rem' }}>
                  Schedule Posts
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Calendar Hover / Click Floating Popover (rendered via Portal for exact positioning) */}
      {hoveredCalCell && createPortal(
        <div
          onMouseEnter={cancelCloseCalPopover}
          onMouseLeave={scheduleCloseCalPopover}
          style={{
            position: 'fixed',
            left: `${hoveredCalCell.left}px`,
            top: `${hoveredCalCell.top}px`,
            transform: hoveredCalCell.showAbove ? 'translateY(-100%)' : 'none',
            width: '240px',
            zIndex: 999,
            background: 'var(--color-bg-secondary)',
            border: '1px solid var(--color-border)',
            borderRadius: '12px',
            boxShadow: '0 12px 32px rgba(0, 0, 0, 0.18)',
            padding: '0.7rem',
            display: 'flex',
            flexDirection: 'column',
            gap: '0.45rem',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingBottom: '0.4rem', borderBottom: '1px solid var(--color-border)', fontSize: '0.74rem' }}>
            <strong style={{ color: 'var(--color-text)' }}>
              {new Date(`${hoveredCalCell.cell.key}T00:00:00`).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
            </strong>
            <span style={{ color: 'var(--color-text-muted)', fontSize: '0.7rem' }}>
              {hoveredCalCell.cell.total} {hoveredCalCell.cell.total === 1 ? 'item' : 'items'}
            </span>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.3rem', maxHeight: '140px', overflowY: 'auto' }}>
            {hoveredCalCell.cell.items.map((item, idx) => (
              <div
                key={idx}
                onClick={() => {
                  setHoveredCalCell(null);
                  navigate(item.path);
                }}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '0.45rem',
                  padding: '0.35rem 0.5rem',
                  borderRadius: '7px',
                  background: 'var(--color-bg-tertiary)',
                  border: '1px solid var(--color-border)',
                  cursor: 'pointer',
                  fontSize: '0.74rem',
                }}
              >
                <span style={{ color: 'var(--color-text)', fontWeight: 500, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {item.title}
                </span>
                <span style={{
                  fontSize: '0.62rem',
                  fontWeight: 700,
                  padding: '0.1rem 0.4rem',
                  borderRadius: '999px',
                  background: 'var(--color-bg-secondary)',
                  border: '1px solid var(--color-border)',
                  color: item.type === 'AD' ? 'var(--color-accent)' : 'var(--color-primary)',
                  flexShrink: 0,
                }}>
                  {item.type}
                </span>
              </div>
            ))}
          </div>
        </div>,
        document.body
      )}

      <style>{`
        .dash-card:hover {
          border-color: var(--color-primary) !important;
          transform: translateY(-2px);
          box-shadow: 0 8px 20px var(--color-primary-glow);
        }
        @media (max-width: 960px) {
          .dash-analytics-grid {
            grid-template-columns: 1fr !important;
          }
        }
      `}</style>
    </SidebarLayout>
  );
};

export default Dashboard;
