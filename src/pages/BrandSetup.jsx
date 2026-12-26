import React, { useState, useEffect } from 'react';
import SidebarLayout from '../components/SidebarLayout';
import { Type, Users, Save, Upload, ChevronRight, ChevronLeft, Check, X, Building, Globe, FileText } from 'lucide-react';
import { useLoader } from '../context/LoaderContext';
import { useToast } from '../context/ToastContext';
import { useNavigate } from 'react-router-dom';

const MultiTagInput = ({ options, value, onChange }) => {
  const [inputValue, setInputValue] = React.useState('');
  const selectedTags = value ? value.split(',').map(s => s.trim()).filter(Boolean) : [];

  const toggleTag = (tag) => {
    let newTags;
    if (selectedTags.includes(tag)) {
      newTags = selectedTags.filter(t => t !== tag);
    } else {
      newTags = [...selectedTags, tag];
    }
    onChange(newTags.join(', '));
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      const val = inputValue.trim();
      if (val && !selectedTags.includes(val)) {
        onChange([...selectedTags, val].join(', '));
      }
      setInputValue('');
    }
  };

  const allTags = Array.from(new Set([...options, ...selectedTags]));

  return (
    <div style={{ marginTop: '0.4rem' }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '0.5rem' }}>
        {allTags.map(tag => {
          const isSelected = selectedTags.includes(tag);
          return (
            <span 
              key={tag} 
              onClick={() => toggleTag(tag)}
              style={{
                fontSize: '0.75rem', padding: '0.3rem 0.8rem', display: 'inline-flex', alignItems: 'center', gap: '0.2rem',
                background: isSelected ? 'rgba(59,130,246,0.15)' : 'var(--color-bg-tertiary)',
                border: `1px solid ${isSelected ? 'var(--color-primary)' : 'var(--color-border)'}`,
                borderRadius: '1.5rem', cursor: 'pointer', transition: 'all 0.15s',
                color: isSelected ? 'var(--color-primary)' : 'var(--color-text-muted)',
                fontWeight: isSelected ? 600 : 400
              }}
              onMouseOver={(e) => {
                if (!isSelected) {
                  e.currentTarget.style.borderColor = 'var(--color-primary)';
                  e.currentTarget.style.color = 'var(--color-primary)';
                }
              }}
              onMouseOut={(e) => {
                if (!isSelected) {
                  e.currentTarget.style.borderColor = 'var(--color-border)';
                  e.currentTarget.style.color = 'var(--color-text-muted)';
                }
              }}
            >
              {isSelected ? <Check size={12}/> : '+' } {tag}
            </span>
          );
        })}
      </div>
      <input 
        type="text" 
        className="input-field"
        placeholder="Type custom option & press Enter..." 
        value={inputValue}
        onChange={e => setInputValue(e.target.value)}
        onKeyDown={handleKeyDown}
        style={{ fontSize: '0.75rem', padding: '0.4rem 0.6rem', width: '100%', background: 'var(--color-bg-tertiary)' }}
      />
    </div>
  );
};

const BrandSetup = () => {
  const [tone, setTone] = useState(() => sessionStorage.getItem('bs_tone') || '');
  const [audience, setAudience] = useState(() => sessionStorage.getItem('bs_audience') || '');
  const [guidelines, setGuidelines] = useState(() => sessionStorage.getItem('bs_guidelines') || '');
  const [websiteUrl, setWebsiteUrl] = useState(() => sessionStorage.getItem('bs_websiteUrl') || '');
  const [companyDescription, setCompanyDescription] = useState(() => sessionStorage.getItem('bs_companyDescription') || '');
  const [category, setCategory] = useState(() => sessionStorage.getItem('bs_category') || 'Product');
  const [fbObjective, setFbObjective] = useState(() => sessionStorage.getItem('bs_fbObjective') || 'Awareness');
  const [instaObjective, setInstaObjective] = useState(() => sessionStorage.getItem('bs_instaObjective') || 'Brand Awareness');
  const [topic, setTopic] = useState(() => sessionStorage.getItem('bs_topic') || '');
  const [assets, setAssets] = useState([]);
  const logoInputRef = React.useRef(null);
  const docInputRef = React.useRef(null);
  
  const { showLoader, hideLoader } = useLoader();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const handleCheckboxChange = (setter, key, currentValue, optionValue) => {
    let array = currentValue ? currentValue.split(',').map(s => s.trim()).filter(Boolean) : [];
    if (array.includes(optionValue)) {
      array = array.filter(v => v !== optionValue);
    } else {
      array.push(optionValue);
    }
    const newValue = array.join(', ');
    setter(newValue);
    sessionStorage.setItem(key, newValue);
    sessionStorage.setItem('bs_has_edits', 'true');
  };

  const handleTagChange = (setter, key) => (newValue) => {
    setter(newValue);
    sessionStorage.setItem(key, newValue);
    sessionStorage.setItem('bs_has_edits', 'true');
  };

  const handleChange = (setter, key) => (e) => {
    setter(e.target.value);
    sessionStorage.setItem(key, e.target.value);
    sessionStorage.setItem('bs_has_edits', 'true');
  };

  const handleIndividualSave = async (field, value) => {
    try {
      const response = await fetch(`${import.meta.env.VITE_API_URL}/api/knowledge-base/`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('jwt_token')}`
        },
        body: JSON.stringify({ [field]: value })
      });
      if (response.ok) {
        showToast('Saved!', 'success');
      } else {
        showToast('Failed to save', 'error');
      }
    } catch (error) {
      showToast('Network error.', 'error');
    }
  };

  const handleIndividualAssetSave = async (targetType) => {
    const newAssets = assets.filter(a => a.isNew && (a.explicit_type === targetType || (!a.explicit_type && a.asset_type === targetType)));
    if (newAssets.length === 0) {
      showToast('No new files to save', 'info');
      return;
    }
    
    showLoader(`Uploading ${targetType === 'LOGO' ? 'Logo' : 'Documents'}...`);
    try {
      const uploadPromises = newAssets.map((asset) => {
        const file = asset.fileObj;
        const formData = new FormData();
        formData.append('file', file);
        formData.append('name', file.name);
        
        let assetType = asset.explicit_type || 'DOCUMENT';
        if (!asset.explicit_type && file.type.startsWith('image/')) {
          assetType = file.name.toLowerCase().includes('logo') ? 'LOGO' : 'IMAGE';
        }
        formData.append('asset_type', assetType);

        return fetch(`${import.meta.env.VITE_API_URL}/api/assets/`, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${localStorage.getItem('jwt_token')}`
          },
          body: formData
        });
      });

      await Promise.all(uploadPromises);
      showToast('Files uploaded successfully!', 'success');
      fetchAssets();
    } catch (error) {
      showToast('Upload failed.', 'error');
    } finally {
      hideLoader();
    }
  };

  useEffect(() => {
    const loadBrandData = async () => {
      const isCached = sessionStorage.getItem('bs_loaded') === 'true';
      if (!isCached) showLoader('Loading Brand Profile...');
      try {
        await Promise.allSettled([fetchProfile(), fetchAssets()]);
        sessionStorage.setItem('bs_loaded', 'true');
      } finally {
        if (!isCached) hideLoader();
      }
    };
    loadBrandData();
  }, []);

  const fetchAssets = async () => {
    try {
      const response = await fetch(`${import.meta.env.VITE_API_URL}/api/assets/`, {
        headers: { 'Authorization': `Bearer ${localStorage.getItem('jwt_token')}` }
      });
      if (response.ok) {
        const data = await response.json();
        const results = data.results || data;
        const existingAssets = results.map(item => ({
          isNew: false,
          id: item.id,
          name: item.name || 'Uploaded File',
          url: item.file,
          asset_type: item.asset_type || 'DOCUMENT'
        }));
        setAssets(prev => {
          const newFiles = prev.filter(a => a.isNew);
          return [...existingAssets, ...newFiles];
        });
      }
    } catch (error) {
      console.error('Failed to load assets', error);
    }
  };

  const fetchProfile = async () => {
    try {
      const response = await fetch(`${import.meta.env.VITE_API_URL}/api/knowledge-base/`, {
        headers: { 'Authorization': `Bearer ${localStorage.getItem('jwt_token')}` }
      });
      if (response.ok) {
        const raw = await response.json();
        const data = Array.isArray(raw) ? (raw[0] || {}) : (raw?.results?.[0] || raw?.data || raw || {});
        const hasLocalEdits = sessionStorage.getItem('bs_has_edits') === 'true';
        const pick = (key, apiVal, fallback = '') => {
          const local = sessionStorage.getItem(key);
          if (hasLocalEdits && local) return local;
          const resolved = apiVal || local || fallback;
          if (resolved) sessionStorage.setItem(key, resolved);
          return resolved;
        };

        setTone(pick('bs_tone', data.tone_of_voice));
        setAudience(pick('bs_audience', data.target_audience));
        setGuidelines(pick('bs_guidelines', data.brand_guidelines));
        setWebsiteUrl(pick('bs_websiteUrl', data.website_url));
        setCompanyDescription(pick('bs_companyDescription', data.company_description));
        setTopic(pick('bs_topic', data.topics));
        setCategory(pick('bs_category', data.default_category, 'Product'));
        setFbObjective(pick('bs_fbObjective', data.default_fb_objective, 'Awareness'));
        setInstaObjective(pick('bs_instaObjective', data.default_insta_objective, 'Brand Awareness'));
      }
    } catch (error) {
      console.error('Failed to load brand profile', error);
    }
  };

  const handleSave = async () => {
    showLoader('Saving Brand Profile...');
    try {
      // 1. Save Knowledge Base texts
      const response = await fetch(`${import.meta.env.VITE_API_URL}/api/knowledge-base/`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('jwt_token')}`
        },
        body: JSON.stringify({
          topics: topic,
          tone_of_voice: tone,
          target_audience: audience,
          brand_guidelines: guidelines,
          website_url: websiteUrl,
          company_description: companyDescription,
          default_category: category,
          default_fb_objective: fbObjective,
          default_insta_objective: instaObjective
        })
      });

      if (!response.ok) {
        hideLoader();
        showToast('Failed to save profile.', 'error');
        return;
      }

      // 2. Upload brand assets
      const newAssets = assets.filter(a => a.isNew);
      if (newAssets.length > 0) {
        showLoader('Uploading assets...');
        const uploadPromises = newAssets.map((asset) => {
          const file = asset.fileObj;
          const formData = new FormData();
          formData.append('file', file);
          formData.append('name', file.name);
          
          let assetType = asset.explicit_type || 'DOCUMENT';
          if (!asset.explicit_type && file.type.startsWith('image/')) {
            assetType = file.name.toLowerCase().includes('logo') ? 'LOGO' : 'IMAGE';
          }
          formData.append('asset_type', assetType);

          return fetch(`${import.meta.env.VITE_API_URL}/api/assets/`, {
            method: 'POST',
            headers: {
              'Authorization': `Bearer ${localStorage.getItem('jwt_token')}`
            },
            body: formData
          });
        });

        await Promise.all(uploadPromises);
        setAssets(prev => prev.filter(a => !a.isNew));
        // Refresh assets from backend to get IDs and proper URLs
        fetchAssets();
      }

      hideLoader();
      sessionStorage.removeItem('bs_has_edits');
      showToast('Brand Knowledge Base updated!', 'success');
    } catch (error) {
      console.error(error);
      hideLoader();
      showToast('Network error.', 'error');
    }
  };

  const handleFileChange = (e, targetType) => {
    if (e.target.files && e.target.files.length > 0) {
      const newFiles = Array.from(e.target.files).map(f => ({
        isNew: true, fileObj: f, name: f.name, type: f.type, explicit_type: targetType
      }));
      setAssets(prev => [...prev, ...newFiles]);
    }
  };

  const handleDrop = (e, targetType) => {
    e.preventDefault();
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      const newFiles = Array.from(e.dataTransfer.files).map(f => ({
        isNew: true, fileObj: f, name: f.name, type: f.type, explicit_type: targetType
      }));
      setAssets(prev => [...prev, ...newFiles]);
    }
  };

  const handleDeleteAsset = async (e, idx, asset) => {
    e.stopPropagation();
    if (asset.isNew) {
      setAssets(prev => prev.filter((_, i) => i !== idx));
    } else {
      try {
        const res = await fetch(`${import.meta.env.VITE_API_URL}/api/assets/${asset.id}/`, {
          method: 'DELETE',
          headers: { 'Authorization': `Bearer ${localStorage.getItem('jwt_token')}` }
        });
        if (res.ok) {
          setAssets(prev => prev.filter((_, i) => i !== idx));
          showToast('Asset removed', 'success');
        } else {
          showToast('Failed to remove asset', 'error');
        }
      } catch (err) {
        showToast('Network error', 'error');
      }
    }
  };

  const handleDragOver = (e) => {
    e.preventDefault();
  };
  
  return (
    <SidebarLayout
      title="Brand Knowledge Base"
      subtitle="Define your brand voice, target audience, objectives, and reference assets."
      headerActions={
        <button
          className="btn btn-primary"
          onClick={handleSave}
          style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', padding: '0.48rem 1.05rem', borderRadius: '9px' }}
        >
          <Save size={15} /> Save Profile
        </button>
      }
    >
      <div className="fade-in" style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: '1.15rem' }}>

        {/* AI Prompt Engine - Topic Selection */}
        <div style={{
          padding: '1.25rem 1.4rem',
          borderRadius: '14px',
          background: 'var(--color-bg-secondary)',
          border: '1px solid var(--color-border)',
          display: 'flex',
          flexDirection: 'column',
          gap: '0.85rem',
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
              <div style={{ width: '32px', height: '32px', borderRadius: '9px', background: 'var(--color-bg-tertiary)', border: '1px solid var(--color-border)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--color-primary)' }}>
                <Type size={16} />
              </div>
              <div>
                <h3 style={{ margin: 0, fontSize: '0.96rem', fontWeight: 600, color: 'var(--color-text)' }}>
                  AI Prompt Engine — Topic Selection
                </h3>
                <p style={{ margin: '0.1rem 0 0 0', fontSize: '0.76rem', color: 'var(--color-text-muted)' }}>
                  Select quick prompts or type a custom topic, then launch Content Studio.
                </p>
              </div>
            </div>

            <button
              className="btn btn-primary"
              style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', padding: '0.48rem 1rem', borderRadius: '9px' }}
              onClick={() => {
                if (!topic || !topic.trim()) {
                  showToast('Please select or enter a topic above before proceeding to Content Studio.', 'info');
                  return;
                }
                sessionStorage.setItem('bs_topic', topic);
                navigate('/studio', { state: { topic } });
              }}
            >
              Start Generating &rarr;
            </button>
          </div>

          <MultiTagInput
            options={['Product Launch', 'Hiring Post', 'Tips & Tricks', 'MSME', 'AI Agents', 'Client Testimonial', 'Behind the Scenes', 'Holiday Greetings', 'Industry News', 'Special Offer', 'Company Milestone', 'Event Announcement', 'Educational Post']}
            value={topic}
            onChange={(val) => {
              setTopic(val);
              sessionStorage.setItem('bs_topic', val);
              sessionStorage.setItem('bs_has_edits', 'true');
            }}
          />
        </div>

        {/* 2-Column Bento Grid Layout:
            Row 1: Company Details | Voice & Audience
            Row 2: Brand Guidelines | Global Post Settings
            Row 3: Company Logo | Brand Documents */}
        <div className="bs-two-col-grid" style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
          gap: '1rem',
          alignItems: 'stretch'
        }}>

          {/* Card 1: Company Details */}
          <div style={{ padding: '1.25rem 1.4rem', borderRadius: '14px', background: 'var(--color-bg-secondary)', border: '1px solid var(--color-border)', display: 'flex', flexDirection: 'column', gap: '1rem', height: '100%' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', borderBottom: '1px solid var(--color-border)', paddingBottom: '0.7rem' }}>
              <div style={{ width: '30px', height: '30px', borderRadius: '8px', background: 'var(--color-bg-tertiary)', border: '1px solid var(--color-border)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--color-primary)' }}>
                <Building size={15} />
              </div>
              <h3 style={{ margin: 0, fontSize: '0.95rem', fontWeight: 600, color: 'var(--color-text)' }}>Company Details</h3>
            </div>
            
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <label className="label" style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', margin: 0 }}>
                  <Globe size={14} /> Website URL
                </label>
                
              </div>
              <input 
                type="url" className="input-field" 
                placeholder="https://www.jms-technova.com" 
                value={websiteUrl} onChange={handleChange(setWebsiteUrl, 'bs_websiteUrl')}
                style={{ marginTop: '0.4rem' }}
              />
            </div>
            
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <label className="label" style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', margin: 0 }}>
                  Company Description
                </label>
                
              </div>
              <textarea 
                className="input-field" rows="6" 
                placeholder="e.g., JMS TechNova Delivers AI-powered Business Solutions..."
                value={companyDescription} onChange={handleChange(setCompanyDescription, 'bs_companyDescription')}
                style={{ resize: 'vertical', flex: 1, marginTop: '0.4rem' }}
              />
            </div>
          </div>

          {/* Card 2: Voice & Audience */}
          <div style={{ padding: '1.25rem 1.4rem', borderRadius: '14px', background: 'var(--color-bg-secondary)', border: '1px solid var(--color-border)', display: 'flex', flexDirection: 'column', gap: '1rem', height: '100%' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', borderBottom: '1px solid var(--color-border)', paddingBottom: '0.7rem' }}>
              <div style={{ width: '30px', height: '30px', borderRadius: '8px', background: 'var(--color-bg-tertiary)', border: '1px solid var(--color-border)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--color-primary)' }}>
                <Users size={15} />
              </div>
              <h3 style={{ margin: 0, fontSize: '0.95rem', fontWeight: 600, color: 'var(--color-text)' }}>Voice &amp; Audience</h3>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <label className="label" style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', margin: 0 }}>
                  Target Audience
                </label>
                
              </div>
              <textarea 
                className="input-field" rows="3" 
                placeholder="e.g., B2B SaaS founders, tech enthusiasts..." 
                value={audience} onChange={handleChange(setAudience, 'bs_audience')}
                style={{ resize: 'vertical', marginTop: '0.4rem' }}
              />
            </div>

            <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <label className="label" style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', margin: 0 }}>
                  <Type size={14} /> Tone & Personality
                </label>
                
              </div>
              <textarea 
                className="input-field" rows="6" 
                placeholder="e.g., Professional, innovative, and authoritative..."
                value={tone} onChange={handleChange(setTone, 'bs_tone')}
                style={{ resize: 'vertical', flex: 1, marginTop: '0.4rem' }}
              />
            </div>
          </div>

          {/* Card 3: Guidelines */}
          <div style={{ padding: '1.25rem 1.4rem', borderRadius: '14px', background: 'var(--color-bg-secondary)', border: '1px solid var(--color-border)', display: 'flex', flexDirection: 'column', gap: '1rem', height: '100%' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', borderBottom: '1px solid var(--color-border)', paddingBottom: '0.7rem' }}>
              <div style={{ width: '30px', height: '30px', borderRadius: '8px', background: 'var(--color-bg-tertiary)', border: '1px solid var(--color-border)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--color-primary)' }}>
                <Check size={15} />
              </div>
              <h3 style={{ margin: 0, fontSize: '0.95rem', fontWeight: 600, color: 'var(--color-text)' }}>Brand Guidelines</h3>
            </div>
            
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <label className="label" style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', margin: 0 }}>
                  Rules & Taglines
                </label>
                
              </div>
              <textarea 
                className="input-field" 
                placeholder="e.g., Never use slang. Always mention our #Tagline at the end. Avoid mentioning competitors."
                value={guidelines} onChange={handleChange(setGuidelines, 'bs_guidelines')}
                style={{ resize: 'vertical', flex: 1, minHeight: '140px', marginTop: '0.4rem' }}
              />
            </div>
          </div>

          {/* Card 4 (Row 2 Right): Global Post Settings */}
          <div style={{ padding: '1.25rem 1.4rem', borderRadius: '14px', background: 'var(--color-bg-secondary)', border: '1px solid var(--color-border)', display: 'flex', flexDirection: 'column', gap: '1rem', height: '100%' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', borderBottom: '1px solid var(--color-border)', paddingBottom: '0.7rem' }}>
              <div style={{ width: '30px', height: '30px', borderRadius: '8px', background: 'var(--color-bg-tertiary)', border: '1px solid var(--color-border)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--color-primary)' }}>
                <Check size={15} />
              </div>
              <h3 style={{ margin: 0, fontSize: '0.95rem', fontWeight: 600, color: 'var(--color-text)' }}>Global Post Settings</h3>
            </div>
            
            <div>
              <label className="label" style={{ margin: 0 }}>Default Category</label>
              <MultiTagInput 
                options={['Product', 'Service', 'Event', 'Offer', 'Educational']} 
                value={category} 
                onChange={handleTagChange(setCategory, 'bs_category')} 
              />
            </div>

            <div>
              <label className="label" style={{ margin: 0 }}>Facebook Default Objective</label>
              <MultiTagInput 
                options={['Awareness', 'Engagement', 'Traffic', 'Leads', 'Sales']} 
                value={fbObjective} 
                onChange={handleTagChange(setFbObjective, 'bs_fbObjective')} 
              />
            </div>

            <div>
              <label className="label" style={{ margin: 0 }}>Instagram Default Objective</label>
              <MultiTagInput 
                options={['Brand Awareness', 'Reach', 'Engagement', 'Conversions']} 
                value={instaObjective} 
                onChange={handleTagChange(setInstaObjective, 'bs_instaObjective')} 
              />
            </div>
          </div>

          {/* Card 5 (Row 3 Left): Company Logo */}
          {(() => {
            const logoAssets = assets.filter(a => a.explicit_type === 'LOGO' || a.asset_type === 'LOGO');
            return (
              <div style={{ padding: '1.25rem 1.4rem', borderRadius: '14px', background: 'var(--color-bg-secondary)', border: '1px solid var(--color-border)', display: 'flex', flexDirection: 'column', gap: '1rem', height: '100%' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--color-border)', paddingBottom: '0.7rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                    <div style={{ width: '30px', height: '30px', borderRadius: '8px', background: 'var(--color-bg-tertiary)', border: '1px solid var(--color-border)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--color-primary)' }}>
                      <Upload size={15} />
                    </div>
                    <h3 style={{ margin: 0, fontSize: '0.95rem', fontWeight: 600, color: 'var(--color-text)' }}>Company Logo</h3>
                  </div>
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => logoInputRef.current?.click()}
                    style={{ padding: '0.32rem 0.7rem', fontSize: '0.76rem', display: 'flex', alignItems: 'center', gap: '0.35rem' }}
                  >
                    <Upload size={13} /> {logoAssets.length > 0 ? 'Add / Replace' : 'Upload'}
                  </button>
                </div>

                <input
                  type="file" accept="image/*" ref={logoInputRef} style={{ display: 'none' }} onChange={(e) => handleFileChange(e, 'LOGO')}
                />

                <div
                  style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center' }}
                  onDragOver={handleDragOver}
                  onDrop={(e) => handleDrop(e, 'LOGO')}
                >
                  {logoAssets.length > 0 ? (
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.85rem', alignItems: 'center' }}>
                      {logoAssets.map((asset, idx) => {
                        const previewUrl = asset.isNew
                          ? URL.createObjectURL(asset.fileObj)
                          : (asset.url.startsWith('http') ? asset.url : `${import.meta.env.VITE_API_URL}${asset.url}`);
                        return (
                          <div key={idx} style={{
                            position: 'relative',
                            border: '1px solid var(--color-border)',
                            borderRadius: '12px',
                            overflow: 'hidden',
                            width: '120px',
                            height: '120px',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            background: 'var(--color-bg-tertiary)',
                            padding: '0.5rem',
                          }}>
                            <img src={previewUrl} alt={asset.name} style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain' }} />
                            <button
                              type="button"
                              onClick={(e) => handleDeleteAsset(e, assets.indexOf(asset), asset)}
                              title="Remove Logo"
                              style={{
                                position: 'absolute', top: '6px', right: '6px', background: 'rgba(0,0,0,0.65)', color: '#ffffff',
                                border: 'none', borderRadius: '50%', width: '22px', height: '22px', display: 'flex',
                                alignItems: 'center', justifyContent: 'center', cursor: 'pointer', padding: 0
                              }}
                            ><X size={12} /></button>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <div
                      style={{
                        border: '1px dashed var(--color-border)', borderRadius: '10px',
                        padding: '1.75rem 1.25rem', textAlign: 'center', cursor: 'pointer',
                        display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
                        transition: 'all var(--transition-fast)', flex: 1, minHeight: '110px'
                      }}
                      onMouseOver={(e) => e.currentTarget.style.borderColor = 'var(--color-primary)'}
                      onMouseOut={(e) => e.currentTarget.style.borderColor = 'var(--color-border)'}
                      onClick={() => logoInputRef.current?.click()}
                    >
                      <Upload size={22} color="var(--color-text-muted)" style={{ marginBottom: '0.5rem' }} />
                      <p style={{ margin: 0, fontWeight: 500, color: 'var(--color-text)' }}>Click or drag logo here</p>
                      <p style={{ margin: '0.2rem 0 0 0', fontSize: '0.76rem', color: 'var(--color-text-muted)' }}>PNG, JPG, SVG</p>
                    </div>
                  )}
                </div>
              </div>
            );
          })()}

          {/* Card 6 (Row 3 Right): Brand Documents */}
          {(() => {
            const docAssets = assets.filter(a => a.explicit_type === 'DOCUMENT' || a.asset_type === 'DOCUMENT');
            return (
              <div style={{ padding: '1.25rem 1.4rem', borderRadius: '14px', background: 'var(--color-bg-secondary)', border: '1px solid var(--color-border)', display: 'flex', flexDirection: 'column', gap: '1rem', height: '100%' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--color-border)', paddingBottom: '0.7rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                    <div style={{ width: '30px', height: '30px', borderRadius: '8px', background: 'var(--color-bg-tertiary)', border: '1px solid var(--color-border)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--color-primary)' }}>
                      <FileText size={15} />
                    </div>
                    <h3 style={{ margin: 0, fontSize: '0.95rem', fontWeight: 600, color: 'var(--color-text)' }}>Brand Documents</h3>
                  </div>
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => docInputRef.current?.click()}
                    style={{ padding: '0.32rem 0.7rem', fontSize: '0.76rem', display: 'flex', alignItems: 'center', gap: '0.35rem' }}
                  >
                    <Upload size={13} /> Upload
                  </button>
                </div>

                <input
                  type="file" multiple accept=".pdf,.doc,.docx,.txt" ref={docInputRef} style={{ display: 'none' }} onChange={(e) => handleFileChange(e, 'DOCUMENT')}
                />

                <div
                  style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: docAssets.length > 0 ? 'flex-start' : 'center' }}
                  onDragOver={handleDragOver}
                  onDrop={(e) => handleDrop(e, 'DOCUMENT')}
                >
                  {docAssets.length > 0 ? (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                      {docAssets.map((asset, idx) => {
                        const fileUrl = asset.isNew
                          ? null
                          : (asset.url?.startsWith('http') ? asset.url : `${import.meta.env.VITE_API_URL}${asset.url}`);
                        return (
                          <div key={idx} style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            gap: '0.65rem',
                            padding: '0.6rem 0.8rem',
                            borderRadius: '10px',
                            background: 'var(--color-bg-tertiary)',
                            border: '1px solid var(--color-border)',
                          }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', minWidth: 0 }}>
                              <FileText size={16} color="var(--color-primary)" style={{ flexShrink: 0 }} />
                              {fileUrl ? (
                                <a
                                  href={fileUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  style={{ color: 'var(--color-text)', fontWeight: 500, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', textDecoration: 'none' }}
                                >
                                  {asset.name}
                                </a>
                              ) : (
                                <span style={{ color: 'var(--color-text)', fontWeight: 500, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                  {asset.name}
                                </span>
                              )}
                            </div>
                            <button
                              type="button"
                              onClick={(e) => handleDeleteAsset(e, assets.indexOf(asset), asset)}
                              title="Remove Document"
                              style={{
                                background: 'transparent', color: 'var(--color-text-muted)',
                                border: 'none', borderRadius: '6px', width: '24px', height: '24px', display: 'flex',
                                alignItems: 'center', justifyContent: 'center', cursor: 'pointer', flexShrink: 0
                              }}
                            ><X size={14} /></button>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <div
                      style={{
                        border: '1px dashed var(--color-border)', borderRadius: '10px',
                        padding: '1.75rem 1.25rem', textAlign: 'center', cursor: 'pointer',
                        display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
                        transition: 'all var(--transition-fast)', flex: 1, minHeight: '110px'
                      }}
                      onMouseOver={(e) => e.currentTarget.style.borderColor = 'var(--color-primary)'}
                      onMouseOut={(e) => e.currentTarget.style.borderColor = 'var(--color-border)'}
                      onClick={() => docInputRef.current?.click()}
                    >
                      <Upload size={22} color="var(--color-text-muted)" style={{ marginBottom: '0.5rem' }} />
                      <p style={{ margin: 0, fontWeight: 500, color: 'var(--color-text)' }}>Click or drag documents here</p>
                      <p style={{ margin: '0.2rem 0 0 0', fontSize: '0.76rem', color: 'var(--color-text-muted)' }}>PDF, DOCX, TXT</p>
                    </div>
                  )}
                </div>
              </div>
            );
          })()}
        </div>
      </div>
      
      <style>{`
        /* Globally hide scrollbar for a seamless app-like feel */
        ::-webkit-scrollbar {
          display: none !important;
        }
        * {
          -ms-overflow-style: none !important;
          scrollbar-width: none !important;
        }
        
        @media (max-width: 860px) {
          .bs-two-col-grid {
            grid-template-columns: 1fr !important;
          }
        }
        .fade-in {
          animation: fadeIn 0.4s ease-out;
        }
        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(10px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .hover-card {
          transition: transform 0.2s ease, box-shadow 0.2s ease;
        }
        .hover-card:hover {
          transform: translateY(-2px);
          box-shadow: 0 8px 24px rgba(0,0,0,0.08);
        }
        [data-theme="dark"] .hover-card:hover {
          box-shadow: 0 8px 24px rgba(0,0,0,0.3);
        }
      `}</style>
      
    </SidebarLayout>
  );
};

export default BrandSetup;

