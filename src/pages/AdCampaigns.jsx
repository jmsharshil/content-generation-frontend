import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import SidebarLayout from '../components/SidebarLayout';
import Stepper from '../components/Stepper';
import { Rocket, RefreshCw, Target, LayoutTemplate, Link as LinkIcon, IndianRupee, CheckCircle2, List, Calendar, UploadCloud, X, Eye, Clock, BarChart3, Activity, Users, MousePointerClick, TrendingUp, BarChart2, DollarSign } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, Legend, ResponsiveContainer, LineChart, Line } from 'recharts';
import { useLoader } from '../context/LoaderContext';
import { useToast } from '../context/ToastContext';
import Skeleton from '../components/Skeleton';
import { parseApiError } from '../utils/apiError';

const AdCampaigns = ({ section = 'CREATE' }) => {
  const { showLoader, hideLoader } = useLoader();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const activeTab = ['CREATE', 'HISTORY', 'PERFORMANCE'].includes(section) ? section : 'CREATE';
  const setActiveTab = (tab) => {
    const routeMap = {
      CREATE: '/ad-campaigns/create',
      HISTORY: '/ad-campaigns/history',
      PERFORMANCE: '/ad-campaigns/performance',
    };
    navigate(routeMap[tab] || '/ad-campaigns/create');
  };
  
  const readAdsCache = (key) => {
    try {
      const raw = sessionStorage.getItem(key);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  };

  const cachedPosts = readAdsCache('jms_ads_posts');
  const cachedHistory = readAdsCache('jms_ads_history');
  const cachedInsights = readAdsCache('jms_ads_insights');

  const [posts, setPosts] = useState(() => cachedPosts || []);
  const [isFetchingPosts, setIsFetchingPosts] = useState(() => !cachedPosts);
  
  const [history, setHistory] = useState(() => cachedHistory || []);
  const [isFetchingHistory, setIsFetchingHistory] = useState(() => !cachedHistory);
  
  const [brandWebsite, setBrandWebsite] = useState('https://jmstech.co/');

  // View Modal State
  const [viewCampaign, setViewCampaign] = useState(null);
  
  // Insights State
  const [campaignInsights, setCampaignInsights] = useState(() => cachedInsights || {});
  const [isSyncingAll, setIsSyncingAll] = useState(false);
  const [dateRange, setDateRange] = useState('Last 7 Days');
  const hasFetchedBrandRef = React.useRef(false);

  // Ensure global loader is never left stuck if user navigates away from Ad Campaigns
  useEffect(() => {
    return () => {
      hideLoader();
    };
  }, []);

  const formatContentLineByLine = (text) => {
    if (!text) return '';
    if (text.split('\n\n').length > 2) return text;
    return text
      .replace(/([.?!])\s+(?=[A-Z])/g, "$1\n\n")
      .replace(/([.?!])\s+(?=[\uD83C-\uDBFF\u2700-\u27BF])/g, "$1\n\n")
      .replace(/([\uD83C-\uDBFF\u2700-\u27BF]+)\s+(?=[A-Z])/g, "$1\n\n")
      .replace(/\s+(?=#)/g, "\n\n")
      .replace(/\n{3,}/g, "\n\n");
  };

  // Wizard State
  const [isWizardOpen, setIsWizardOpen] = useState(false);
  const [currentStep, setCurrentStep] = useState(1);
  const [selectedPost, setSelectedPost] = useState(null);
  
  // Form State
  const [formData, setFormData] = useState({
    campaign_name: '',
    budget: 100.00,
    objective: 'OUTCOME_ENGAGEMENT',
    age_min: 18,
    age_max: 65,
    genders: [], // empty = all
    countries: ['IN'],
    website_url: 'https://jmstech.co/',
    call_to_action: 'LEARN_MORE',
    custom_creative: '',
    custom_media_url: '',
    status: 'PAUSED' // 'PAUSED' or 'ACTIVE'
  });

  const [isGeneratingAI, setIsGeneratingAI] = useState(false);

  const handleGenerateAI = async () => {
    if (!formData.campaign_name.trim()) {
      showToast('Please enter a Campaign Name first to use AI.', 'info');
      return;
    }
    
    setIsGeneratingAI(true);
    showToast('Generating AI Content... This may take a minute.', 'info');
    
    try {
      const response = await fetch(`${import.meta.env.VITE_API_URL}/api/generate/`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('jwt_token')}`
        },
        body: JSON.stringify({ topic: formData.campaign_name })
      });
      
      if (!response.ok) throw new Error('Failed to generate content');
      
      const data = await response.json();
      
      if (data.options && data.options.length > 0) {
        setFormData(prev => ({
          ...prev, 
          custom_creative: data.options[0],
          custom_media_url: data.media_urls?.[0] || prev.custom_media_url
        }));
        showToast('AI Content Generated Successfully!', 'success');
      } else {
        showToast('No content generated.', 'error');
      }
    } catch (error) {
      showToast('Failed to generate AI content.', 'error');
    } finally {
      setIsGeneratingAI(false);
    }
  };

  const [isUploadingMedia, setIsUploadingMedia] = useState(false);

  const handleMediaUpload = async (e) => {
    const file = e.target.files?.[0] || e.dataTransfer?.files?.[0];
    if (!file) return;
    
    if (!file.type.startsWith('image/') && !file.type.startsWith('video/')) {
      showToast('Please upload an image or video file.', 'error');
      return;
    }

    setIsUploadingMedia(true);
    const fd = new FormData();
    fd.append('file', file);
    fd.append('name', file.name);
    fd.append('asset_type', file.type.startsWith('video/') ? 'VIDEO' : 'IMAGE');

    try {
      const response = await fetch(`${import.meta.env.VITE_API_URL}/api/assets/`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('jwt_token')}`
        },
        body: fd
      });
      
      if (!response.ok) throw new Error('Upload failed');
      
      const data = await response.json();
      setFormData({...formData, custom_media_url: data.file});
      showToast(`${file.type.startsWith('video/') ? 'Video' : 'Image'} uploaded successfully!`, 'success');
    } catch (error) {
      showToast('Failed to upload media', 'error');
    } finally {
      setIsUploadingMedia(false);
    }
  };

  const fetchPosts = async (manual = false) => {
    if (posts.length === 0 || manual) setIsFetchingPosts(true);
    try {
      const response = await fetch(`${import.meta.env.VITE_API_URL}/api/posts/?status=PUBLISHED`, {
        headers: { 'Authorization': `Bearer ${localStorage.getItem('jwt_token')}` }
      });
      if (response.ok) {
        const data = await response.json();
        const list = data.results || data;
        setPosts(list);
        try { sessionStorage.setItem('jms_ads_posts', JSON.stringify(list)); } catch {}
        if (manual) showToast('Published posts refreshed', 'success');
      }
    } catch (error) {
      console.error('Failed to fetch posts', error);
    } finally {
      setIsFetchingPosts(false);
    }
  };

  const fetchHistory = async (manual = false) => {
    const hasCache = Boolean(readAdsCache('jms_ads_history'));
    if (!hasCache || manual) {
      setIsFetchingHistory(true);
    }
    try {
      const response = await fetch(`${import.meta.env.VITE_API_URL}/api/ads/history/`, {
        headers: { 'Authorization': `Bearer ${localStorage.getItem('jwt_token')}` }
      });
      if (response.ok) {
        const data = await response.json();
        const list = data.results || data;
        setHistory(list);
        try { sessionStorage.setItem('jms_ads_history', JSON.stringify(list)); } catch {}
        if (manual) showToast('Campaign history refreshed', 'success');
      }
    } catch (error) {
      console.error('Failed to fetch history', error);
    } finally {
      setIsFetchingHistory(false);
    }
  };

  const [hasAutoSynced, setHasAutoSynced] = useState(() => Boolean(cachedInsights && Object.keys(cachedInsights).length > 0));
  useEffect(() => {
    if (activeTab === 'PERFORMANCE' && !hasAutoSynced && history.length > 0) {
      setHasAutoSynced(true);
      handleSyncAll(false);
    }
  }, [activeTab, history, hasAutoSynced]);

  const handleSyncCampaign = async (item) => {
    showLoader('Syncing Ad Campaign Insights...');
    try {
      const response = await fetch(`${import.meta.env.VITE_API_URL}/api/ads/${item.id}/insights/`, {
        method: 'GET',
        headers: { 'Authorization': `Bearer ${localStorage.getItem('jwt_token')}` }
      });
      if (!response.ok) {
        const errMsg = await parseApiError(response, 'Failed to sync campaign');
        throw new Error(errMsg);
      }
      const data = await response.json();
      showToast('Campaign synced successfully!', 'success');
      
      setCampaignInsights(prev => ({...prev, [item.id]: { ...(data.insights || {}), _status: data.status }}));
      
      // Update history in background
      fetchHistory();

      // Show insights in the modal
      setViewCampaign({
        ...item,
        status: data.status || item.status,
        insights: data.insights,
        adset_details: data.adset_details,
        raw_details: data.raw_details
      });
      
    } catch (error) {
      showToast(error.message, 'error');
    } finally {
      hideLoader();
    }
  };

  const handleSyncAll = async (manual = true) => {
    setIsSyncingAll(true);
    try {
      const validCampaigns = history.filter(h => h.meta_ad_id);
      const updatedInsights = {};
      await Promise.allSettled(
        validCampaigns.map(async (camp) => {
          const res = await fetch(`${import.meta.env.VITE_API_URL}/api/ads/${camp.id}/insights/`, {
            headers: { 'Authorization': `Bearer ${localStorage.getItem('jwt_token')}` }
          });
          if (res.ok) {
            const data = await res.json();
            updatedInsights[camp.id] = { ...(data.insights || {}), _status: data.status };
          }
        })
      );
      if (Object.keys(updatedInsights).length > 0) {
        setCampaignInsights(prev => {
          const merged = { ...prev, ...updatedInsights };
          try { sessionStorage.setItem('jms_ads_insights', JSON.stringify(merged)); } catch {}
          return merged;
        });
      }
      if (manual) showToast('All campaigns synced successfully!', 'success');
      fetchHistory();
    } catch(err) {
      if (manual) showToast('Failed to sync all campaigns', 'error');
    } finally {
      setIsSyncingAll(false);
    }
  };

  const mapMetaObjective = (objectiveStr) => {
    if (!objectiveStr) return 'OUTCOME_ENGAGEMENT';
    const str = objectiveStr.toLowerCase();
    if (str.includes('traffic') || str.includes('website') || str.includes('link')) return 'OUTCOME_TRAFFIC';
    return 'OUTCOME_ENGAGEMENT';
  };

  const fetchBrandProfile = async () => {
    try {
      const response = await fetch(`${import.meta.env.VITE_API_URL}/api/knowledge-base/`, {
        headers: { 'Authorization': `Bearer ${localStorage.getItem('jwt_token')}` }
      });
      if (response.ok) {
        const data = await response.json();
        if (data.website_url) setBrandWebsite(data.website_url);
        
        const topic = data.topics ? data.topics.split(',')[0] : 'Ad Campaign';
        
        setFormData(prev => ({
          ...prev,
          website_url: data.website_url || prev.website_url,
          objective: mapMetaObjective(data.default_fb_objective) || prev.objective,
          campaign_name: data.topics ? `Ad Campaign for ${topic}` : prev.campaign_name,
          custom_creative: prev.custom_creative || 'Generating AI content... Please wait.'
        }));

        // Fetch AI Generation automatically
        fetch(`${import.meta.env.VITE_API_URL}/api/generate/`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${localStorage.getItem('jwt_token')}`
          },
          body: JSON.stringify({ topic: topic })
        })
        .then(res => res.json())
        .then(genData => {
          if (genData.options && genData.options.length > 0) {
            setFormData(prev => ({
              ...prev,
              custom_creative: (prev.custom_creative === 'Generating AI content... Please wait.' || prev.custom_creative.includes('Generating AI')) ? genData.options[0] : prev.custom_creative
            }));
          }
        })
        .catch(err => {
          console.error('Auto AI failed:', err);
          setFormData(prev => ({
            ...prev,
            custom_creative: (prev.custom_creative === 'Generating AI content... Please wait.' || prev.custom_creative.includes('Generating AI')) ? (data.company_description || '') : prev.custom_creative
          }));
        });
      }

    } catch (error) {
      console.error('Failed to fetch brand profile or assets', error);
    }
  };

  useEffect(() => {
    if (activeTab === 'CREATE') {
      fetchPosts();
      if (!hasFetchedBrandRef.current) {
        hasFetchedBrandRef.current = true;
        fetchBrandProfile();
      }
    } else if (activeTab === 'HISTORY' || activeTab === 'PERFORMANCE') {
      fetchHistory();
    }
  }, [activeTab]);

  const handleBoostClick = (post) => {
    setSelectedPost(post);
    const sep = brandWebsite.includes('?') ? '&' : '?';
    setFormData({
      ...formData,
      campaign_name: `Boost: ${post.topic || 'Post'}`,
      website_url: `${brandWebsite}${sep}utm_source=facebook&utm_medium=paid_social&utm_campaign=boost_${post.id}`
    });
    setCurrentStep(1);
    setIsWizardOpen(true);
  };

  const handleCreateFromScratch = () => {
    setSelectedPost(null);
    const sep = brandWebsite.includes('?') ? '&' : '?';
    setFormData({
      ...formData,
      campaign_name: formData.campaign_name && !formData.campaign_name.startsWith('Boost:') 
        ? formData.campaign_name 
        : 'Custom Ad Campaign',
      website_url: `${brandWebsite}${sep}utm_source=facebook&utm_medium=paid_social&utm_campaign=custom_ad`,
      custom_creative: formData.custom_creative,
      custom_media_url: formData.custom_media_url
    });
    setCurrentStep(1);
    setIsWizardOpen(true);
  };

  const handleLaunchCampaign = async () => {
    showLoader('Launching Ad Campaign...');
    try {
      const endpoint = selectedPost 
        ? `${import.meta.env.VITE_API_URL}/api/posts/${selectedPost.id}/create-ad/`
        : `${import.meta.env.VITE_API_URL}/api/ads/create-scratch/`;
        
      const res = await fetch(endpoint, {
        method: 'POST', 
        headers: { 'Authorization': `Bearer ${localStorage.getItem('jwt_token')}`, 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      });
      
      if (!res.ok) {
        const errMsg = await parseApiError(res, 'Failed to create ad campaign');
        throw new Error(errMsg);
      }
      
      hideLoader(); 
      showToast(`Campaign successfully launched! (Status: ${formData.status})`, 'success'); 
      setIsWizardOpen(false);
      setActiveTab('HISTORY');
    } catch (error) { 
      hideLoader(); 
      showToast(error.message, 'error'); 
    }
  };

  const steps = [
    { label: 'Setup' },
    { label: 'Audience' },
    { label: 'Creative & Links' },
    { label: 'Review' }
  ];

  const renderWizardContent = () => {
    switch (currentStep) {
      case 1:
        return (
          <div style={{ display: 'grid', gap: '1.25rem' }}>
            <div>
              <label className="label">Campaign Name *</label>
              <input type="text" className="input-field" style={{ width: '100%', padding: '0.6rem' }}
                value={formData.campaign_name} onChange={e => setFormData({...formData, campaign_name: e.target.value})} />
            </div>
            
            <div>
              <label className="label" style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                <Target size={14} color="var(--color-primary)" /> Campaign Objective
              </label>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '0.75rem' }}>
                {[
                  { id: 'OUTCOME_ENGAGEMENT', title: 'Engagement', desc: 'Get more messages or post engagement' },
                  { id: 'OUTCOME_TRAFFIC', title: 'Traffic', desc: 'Send people to a destination like your website' }
                ].map(obj => (
                  <div key={obj.id} 
                    onClick={() => setFormData({...formData, objective: obj.id})}
                    style={{ 
                      padding: '1rem', borderRadius: 'var(--radius-md)', cursor: 'pointer', transition: 'all 0.2s',
                      background: formData.objective === obj.id ? 'rgba(59,130,246,0.1)' : 'var(--color-bg-tertiary)',
                      border: `1px solid ${formData.objective === obj.id ? 'var(--color-primary)' : 'var(--color-border)'}`
                    }}>
                    <h4 style={{ margin: '0 0 0.3rem 0', color: formData.objective === obj.id ? 'var(--color-primary)' : 'var(--color-text)' }}>{obj.title}</h4>
                    <p style={{ margin: 0, fontSize: '0.7rem', color: 'var(--color-text-muted)' }}>{obj.desc}</p>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <label className="label" style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                <IndianRupee size={14} color="var(--color-success)" /> Daily Budget (INR) *
              </label>
              <input type="number" className="input-field" style={{ width: '100%', padding: '0.6rem' }} min="80"
                value={formData.budget} onChange={e => setFormData({...formData, budget: parseFloat(e.target.value)})} />
            </div>
          </div>
        );
      case 2:
        return (
          <div style={{ display: 'grid', gap: '1.25rem' }}>
            <div style={{ padding: '1rem', background: 'rgba(16,185,129,0.05)', border: '1px solid rgba(16,185,129,0.2)', borderRadius: 'var(--radius-md)', display: 'flex', gap: '0.75rem' }}>
              <div style={{ color: 'var(--color-success)' }}><Rocket size={18} /></div>
              <div>
                <h4 style={{ margin: '0 0 0.25rem 0' }}>Advantage+ Placements Activated</h4>
                <p style={{ margin: 0, fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>Meta will automatically allocate your budget across Facebook and Instagram for best results.</p>
              </div>
            </div>

            <div>
              <label className="label">Target Countries *</label>
              <select className="input-field" style={{ width: '100%', padding: '0.6rem' }}
                value={formData.countries[0]} onChange={e => setFormData({...formData, countries: [e.target.value]})}>
                <option value="IN">India</option>
                <option value="US">United States</option>
                <option value="UK">United Kingdom</option>
                <option value="AU">Australia</option>
                <option value="CA">Canada</option>
              </select>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
              <div>
                <label className="label">Min Age</label>
                <input type="number" className="input-field" style={{ width: '100%', padding: '0.6rem' }} min="18" max="65"
                  value={formData.age_min} onChange={e => setFormData({...formData, age_min: parseInt(e.target.value)})} />
              </div>
              <div>
                <label className="label">Max Age</label>
                <input type="number" className="input-field" style={{ width: '100%', padding: '0.6rem' }} min="18" max="65"
                  value={formData.age_max} onChange={e => setFormData({...formData, age_max: parseInt(e.target.value)})} />
              </div>
            </div>

            <div>
              <label className="label">Gender</label>
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                {[{id: '', label: 'All'}, {id: [1], label: 'Male'}, {id: [2], label: 'Female'}].map(g => (
                  <button key={g.label} type="button"
                    onClick={() => setFormData({...formData, genders: g.id ? g.id : []})}
                    style={{
                      flex: 1, padding: '0.5rem', borderRadius: 'var(--radius-sm)', cursor: 'pointer',
                      border: `1px solid ${JSON.stringify(formData.genders) === JSON.stringify(g.id || []) ? 'var(--color-primary)' : 'var(--color-border)'}`,
                      background: JSON.stringify(formData.genders) === JSON.stringify(g.id || []) ? 'rgba(59,130,246,0.1)' : 'var(--color-bg-tertiary)',
                      color: JSON.stringify(formData.genders) === JSON.stringify(g.id || []) ? 'var(--color-primary)' : 'var(--color-text)',
                    }}
                  >{g.label}</button>
                ))}
              </div>
            </div>
          </div>
        );
      case 3:
        return (
          <div style={{ display: 'grid', gap: '1.25rem' }}>
            <div style={{ padding: '1rem', background: 'var(--color-bg-tertiary)', borderRadius: 'var(--radius-md)', border: '1px solid var(--color-border)' }}>
              <label className="label" style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                <LayoutTemplate size={14} /> {selectedPost ? 'Auto-Linked Post Creative' : 'Custom Ad Creative'}
              </label>
              
              {selectedPost ? (
                <>
                  <p style={{ margin: '0 0 0.5rem 0', fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>The text and media from your generated post will be used automatically.</p>
                  
                  {(() => {
                    const postMedia = selectedPost.media_url 
                      ? (selectedPost.media_url.startsWith('http') ? selectedPost.media_url : `${import.meta.env.VITE_API_URL}${selectedPost.media_url}`)
                      : (selectedPost.media_urls && selectedPost.media_urls.length > 0 ? (selectedPost.media_urls[0].startsWith('http') ? selectedPost.media_urls[0] : `${import.meta.env.VITE_API_URL}${selectedPost.media_urls[0]}`) : null);
                    const isVideo = postMedia && postMedia.match(/\.(mp4|webm|ogg|mov)$/i);
                    
                    return postMedia ? (
                      <div style={{ width: '100%', maxHeight: '200px', borderRadius: 'var(--radius-md)', overflow: 'hidden', marginBottom: '0.75rem', background: 'rgba(0,0,0,0.3)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        {isVideo ? (
                          <video src={postMedia} style={{ maxWidth: '100%', maxHeight: '200px', objectFit: 'contain' }} controls autoPlay muted loop />
                        ) : (
                          <img src={postMedia} alt="Post Media" style={{ maxWidth: '100%', maxHeight: '200px', objectFit: 'contain' }} />
                        )}
                      </div>
                    ) : null;
                  })()}

                  <p style={{ margin: 0, fontSize: '0.7rem', padding: '0.5rem', background: 'rgba(0,0,0,0.2)', borderRadius: '4px', whiteSpace: 'pre-wrap', wordBreak: 'break-word', color: 'var(--color-text-muted)' }}>
                    "{formatContentLineByLine(selectedPost?.generated_content)}"
                  </p>
                </>
              ) : (
                <div style={{ display: 'grid', gap: '1rem', marginTop: '0.5rem' }}>
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.4rem' }}>
                      <label className="label" style={{ fontSize: '0.7rem', margin: 0 }}>Ad Text / Caption *</label>
                      <button 
                        type="button" 
                        onClick={handleGenerateAI}
                        disabled={isGeneratingAI}
                        style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', background: 'rgba(59,130,246,0.15)', color: 'var(--color-primary)', border: '1px solid rgba(59,130,246,0.3)', padding: '0.3rem 0.6rem', borderRadius: '4px', fontSize: '0.65rem', cursor: isGeneratingAI ? 'not-allowed' : 'pointer', opacity: isGeneratingAI ? 0.7 : 1, transition: 'all 0.2s' }}
                      >
                        <Rocket size={12} />
                        {isGeneratingAI ? 'Generating...' : 'AI Generate'}
                      </button>
                    </div>
                    <textarea className="input-field" style={{ width: '100%', padding: '0.6rem', fontSize: '0.75rem', minHeight: '80px', resize: 'vertical' }}
                      placeholder="Write your ad copy here..."
                      value={formData.custom_creative} onChange={e => setFormData({...formData, custom_creative: e.target.value})} 
                    />
                  </div>
                  <div>
                    <label className="label" style={{ fontSize: '0.7rem' }}>Ad Media (Image/Video) *</label>
                    {formData.custom_media_url ? (
                      <div style={{ position: 'relative', borderRadius: 'var(--radius-md)', overflow: 'hidden', border: '1px solid var(--color-border)' }}>
                        {(formData.custom_media_url.endsWith('.mp4') || formData.custom_media_url.endsWith('.webm') || formData.custom_media_url.endsWith('.mov')) ? (
                          <video src={formData.custom_media_url.startsWith('http') ? formData.custom_media_url : `${import.meta.env.VITE_API_URL}${formData.custom_media_url}`} style={{ width: '100%', display: 'block' }} controls autoPlay muted loop />
                        ) : (
                          <img src={formData.custom_media_url.startsWith('http') ? formData.custom_media_url : `${import.meta.env.VITE_API_URL}${formData.custom_media_url}`} alt="Ad Creative" style={{ width: '100%', display: 'block' }} />
                        )}
                        <button 
                          onClick={(e) => { e.preventDefault(); setFormData({...formData, custom_media_url: ''}); }}
                          style={{ position: 'absolute', top: '0.5rem', right: '0.5rem', background: 'rgba(0,0,0,0.6)', color: '#ffffff', border: 'none', borderRadius: '50%', padding: '0.3rem', cursor: 'pointer' }}
                        >
                          <X size={14} />
                        </button>
                      </div>
                    ) : (
                      <div 
                        onDragOver={(e) => e.preventDefault()}
                        onDrop={(e) => { e.preventDefault(); handleMediaUpload(e); }}
                        style={{ border: '2px dashed var(--color-border)', borderRadius: 'var(--radius-md)', padding: '2rem', textAlign: 'center', background: 'var(--color-bg-tertiary)', cursor: 'pointer', position: 'relative' }}
                      >
                        <input type="file" accept="image/*,video/*" onChange={handleMediaUpload} style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', opacity: 0, cursor: 'pointer' }} />
                        {isUploadingMedia ? (
                          <div style={{ color: 'var(--color-text-muted)', fontSize: '0.8rem' }}>Uploading Media...</div>
                        ) : (
                          <>
                            <UploadCloud size={24} color="var(--color-text-muted)" style={{ marginBottom: '0.5rem' }} />
                            <div style={{ fontSize: '0.8rem', color: 'var(--color-text)' }}>Click or Drag & Drop image/video here</div>
                          </>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>

            <div>
              <label className="label" style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                <LinkIcon size={14} /> Website URL (with UTM tracking) *
              </label>
              <input type="url" className="input-field" style={{ width: '100%', padding: '0.6rem', fontSize: '0.75rem' }}
                value={formData.website_url} onChange={e => setFormData({...formData, website_url: e.target.value})} />
            </div>

            <div>
              <label className="label">Call to Action Button</label>
              <select className="input-field" style={{ width: '100%', padding: '0.6rem' }}
                value={formData.call_to_action} onChange={e => setFormData({...formData, call_to_action: e.target.value})}>
                <option value="LEARN_MORE">Get Demo (Learn More)</option>
                <option value="OPEN_LINK">Open Link</option>
                <option value="SIGN_UP">Sign Up</option>
                <option value="SUBSCRIBE">Subscribe</option>
                <option value="APPLY_NOW">Apply Now</option>
                <option value="GET_QUOTE">Get Quote</option>
                <option value="CONTACT_US">Contact Us</option>
                <option value="GET_OFFER">Get Offer</option>
                <option value="SHOP_NOW">Shop Now</option>
                <option value="BOOK_TRAVEL">Book Now</option>
                <option value="ORDER_NOW">Order Now</option>
                <option value="WATCH_MORE">Watch More</option>
                <option value="CALL_NOW">Call Now</option>
                <option value="SEND_MESSAGE">Send Message</option>
                <option value="LISTEN_NOW">Listen Now</option>
              </select>
            </div>
          </div>
        );
      case 4:
        return (
          <div style={{ display: 'grid', gap: '1rem' }}>
            <div style={{ textAlign: 'center', padding: '1rem 0' }}>
              <CheckCircle2 size={40} color="var(--color-primary)" style={{ marginBottom: '0.5rem' }} />
              <h3 style={{ margin: 0 }}>Review & Launch</h3>
              <p style={{ margin: '0.2rem 0 0 0', fontSize: '0.8rem', color: 'var(--color-text-muted)' }}>
                Final check before launching.
              </p>
            </div>
            
            <div style={{ background: 'var(--color-bg-tertiary)', borderRadius: 'var(--radius-md)', border: '1px solid var(--color-border)', overflow: 'hidden' }}>
              {[
                { label: 'Campaign', val: formData.campaign_name },
                { label: 'Objective', val: formData.objective },
                { label: 'Budget', val: `INR ${formData.budget.toFixed(2)} /day` },
                { label: 'Countries', val: formData.countries.join(', ') },
                { label: 'Age', val: `${formData.age_min} - ${formData.age_max}` },
                { label: 'Gender', val: formData.genders.length === 0 ? 'All' : formData.genders[0] === 1 ? 'Male' : 'Female' },
                { label: 'Placements', val: 'Advantage+ (Auto)' },
                { label: 'CTA', val: formData.call_to_action },
              ].map((row, i) => (
                <div key={row.label} style={{ 
                  display: 'flex', justifyContent: 'space-between', padding: '0.75rem 1rem',
                  borderBottom: i !== 7 ? '1px solid var(--color-border)' : 'none',
                  background: i % 2 === 0 ? 'rgba(0,0,0,0.1)' : 'transparent'
                }}>
                  <span style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>{row.label}</span>
                  <span style={{ fontSize: '0.75rem', fontWeight: 600 }}>{row.val}</span>
                </div>
              ))}
            </div>

            <div style={{ padding: '1rem', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-md)', background: 'rgba(0,0,0,0.1)', marginTop: '0.5rem' }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer', fontSize: '0.85rem' }}>
                <input 
                  type="checkbox" 
                  checked={formData.status === 'ACTIVE'}
                  onChange={(e) => setFormData({...formData, status: e.target.checked ? 'ACTIVE' : 'PAUSED'})}
                  style={{ width: '16px', height: '16px' }}
                />
                Launch Immediately (Set status to ACTIVE)
              </label>
              <p style={{ margin: '0.3rem 0 0 0', fontSize: '0.7rem', color: 'var(--color-text-muted)' }}>
                If unchecked, the ad will be created in a PAUSED state for you to review in Ads Manager.
              </p>
            </div>
          </div>
        );
      default:
        return null;
    }
  };
  const pageMeta = {
    CREATE: {
      title: 'Create Campaign',
      subtitle: 'Boost your published posts or launch a new Meta ad campaign from scratch.',
    },
    HISTORY: {
      title: 'Campaign History',
      subtitle: 'Review, manage, and inspect all your launched Meta ad campaigns.',
    },
    PERFORMANCE: {
      title: 'Campaign Performance',
      subtitle: 'Track reach, impressions, clicks, and spend insights across your campaigns.',
    },
  }[activeTab] || {
    title: 'Ad Campaigns',
    subtitle: 'Create Meta ad campaigns, review campaign history, and monitor performance insights.',
  };

  return (
    <SidebarLayout
      title={pageMeta.title}
      subtitle={pageMeta.subtitle}
      headerActions={
        !isWizardOpen ? (
          activeTab === 'CREATE' ? (
            <>
              <button
                className="btn btn-secondary"
                onClick={handleCreateFromScratch}
                style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', padding: '0.45rem 0.85rem', borderRadius: '9px' }}
              >
                <Rocket size={14} /> Create from Scratch
              </button>
              <button
                className="btn btn-secondary"
                onClick={() => fetchPosts(true)}
                disabled={isFetchingPosts}
                style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', padding: '0.45rem 0.85rem', borderRadius: '9px' }}
              >
                <RefreshCw size={14} className={isFetchingPosts ? 'animate-spin' : ''} />
                {isFetchingPosts ? 'Refreshing...' : 'Refresh'}
              </button>
            </>
          ) : activeTab === 'HISTORY' ? (
            <button
              className="btn btn-secondary"
              onClick={() => fetchHistory(true)}
              disabled={isFetchingHistory}
              style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', padding: '0.45rem 0.85rem', borderRadius: '9px' }}
            >
              <RefreshCw size={14} className={isFetchingHistory ? 'animate-spin' : ''} />
              {isFetchingHistory ? 'Refreshing...' : 'Refresh'}
            </button>
          ) : activeTab === 'PERFORMANCE' ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap' }}>
              <div style={{ display: 'inline-flex', background: 'var(--color-bg-tertiary)', border: '1px solid var(--color-border)', borderRadius: '9px', padding: '2px', gap: '2px' }}>
                {[
                  { value: 'Today', label: 'Today' },
                  { value: 'Last 7 Days', label: '7D' },
                  { value: 'Last 30 Days', label: '30D' },
                  { value: 'This Month', label: 'Month' },
                ].map(opt => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setDateRange(opt.value)}
                    style={{
                      border: 'none',
                      borderRadius: '7px',
                      padding: '0.26rem 0.6rem',
                      fontSize: '0.74rem',
                      fontWeight: 600,
                      cursor: 'pointer',
                      background: dateRange === opt.value ? 'var(--color-bg-secondary)' : 'transparent',
                      color: dateRange === opt.value ? 'var(--color-text)' : 'var(--color-text-muted)',
                      boxShadow: dateRange === opt.value ? '0 1px 4px rgba(0,0,0,0.08)' : 'none',
                      transition: 'all 0.15s ease',
                    }}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
              <button
                className="btn btn-secondary"
                onClick={handleSyncAll}
                disabled={isSyncingAll}
                style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', padding: '0.42rem 0.85rem', borderRadius: '9px', height: '34px' }}
              >
                <RefreshCw size={14} className={isSyncingAll ? 'spin' : ''} />
                {isSyncingAll ? 'Syncing...' : 'Sync Data'}
              </button>
            </div>
          ) : null
        ) : null
      }
    >

      {activeTab === 'PERFORMANCE' && !isWizardOpen ? (
        <div style={{ animation: 'fadeIn 0.3s ease' }}>

          {/* Analytics Charts */}
          {(() => {
            const uniqueCampaigns = [];
            const seenIds = new Set();
            history.filter(h => h.meta_ad_id).forEach(item => {
              if (item.meta_campaign_id && !seenIds.has(item.meta_campaign_id)) {
                seenIds.add(item.meta_campaign_id);
                uniqueCampaigns.push(item);
              } else if (!item.meta_campaign_id) {
                uniqueCampaigns.push(item);
              }
            });

            const StatCard = ({ icon: Icon, title, value }) => (
              <div style={{
                padding: '1.1rem 1.25rem',
                display: 'flex',
                flexDirection: 'column',
                gap: '0.85rem',
                background: 'var(--color-bg-secondary)',
                border: '1px solid var(--color-border)',
                borderRadius: '14px',
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: '0.78rem', color: 'var(--color-text-muted)', fontWeight: 500 }}>{title}</span>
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
                    <Icon size={15} />
                  </div>
                </div>
                <div style={{ fontSize: '1.65rem', fontWeight: 700, color: 'var(--color-text)', lineHeight: 1.1, fontVariantNumeric: 'tabular-nums' }}>
                  {value}
                </div>
              </div>
            );

            // Compute overall stats with Date Filter
            const getDateFilter = () => {
              const today = new Date();
              today.setHours(0,0,0,0);
              let start = new Date(today);
              
              if (dateRange === 'Today') {
                // start is today
              } else if (dateRange === 'Last 7 Days') {
                start.setDate(today.getDate() - 7);
              } else if (dateRange === 'Last 30 Days') {
                start.setDate(today.getDate() - 30);
              } else if (dateRange === 'This Month') {
                start.setDate(1);
              } else {
                start.setDate(today.getDate() - 90);
              }
              return start.getTime();
            };
            const filterTime = getDateFilter();
            
            let totalSpend = 0, totalImpressions = 0, totalClicks = 0, totalReach = 0, totalConversions = 0;
            const dailyAggregated = {};

            uniqueCampaigns.forEach(item => {
              const daily = campaignInsights[item.id]?.daily_data || [];
              let campSpend = 0, campImpressions = 0, campClicks = 0, campReach = 0, campConversions = 0;
              
              daily.forEach(day => {
                const dTime = new Date(day.date_start).getTime();
                if (dTime >= filterTime) {
                  const daySpend = parseFloat(day.spend || 0);
                  const dayImp = parseInt(day.impressions || 0);
                  const dayClicks = parseInt(day.clicks || 0);
                  const dayReach = parseInt(day.reach || 0);
                  const dayConv = parseInt(day.conversions || 0);
                  
                  campSpend += daySpend;
                  campImpressions += dayImp;
                  campClicks += dayClicks;
                  campReach += dayReach;
                  campConversions += dayConv;

                  const date = day.date_start;
                  if (!dailyAggregated[date]) dailyAggregated[date] = { date: new Date(date).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }), rawDate: date, Reach: 0, Spend: 0, Clicks: 0, Impressions: 0 };
                  dailyAggregated[date].Reach += dayReach;
                  dailyAggregated[date].Spend += daySpend;
                  dailyAggregated[date].Clicks += dayClicks;
                  dailyAggregated[date].Impressions += dayImp;
                }
              });
              
              totalSpend += campSpend;
              totalImpressions += campImpressions;
              totalClicks += campClicks;
              totalReach += campReach;
              totalConversions += campConversions;
              
              item._filtered = { spend: campSpend, impressions: campImpressions, clicks: campClicks, reach: campReach, conversions: campConversions };
            });

            const avgCtr = totalImpressions > 0 ? (totalClicks / totalImpressions) * 100 : 0;
            const avgCpm = totalImpressions > 0 ? (totalSpend / totalImpressions) * 1000 : 0;
            const avgCpc = totalClicks > 0 ? totalSpend / totalClicks : 0;

            const displayCampaigns = uniqueCampaigns.slice(0, 5);
            const dailyChartData = Object.values(dailyAggregated).sort((a,b) => a.rawDate.localeCompare(b.rawDate));

            const CustomTooltip = ({ active, payload, label }) => {
              if (active && payload && payload.length) {
                return (
                  <div style={{ backgroundColor: 'var(--color-bg)', border: '1px solid var(--color-border)', borderRadius: '8px', padding: '12px', color: 'var(--color-text)', fontSize: '12px', boxShadow: '0 4px 6px rgba(0,0,0,0.3)' }}>
                    <p style={{ margin: '0 0 8px 0', fontWeight: 600, color: 'var(--color-text-muted)' }}>{label}</p>
                    {payload.map((entry, index) => (
                      <div key={index} style={{ color: entry.color, marginBottom: '4px', fontWeight: 500 }}>
                        {entry.name}: {['Spend'].includes(entry.name) ? '₹' : ''}{entry.value.toLocaleString(undefined, { minimumFractionDigits: ['Spend'].includes(entry.name) ? 2 : 0, maximumFractionDigits: 2 })}
                      </div>
                    ))}
                  </div>
                );
              }
              return null;
            };

            return (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', marginBottom: '2rem' }}>
                {/* Overall Stats Cards (2 rows of 4) */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: '0.9rem' }}>
                  <StatCard icon={DollarSign} title="Total Spend" value={`₹${totalSpend.toFixed(2)}`} />
                  <StatCard icon={Eye} title="Impressions" value={totalImpressions.toLocaleString()} />
                  <StatCard icon={Users} title="Reach" value={totalReach.toLocaleString()} />
                  <StatCard icon={MousePointerClick} title="Clicks" value={totalClicks.toLocaleString()} />
                  <StatCard icon={Activity} title="CTR" value={`${avgCtr.toFixed(2)}%`} />
                  <StatCard icon={BarChart2} title="CPM" value={`₹${avgCpm.toFixed(2)}`} />
                  <StatCard icon={Target} title="CPC" value={`₹${avgCpc.toFixed(2)}`} />
                  <StatCard icon={TrendingUp} title="Conversions" value={totalConversions.toLocaleString()} />
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '0.9rem' }}>
                  {/* Chart 1: Spend Over Time */}
                  <div style={{ padding: '1.25rem 1.35rem', background: 'var(--color-bg-secondary)', border: '1px solid var(--color-border)', borderRadius: '14px' }}>
                    <div style={{ marginBottom: '1rem' }}>
                      <h4 style={{ margin: 0, color: 'var(--color-text)', fontSize: '0.95rem', fontWeight: 600 }}>Spend Over Time</h4>
                      <p style={{ margin: '0.15rem 0 0 0', fontSize: '0.74rem', color: 'var(--color-text-muted)' }}>Daily ad spend trend ({dateRange})</p>
                    </div>
                    <div style={{ width: '100%', height: 250 }}>
                      {dailyChartData.length > 0 ? (
                        <ResponsiveContainer>
                          <LineChart data={dailyChartData} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
                            <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" opacity={0.6} vertical={false} />
                            <XAxis dataKey="date" tick={{ fill: 'var(--color-text-muted)', fontSize: 11 }} axisLine={false} tickLine={false} dy={8} />
                            <YAxis tick={{ fill: 'var(--color-text-muted)', fontSize: 11 }} axisLine={false} tickLine={false} />
                            <RechartsTooltip content={<CustomTooltip />} cursor={{ stroke: 'var(--color-border)', strokeWidth: 1 }} />
                            <Line type="monotone" dataKey="Spend" stroke="var(--color-primary)" strokeWidth={2.5} dot={false} activeDot={{ r: 5, fill: 'var(--color-primary)', strokeWidth: 0 }} />
                          </LineChart>
                        </ResponsiveContainer>
                      ) : (
                        <div style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--color-text-muted)', fontSize: '0.82rem' }}>No data for this period</div>
                      )}
                    </div>
                  </div>

                  {/* Chart 2: Impressions vs Clicks */}
                  <div style={{ padding: '1.25rem 1.35rem', background: 'var(--color-bg-secondary)', border: '1px solid var(--color-border)', borderRadius: '14px' }}>
                    <div style={{ marginBottom: '1rem' }}>
                      <h4 style={{ margin: 0, color: 'var(--color-text)', fontSize: '0.95rem', fontWeight: 600 }}>Impressions vs Clicks</h4>
                      <p style={{ margin: '0.15rem 0 0 0', fontSize: '0.74rem', color: 'var(--color-text-muted)' }}>Daily reach &amp; click engagement ({dateRange})</p>
                    </div>
                    <div style={{ width: '100%', height: 250 }}>
                      {dailyChartData.length > 0 ? (
                        <ResponsiveContainer>
                          <LineChart data={dailyChartData} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
                            <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" opacity={0.6} vertical={false} />
                            <XAxis dataKey="date" tick={{ fill: 'var(--color-text-muted)', fontSize: 11 }} axisLine={false} tickLine={false} dy={8} />
                            <YAxis yAxisId="left" tick={{ fill: 'var(--color-text-muted)', fontSize: 11 }} axisLine={false} tickLine={false} />
                            <YAxis yAxisId="right" orientation="right" tick={{ fill: 'var(--color-text-muted)', fontSize: 11 }} axisLine={false} tickLine={false} />
                            <RechartsTooltip content={<CustomTooltip />} cursor={{ stroke: 'var(--color-border)', strokeWidth: 1 }} />
                            <Line yAxisId="left" type="monotone" dataKey="Impressions" stroke="var(--color-primary)" strokeWidth={2.5} dot={false} activeDot={{ r: 5, fill: 'var(--color-primary)', strokeWidth: 0 }} />
                            <Line yAxisId="right" type="monotone" dataKey="Clicks" stroke="var(--color-accent)" strokeWidth={2.5} dot={false} activeDot={{ r: 5, fill: 'var(--color-accent)', strokeWidth: 0 }} />
                          </LineChart>
                        </ResponsiveContainer>
                      ) : (
                        <div style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--color-text-muted)', fontSize: '0.82rem' }}>No data for this period</div>
                      )}
                    </div>
                  </div>
                </div>

                <div style={{ padding: '1.25rem 1.35rem', background: 'var(--color-bg-secondary)', border: '1px solid var(--color-border)', borderRadius: '14px', overflowX: 'auto' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                    <h4 style={{ margin: 0, color: 'var(--color-text)', fontSize: '0.95rem', fontWeight: 600 }}>Campaign Breakdown</h4>
                    <span style={{ fontSize: '0.74rem', color: 'var(--color-text-muted)', padding: '0.22rem 0.65rem', background: 'var(--color-bg-tertiary)', border: '1px solid var(--color-border)', borderRadius: '999px', fontWeight: 600 }}>
                      {uniqueCampaigns.length} campaigns
                    </span>
                  </div>
                  <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.82rem' }}>
                    <thead>
                      <tr style={{ borderBottom: '1px solid var(--color-border)', background: 'var(--color-bg-tertiary)', color: 'var(--color-text-muted)' }}>
                        <th style={{ padding: '0.75rem 0.9rem', fontWeight: 600 }}>Campaign</th>
                        <th style={{ padding: '0.75rem 0.9rem', fontWeight: 600 }}>Date</th>
                        <th style={{ padding: '0.75rem 0.9rem', fontWeight: 600 }}>Impressions</th>
                        <th style={{ padding: '0.75rem 0.9rem', fontWeight: 600 }}>Clicks</th>
                        <th style={{ padding: '0.75rem 0.9rem', fontWeight: 600 }}>Spend</th>
                        <th style={{ padding: '0.75rem 0.9rem', fontWeight: 600 }}>CTR</th>
                        <th style={{ padding: '0.75rem 0.9rem', fontWeight: 600 }}>CPM</th>
                        <th style={{ padding: '0.75rem 0.9rem', fontWeight: 600 }}>CPC</th>
                        <th style={{ padding: '0.75rem 0.9rem', fontWeight: 600 }}>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {uniqueCampaigns.length === 0 ? (
                        <tr><td colSpan="9" style={{ padding: '3rem', textAlign: 'center', color: 'var(--color-text-muted)' }}>No campaign data for this period</td></tr>
                      ) : (
                        uniqueCampaigns.map(item => {
                          const ins = campaignInsights[item.id] || {};
                          const filt = item._filtered || {};
                          const cCtr = filt.impressions > 0 ? (filt.clicks / filt.impressions) * 100 : 0;
                          const cCpm = filt.impressions > 0 ? (filt.spend / filt.impressions) * 1000 : 0;
                          const cCpc = filt.clicks > 0 ? filt.spend / filt.clicks : 0;
                          return (
                            <tr key={item.id} style={{ borderBottom: '1px solid var(--color-border)' }}>
                              <td style={{ padding: '1rem', color: 'var(--color-text)' }}>{item.post_topic || 'Custom Ad'}</td>
                              <td style={{ padding: '1rem', whiteSpace: 'nowrap', color: 'var(--color-text-muted)' }}>{item.created_at ? new Date(item.created_at).toLocaleString('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: true }) : 'N/A'}</td>
                              <td style={{ padding: '1rem' }}>{filt.impressions || '0'}</td>
                              <td style={{ padding: '1rem' }}>{filt.clicks || '0'}</td>
                              <td style={{ padding: '1rem' }}>₹{parseFloat(filt.spend || 0).toFixed(2)}</td>
                              <td style={{ padding: '1rem' }}>{cCtr.toFixed(2)}%</td>
                              <td style={{ padding: '1rem' }}>₹{cCpm.toFixed(2)}</td>
                              <td style={{ padding: '1rem' }}>₹{cCpc.toFixed(2)}</td>
                              <td style={{ padding: '1rem' }}>
                                <span style={{ 
                                  fontSize: '0.7rem', padding: '0.3rem 0.6rem', borderRadius: '4px',
                                  background: (ins._status || item.status) === 'ACTIVE' ? 'rgba(16, 185, 129, 0.1)' : 'rgba(239, 68, 68, 0.1)',
                                  color: (ins._status || item.status) === 'ACTIVE' ? '#10b981' : '#ef4444' 
                                }}>
                                  {ins._status || item.status || 'UNKNOWN'}
                                </span>
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            );
          })()}
        </div>
      ) : activeTab === 'HISTORY' && !isWizardOpen ? (
        <div style={{ animation: 'fadeIn 0.3s ease' }}>
          <div className="glass-panel" style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.85rem' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--color-border)', color: 'var(--color-text-muted)' }}>
                  <th style={{ padding: '1rem' }}>Campaign Info</th>
                  <th style={{ padding: '1rem' }}>Budget</th>
                  <th style={{ padding: '1rem' }}>Meta IDs</th>
                  <th style={{ padding: '1rem' }}>Date & Time</th>
                  <th style={{ padding: '1rem' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {isFetchingHistory ? (
                  <tr><td colSpan="5" style={{ padding: '2rem', textAlign: 'center' }}>Loading history...</td></tr>
                ) : history.length === 0 ? (
                  <tr><td colSpan="5" style={{ padding: '2rem', textAlign: 'center', color: 'var(--color-text-muted)' }}>No campaigns launched yet.</td></tr>
                ) : (
                  history.map(item => {
                    const dateObj = new Date(item.created_at);
                    return (
                      <tr key={item.id} style={{ borderBottom: '1px solid var(--color-border)' }}>
                        <td style={{ padding: '1rem' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.2rem' }}>
                            <div style={{ fontWeight: 600, color: 'var(--color-text)' }}>{item.post_topic || 'Custom Ad'}</div>
                            <span style={{ 
                              fontSize: '0.6rem', padding: '0.1rem 0.4rem', borderRadius: '4px', fontWeight: 600,
                              background: item.campaign_type === 'SCRATCH' ? 'rgba(139, 92, 246, 0.15)' : 'rgba(16, 185, 129, 0.15)',
                              color: item.campaign_type === 'SCRATCH' ? '#8b5cf6' : '#10b981' 
                            }}>
                              {item.campaign_type === 'SCRATCH' ? 'Custom' : 'Boosted'}
                            </span>
                          </div>
                        </td>
                        <td style={{ padding: '1rem', color: 'var(--color-success)', fontWeight: 500 }}>
                          INR {parseFloat(item.budget).toFixed(2)}/day
                        </td>
                        <td style={{ padding: '1rem' }}>
                          <div style={{ fontSize: '0.7rem', color: 'var(--color-text-muted)' }}>
                            Camp: {item.meta_campaign_id}<br/>
                            Ad: {item.meta_ad_id}
                          </div>
                        </td>
                        <td style={{ padding: '1rem', color: 'var(--color-text-muted)', fontSize: '0.8rem' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.2rem', marginBottom: '0.2rem' }}>
                            <Calendar size={12} /> {dateObj.toLocaleDateString()}
                          </div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.2rem', fontSize: '0.7rem' }}>
                            <Clock size={12} /> {dateObj.toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                          </div>
                        </td>
                        <td style={{ padding: '1rem', display: 'flex', gap: '0.5rem' }}>
                          <button 
                            className="btn btn-secondary" 
                            style={{ padding: '0.3rem 0.6rem', fontSize: '0.75rem' }}
                            onClick={() => setViewCampaign(item)}
                          >
                            <Eye size={14} style={{ marginRight: '0.2rem' }} /> View
                          </button>
                          <button 
                            className="btn btn-secondary" 
                            style={{ padding: '0.3rem 0.6rem', fontSize: '0.75rem' }}
                            onClick={() => handleSyncCampaign(item)}
                          >
                            <RefreshCw size={14} style={{ marginRight: '0.2rem' }} /> Sync
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
          
          {/* View Modal */}
          {viewCampaign && (
            <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.5)', zIndex: 100, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <div className="glass-panel" style={{ width: '90%', maxWidth: '500px', maxHeight: '90vh', overflowY: 'auto', padding: '1.5rem', animation: 'fadeIn 0.2s ease', margin: 'auto' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                  <h3 style={{ margin: 0 }}>Campaign Details</h3>
                  <button onClick={() => setViewCampaign(null)} style={{ background: 'none', border: 'none', color: 'var(--color-text)', cursor: 'pointer' }}>
                    <X size={20} />
                  </button>
                </div>
                
                <div style={{ marginBottom: '1rem' }}>
                  <div style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)', marginBottom: '0.2rem' }}>Topic / Name</div>
                  <div style={{ fontWeight: 600 }}>{viewCampaign.post_topic}</div>
                </div>

                {viewCampaign.post_content && (
                  <div style={{ marginBottom: '1rem' }}>
                    <div style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)', marginBottom: '0.2rem' }}>Ad Text / Caption</div>
                    <div style={{ fontSize: '0.85rem', color: 'var(--color-text)', background: 'var(--color-bg-tertiary)', padding: '0.75rem', borderRadius: '6px', whiteSpace: 'pre-wrap' }}>
                      {viewCampaign.post_content}
                    </div>
                  </div>
                )}

                {viewCampaign.post_media_url && (
                  <div style={{ marginBottom: '1rem', borderRadius: '8px', overflow: 'hidden', border: '1px solid var(--color-border)', display: 'flex', justifyContent: 'center', background: 'rgba(0,0,0,0.2)' }}>
                    {(viewCampaign.post_media_url.toLowerCase().endsWith('.mp4') || viewCampaign.post_media_url.toLowerCase().endsWith('.webm') || viewCampaign.post_media_url.toLowerCase().endsWith('.mov')) ? (
                      <video src={viewCampaign.post_media_url.startsWith('http') ? viewCampaign.post_media_url : `${import.meta.env.VITE_API_URL}${viewCampaign.post_media_url}`} style={{ maxWidth: '100%', maxHeight: '400px', display: 'block' }} controls autoPlay muted loop />
                    ) : (
                      <img src={viewCampaign.post_media_url.startsWith('http') ? viewCampaign.post_media_url : `${import.meta.env.VITE_API_URL}${viewCampaign.post_media_url}`} alt="Campaign Media" style={{ maxWidth: '100%', maxHeight: '400px', objectFit: 'contain', display: 'block' }} />
                    )}
                  </div>
                )}

                {viewCampaign.insights && (
                  <div style={{ marginBottom: '1rem', background: 'rgba(59,130,246,0.1)', padding: '1rem', borderRadius: '8px', border: '1px solid rgba(59,130,246,0.2)' }}>
                    <div style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--color-primary)', marginBottom: '0.5rem' }}>Campaign Insights</div>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem', fontSize: '0.8rem' }}>
                      <div><span style={{ color: 'var(--color-text-muted)' }}>Status:</span> <span style={{ fontWeight: 600 }}>{viewCampaign.status || 'N/A'}</span></div>
                      <div><span style={{ color: 'var(--color-text-muted)' }}>Spend:</span> <span style={{ fontWeight: 600 }}>₹{viewCampaign.insights.spend || 0}</span></div>
                      <div><span style={{ color: 'var(--color-text-muted)' }}>Impressions:</span> <span style={{ fontWeight: 600 }}>{viewCampaign.insights.impressions || 0}</span></div>
                      <div><span style={{ color: 'var(--color-text-muted)' }}>Reach:</span> <span style={{ fontWeight: 600 }}>{viewCampaign.insights.reach || 0}</span></div>
                      <div><span style={{ color: 'var(--color-text-muted)' }}>Clicks:</span> <span style={{ fontWeight: 600 }}>{viewCampaign.insights.clicks || 0}</span></div>
                      <div><span style={{ color: 'var(--color-text-muted)' }}>Link Clicks:</span> <span style={{ fontWeight: 600 }}>{viewCampaign.insights.inline_link_clicks || 0}</span></div>
                      <div><span style={{ color: 'var(--color-text-muted)' }}>CPC:</span> <span style={{ fontWeight: 600 }}>₹{parseFloat(viewCampaign.insights.cpc || 0).toFixed(2)}</span></div>
                      <div><span style={{ color: 'var(--color-text-muted)' }}>CPM:</span> <span style={{ fontWeight: 600 }}>₹{parseFloat(viewCampaign.insights.cpm || 0).toFixed(2)}</span></div>
                      <div><span style={{ color: 'var(--color-text-muted)' }}>CPP:</span> <span style={{ fontWeight: 600 }}>₹{parseFloat(viewCampaign.insights.cpp || 0).toFixed(2)}</span></div>
                      <div><span style={{ color: 'var(--color-text-muted)' }}>CTR:</span> <span style={{ fontWeight: 600 }}>{viewCampaign.insights.ctr ? (parseFloat(viewCampaign.insights.ctr)*100).toFixed(2)+'%' : '0%'}</span></div>
                      <div><span style={{ color: 'var(--color-text-muted)' }}>Frequency:</span> <span style={{ fontWeight: 600 }}>{viewCampaign.insights.frequency ? parseFloat(viewCampaign.insights.frequency).toFixed(2) : 0}</span></div>
                      <div><span style={{ color: 'var(--color-text-muted)' }}>Post Engagements:</span> <span style={{ fontWeight: 600 }}>{viewCampaign.insights.inline_post_engagement || 0}</span></div>
                      <div><span style={{ color: 'var(--color-text-muted)' }}>Cost / Link Click:</span> <span style={{ fontWeight: 600 }}>₹{parseFloat(viewCampaign.insights.cost_per_inline_link_click || 0).toFixed(2)}</span></div>
                      <div><span style={{ color: 'var(--color-text-muted)' }}>Cost / Engagement:</span> <span style={{ fontWeight: 600 }}>₹{parseFloat(viewCampaign.insights.cost_per_inline_post_engagement || 0).toFixed(2)}</span></div>
                      <div><span style={{ color: 'var(--color-text-muted)' }}>Quality Rank:</span> <span style={{ fontWeight: 600, textTransform: 'capitalize' }}>{(viewCampaign.insights.quality_ranking || 'N/A').replace(/_/g, ' ')}</span></div>
                      <div><span style={{ color: 'var(--color-text-muted)' }}>Engagement Rank:</span> <span style={{ fontWeight: 600, textTransform: 'capitalize' }}>{(viewCampaign.insights.engagement_rate_ranking || 'N/A').replace(/_/g, ' ')}</span></div>
                      <div><span style={{ color: 'var(--color-text-muted)' }}>Conversion Rank:</span> <span style={{ fontWeight: 600, textTransform: 'capitalize' }}>{(viewCampaign.insights.conversion_rate_ranking || 'N/A').replace(/_/g, ' ')}</span></div>
                      {viewCampaign.raw_details?.updated_time && (
                        <div><span style={{ color: 'var(--color-text-muted)' }}>Last Updated:</span> <span style={{ fontWeight: 600 }}>{new Date(viewCampaign.raw_details.updated_time).toLocaleString('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: true })}</span></div>
                      )}
                    </div>
                  </div>
                )}
                
                {viewCampaign.adset_details && Object.keys(viewCampaign.adset_details).length > 0 && (
                  <div style={{ marginBottom: '1rem', background: 'var(--color-bg-tertiary)', padding: '1rem', borderRadius: '8px', border: '1px solid var(--color-border)' }}>
                    <div style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--color-text)', marginBottom: '0.5rem' }}>Adset Schedule & Budget</div>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem', fontSize: '0.8rem' }}>
                      {viewCampaign.adset_details.daily_budget && (
                        <div><span style={{ color: 'var(--color-text-muted)' }}>Daily Budget:</span> <span style={{ fontWeight: 600 }}>₹{(parseInt(viewCampaign.adset_details.daily_budget) / 100).toFixed(2)}</span></div>
                      )}
                      {viewCampaign.adset_details.lifetime_budget && (
                        <div><span style={{ color: 'var(--color-text-muted)' }}>Lifetime Budget:</span> <span style={{ fontWeight: 600 }}>₹{(parseInt(viewCampaign.adset_details.lifetime_budget) / 100).toFixed(2)}</span></div>
                      )}
                      {viewCampaign.adset_details.start_time && (
                        <div><span style={{ color: 'var(--color-text-muted)' }}>Start Time:</span> <span style={{ fontWeight: 600 }}>{new Date(viewCampaign.adset_details.start_time).toLocaleDateString()}</span></div>
                      )}
                      {viewCampaign.adset_details.end_time && (
                        <div><span style={{ color: 'var(--color-text-muted)' }}>End Time:</span> <span style={{ fontWeight: 600 }}>{new Date(viewCampaign.adset_details.end_time).toLocaleDateString()}</span></div>
                      )}
                      {viewCampaign.adset_details.bid_strategy && (
                        <div><span style={{ color: 'var(--color-text-muted)' }}>Bid Strategy:</span> <span style={{ fontWeight: 600, textTransform: 'capitalize' }}>{viewCampaign.adset_details.bid_strategy.replace(/_/g, ' ')}</span></div>
                      )}
                    </div>
                  </div>
                )}
                
                <button className="btn btn-primary" style={{ width: '100%', justifyContent: 'center' }} onClick={() => setViewCampaign(null)}>Close</button>
              </div>
            </div>
          )}
        </div>
      ) : !isWizardOpen ? (
        <>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '1rem', animation: 'fadeIn 0.3s ease' }}>
            {isFetchingPosts ? (
              [1,2,3].map(i => <div key={i} className="glass-panel" style={{ height: '150px' }}><Skeleton type="text" width="100%" height="100%" /></div>)
            ) : posts.length === 0 ? (
              <div style={{ gridColumn: '1 / -1', padding: '3rem', textAlign: 'center', color: 'var(--color-text-muted)' }}>
                No published posts available to boost. Go to Content Studio to publish a post first!
              </div>
            ) : (
              posts.map(post => {
                const mediaSrc = post.media_url 
                  ? (post.media_url.startsWith('http') ? post.media_url : `${import.meta.env.VITE_API_URL}${post.media_url}`)
                  : (post.media_urls && post.media_urls.length > 0 ? (post.media_urls[0].startsWith('http') ? post.media_urls[0] : `${import.meta.env.VITE_API_URL}${post.media_urls[0]}`) : null);
                const isVideo = mediaSrc && mediaSrc.match(/\.(mp4|webm|ogg|mov)$/i);

                return (
                  <div key={post.id} className="glass-panel" style={{ display: 'flex', flexDirection: 'column', overflow: 'hidden', padding: 0 }}>
                    {mediaSrc && (
                      <div style={{ width: '100%', height: '180px', background: 'rgba(0,0,0,0.2)', overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        {isVideo ? (
                          <video src={mediaSrc} style={{ width: '100%', height: '100%', objectFit: 'cover' }} muted />
                        ) : (
                          <img src={mediaSrc} alt="Post Media" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                        )}
                      </div>
                    )}
                    <div style={{ padding: '1rem', display: 'flex', flexDirection: 'column', flex: 1 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.75rem' }}>
                        <span style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--color-primary)' }}>
                          {post.topic && post.topic.trim() ? post.topic : (
                            post.generated_content ? (
                              post.generated_content.split('\n')[0].replace(/^[#* \-_]+/, '').slice(0, 45) + (post.generated_content.split('\n')[0].length > 45 ? '...' : '')
                            ) : 'Social Post'
                          )}
                        </span>
                        <span style={{ fontSize: '0.65rem', color: 'var(--color-text-muted)' }}>
                           {post.created_at ? new Date(post.created_at).toLocaleDateString() : ''}
                        </span>
                      </div>
                      <p style={{ fontSize: '0.8rem', color: 'var(--color-text)', margin: '0 0 1rem 0', flex: 1, display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                        {post.generated_content}
                      </p>
                      <button className="btn btn-primary" style={{ width: '100%', justifyContent: 'center' }} onClick={() => handleBoostClick(post)}>
                        <Rocket size={14} /> Boost Post
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </>
      ) : (
        <div style={{ maxWidth: '700px', margin: '0 auto', animation: 'fadeIn 0.3s ease' }}>
          
          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '2rem' }}>
            <button className="btn btn-secondary" onClick={() => setIsWizardOpen(false)} style={{ padding: '0.4rem 0.8rem' }}>&larr; Back</button>
            <h2 style={{ margin: 0 }}>Create Campaign</h2>
            <span style={{ background: 'var(--color-border)', padding: '0.2rem 0.5rem', borderRadius: '4px', fontSize: '0.65rem', fontWeight: 600, color: 'var(--color-text-muted)' }}>FREE</span>
          </div>

          <div className="glass-panel" style={{ padding: '2rem' }}>
            <Stepper currentStep={currentStep} steps={steps} />
            
            <div style={{ minHeight: '300px', marginBottom: '2rem' }}>
              {renderWizardContent()}
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: '1px solid var(--color-border)', paddingTop: '1.5rem' }}>
              <button 
                className="btn btn-secondary" 
                onClick={() => setCurrentStep(prev => prev - 1)}
                style={{ visibility: currentStep === 1 ? 'hidden' : 'visible' }}
              >
                &larr; Previous
              </button>
              
              {currentStep < 4 ? (
                <button className="btn btn-primary" onClick={() => setCurrentStep(prev => prev + 1)}>
                  Next &rarr;
                </button>
              ) : (
                <button className="btn btn-primary" onClick={handleLaunchCampaign}>
                  <Rocket size={14} /> Launch Campaign
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </SidebarLayout>
  );
};

export default AdCampaigns;

