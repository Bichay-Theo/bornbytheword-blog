'use client';

import React, { useEffect, useState } from 'react';

interface YouTubeEpisodeCardProps {
  youtubeId: string;
  playlistId?: string;
  title?: string;
}

export default function YouTubeEpisodeCard({
  youtubeId,
  playlistId,
  title,
}: YouTubeEpisodeCardProps) {
  // Only display once confirmed Public/Unlisted on YouTube (mqdefault is 320x180 when live, 120x90 placeholder when Private)
  const [isAvailable, setIsAvailable] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [thumbSrc, setThumbSrc] = useState(
    `https://i.ytimg.com/vi/${youtubeId}/maxresdefault.jpg`
  );

  useEffect(() => {
    let cancelled = false;
    setIsPlaying(false);
    setIsAvailable(false);
    setThumbSrc(`https://i.ytimg.com/vi/${youtubeId}/maxresdefault.jpg`);

    const probe = new window.Image();
    probe.onload = () => {
      if (!cancelled && probe.naturalWidth > 120) {
        setIsAvailable(true);
      }
    };
    probe.onerror = () => {
      if (!cancelled) setIsAvailable(false);
    };
    probe.src = `https://i.ytimg.com/vi/${youtubeId}/mqdefault.jpg`;

    return () => {
      cancelled = true;
    };
  }, [youtubeId]);

  if (!isAvailable) return null;

  const watchHref = playlistId
    ? `https://www.youtube.com/watch?v=${youtubeId}&list=${playlistId}`
    : `https://www.youtube.com/watch?v=${youtubeId}`;

  return (
    <section
      aria-label="الحلقة المرئية للمقال"
      style={{
        marginBottom: '2.5rem',
        borderRadius: '14px',
        border: '1px solid var(--secondary)',
        backgroundColor: 'var(--card-bg)',
        overflow: 'hidden',
        boxShadow: '0 6px 22px rgba(0, 0, 0, 0.06)',
      }}
    >
      {/* Top Bar */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '0.75rem',
          padding: '0.75rem 1.15rem',
          borderBottom: '1px solid var(--secondary)',
        }}
      >
        <div
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.55rem',
            fontWeight: 'bold',
            color: 'var(--primary)',
            fontSize: '1rem',
          }}
        >
          <svg
            viewBox="0 0 24 24"
            width="22"
            height="22"
            fill="#CC0000"
            aria-hidden="true"
          >
            <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
          </svg>
          <span>شاهد الحلقة المرئية لهذا المقال</span>
        </div>

        <a
          href={watchHref}
          target="_blank"
          rel="noopener noreferrer"
          style={{
            fontSize: '0.9rem',
            fontWeight: 600,
            color: 'var(--text-muted)',
            textDecoration: 'none',
          }}
        >
          {playlistId ? 'مشاهدة السلسلة على يوتيوب ↗' : 'فتح على يوتيوب ↗'}
        </a>
      </div>

      {/* Responsive 16:9 Video Area */}
      <div
        style={{
          position: 'relative',
          width: '100%',
          aspectRatio: '16 / 9',
          backgroundColor: '#121514',
        }}
      >
        {isPlaying ? (
          <iframe
            src={`https://www.youtube-nocookie.com/embed/${youtubeId}?autoplay=1&rel=0`}
            title={title || 'الحلقة المرئية على يوتيوب'}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            allowFullScreen
            style={{
              position: 'absolute',
              inset: 0,
              width: '100%',
              height: '100%',
              border: 0,
            }}
          />
        ) : (
          <button
            type="button"
            onClick={() => setIsPlaying(true)}
            aria-label={`تشغيل الفيديو: ${title || 'الحلقة المرئية'}`}
            style={{
              position: 'absolute',
              inset: 0,
              width: '100%',
              height: '100%',
              padding: 0,
              border: 0,
              background: 'none',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              data-no-zoom="true"
              src={thumbSrc}
              alt={title || 'صورة الحلقة المرئية'}
              loading="lazy"
              onLoad={(e) => {
                // maxresdefault falls back to 120x90 if unavailable; switch to hqdefault cleanly
                if (
                  e.currentTarget.naturalWidth <= 120 &&
                  thumbSrc.includes('maxresdefault')
                ) {
                  setThumbSrc(`https://i.ytimg.com/vi/${youtubeId}/hqdefault.jpg`);
                }
              }}
              onError={() => {
                if (thumbSrc.includes('maxresdefault')) {
                  setThumbSrc(`https://i.ytimg.com/vi/${youtubeId}/hqdefault.jpg`);
                }
              }}
              style={{
                position: 'absolute',
                inset: 0,
                width: '100%',
                height: '100%',
                objectFit: 'cover',
              }}
            />
            <span
              style={{
                position: 'relative',
                zIndex: 2,
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.6rem',
                padding: '0.75rem 1.4rem',
                borderRadius: '9999px',
                backgroundColor: 'rgba(143, 53, 46, 0.94)',
                border: '2px solid #E5B85C',
                color: '#FAF7F2',
                fontFamily: 'inherit',
                fontSize: '1.05rem',
                fontWeight: 'bold',
                boxShadow: '0 10px 28px rgba(0, 0, 0, 0.48)',
              }}
            >
              <svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor">
                <path d="M8 5v14l11-7z" />
              </svg>
              <span>تشغيل الحلقة</span>
            </span>
          </button>
        )}
      </div>
    </section>
  );
}
