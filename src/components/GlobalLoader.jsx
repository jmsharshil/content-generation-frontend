import React from 'react';
import { PenTool, Image as ImageIcon, Calendar, Megaphone } from 'lucide-react';

const GlobalLoader = ({ text, progress, subText }) => {
  const hasProgress = progress !== null && progress !== undefined;
  const clampedProgress = hasProgress ? Math.min(100, Math.max(5, Math.round(progress))) : 0;

  return (
    <div style={{
      position: 'fixed',
      top: 0,
      right: 0,
      bottom: 0,
      left: 'var(--sidebar-current-width, 0px)',
      background: 'var(--color-glass)',
      backdropFilter: 'blur(18px)',
      WebkitBackdropFilter: 'blur(18px)',
      display: 'flex',
      flexDirection: 'column',
      justifyContent: 'center',
      alignItems: 'center',
      zIndex: 9999,
      padding: '1.5rem',
      textAlign: 'center',
      animation: 'fadeIn 0.25s ease-out',
      transition: 'left 0.25s cubic-bezier(0.4, 0, 0.2, 1)',
    }}>
      <style>{`
        @keyframes morphBlobA {
          0%, 100% { border-radius: 42% 58% 70% 30% / 45% 45% 55% 55%; transform: rotate(0deg) scale(1); }
          33% { border-radius: 70% 30% 46% 54% / 30% 62% 38% 70%; transform: rotate(120deg) scale(1.06); }
          66% { border-radius: 35% 65% 58% 42% / 60% 35% 65% 40%; transform: rotate(240deg) scale(0.95); }
        }
        @keyframes morphBlobB {
          0%, 100% { border-radius: 58% 42% 35% 65% / 55% 38% 62% 45%; transform: rotate(360deg) scale(1.04); }
          50% { border-radius: 38% 62% 68% 32% / 42% 58% 42% 58%; transform: rotate(180deg) scale(0.92); }
        }
        @keyframes caOrbitSpin {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }
        @keyframes caOrbitCounter {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(-360deg); }
        }
        @keyframes textShimmer {
          0%, 100% { opacity: 0.72; }
          50% { opacity: 1; }
        }
      `}</style>

      {/* Liquid Morph Core + Rotating Content Automation Functionalities */}
      <div style={{
        position: 'relative',
        width: '156px',
        height: '156px',
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: '1.4rem',
      }}>
        {/* Soft translucent morphing outer silk */}
        <div style={{
          position: 'absolute',
          width: '92px',
          height: '92px',
          background: 'var(--color-primary)',
          opacity: 0.12,
          animation: 'morphBlobA 5.5s ease-in-out infinite',
        }} />

        {/* Secondary counter-morphing layer */}
        <div style={{
          position: 'absolute',
          width: '78px',
          height: '78px',
          background: 'var(--color-secondary)',
          opacity: 0.16,
          animation: 'morphBlobB 4.4s ease-in-out infinite',
        }} />

        {/* Subtle dashed orbit track */}
        <div style={{
          position: 'absolute',
          inset: '16px',
          borderRadius: '50%',
          border: '1.5px dashed var(--color-border)',
        }} />

        {/* Rotating 4 Functionality Icons */}
        <div style={{
          position: 'absolute',
          inset: 0,
          animation: 'caOrbitSpin 8s linear infinite',
        }}>
          {/* Top: Content Writing */}
          <div style={{
            position: 'absolute',
            top: '0px',
            left: '50%',
            marginLeft: '-16px',
            width: '32px',
            height: '32px',
            borderRadius: '50%',
            background: 'var(--color-bg-secondary)',
            border: '1.5px solid var(--color-border)',
            boxShadow: '0 4px 12px var(--color-primary-glow)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: 'var(--color-primary)',
          }}>
            <span style={{ display: 'flex', animation: 'caOrbitCounter 8s linear infinite' }}>
              <PenTool size={14} />
            </span>
          </div>

          {/* Right: Visuals */}
          <div style={{
            position: 'absolute',
            top: '50%',
            right: '0px',
            marginTop: '-16px',
            width: '32px',
            height: '32px',
            borderRadius: '50%',
            background: 'var(--color-bg-secondary)',
            border: '1.5px solid var(--color-border)',
            boxShadow: '0 4px 12px var(--color-primary-glow)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: 'var(--color-primary)',
          }}>
            <span style={{ display: 'flex', animation: 'caOrbitCounter 8s linear infinite' }}>
              <ImageIcon size={14} />
            </span>
          </div>

          {/* Bottom: Scheduling */}
          <div style={{
            position: 'absolute',
            bottom: '0px',
            left: '50%',
            marginLeft: '-16px',
            width: '32px',
            height: '32px',
            borderRadius: '50%',
            background: 'var(--color-bg-secondary)',
            border: '1.5px solid var(--color-border)',
            boxShadow: '0 4px 12px var(--color-primary-glow)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: 'var(--color-primary)',
          }}>
            <span style={{ display: 'flex', animation: 'caOrbitCounter 8s linear infinite' }}>
              <Calendar size={14} />
            </span>
          </div>

          {/* Left: Ad Campaigns */}
          <div style={{
            position: 'absolute',
            top: '50%',
            left: '0px',
            marginTop: '-16px',
            width: '32px',
            height: '32px',
            borderRadius: '50%',
            background: 'var(--color-bg-secondary)',
            border: '1.5px solid var(--color-border)',
            boxShadow: '0 4px 12px var(--color-primary-glow)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: 'var(--color-primary)',
          }}>
            <span style={{ display: 'flex', animation: 'caOrbitCounter 8s linear infinite' }}>
              <Megaphone size={14} />
            </span>
          </div>
        </div>

        {/* Center JMS Logo Core */}
        <div style={{
          position: 'relative',
          width: '66px',
          height: '66px',
          borderRadius: '50%',
          background: 'var(--color-bg-secondary)',
          border: '1.5px solid var(--color-border)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          boxShadow: '0 8px 24px var(--color-primary-glow)',
          zIndex: 2,
        }}>
          <img
            src="https://hrmsknowcraftstorage.blob.core.windows.net/media/JMS.png"
            alt="JMS"
            style={{ height: '26px', objectFit: 'contain' }}
          />
        </div>
      </div>

      {/* Single Clean Line */}
      <div style={{
        color: 'var(--color-text)',
        fontSize: '0.94rem',
        fontWeight: 600,
        letterSpacing: '0.01em',
        animation: 'textShimmer 2s ease-in-out infinite',
        marginBottom: hasProgress ? '0.65rem' : '0',
      }}>
        {text || 'Drafting. Visualizing. Optimizing.'}
      </div>

      {/* Sleek Progress Bar when progress % is provided */}
      {hasProgress && (
        <div style={{ width: '100%', maxWidth: '280px', display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
          <div style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            fontSize: '0.78rem',
            color: 'var(--color-text-muted)',
            fontWeight: 500,
          }}>
            <span>{subText || 'Automating...'}</span>
            <span style={{
              fontWeight: 700,
              color: 'var(--color-primary)',
              fontVariantNumeric: 'tabular-nums',
            }}>
              {clampedProgress}%
            </span>
          </div>

          <div style={{
            width: '100%',
            height: '5px',
            background: 'var(--color-bg-tertiary)',
            borderRadius: '999px',
            overflow: 'hidden',
            border: '1px solid var(--color-border)',
          }}>
            <div style={{
              width: `${clampedProgress}%`,
              height: '100%',
              background: 'linear-gradient(90deg, var(--color-primary), var(--color-secondary))',
              borderRadius: '999px',
              transition: 'width 0.35s cubic-bezier(0.4, 0, 0.2, 1)',
            }} />
          </div>
        </div>
      )}
    </div>
  );
};

export default GlobalLoader;
