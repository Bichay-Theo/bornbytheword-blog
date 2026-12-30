'use client';
import { useEffect } from 'react';
import mediumZoom from 'medium-zoom';
import 'medium-zoom/dist/style.css';

export default function ImageZoom() {
  useEffect(() => {
    // Attach medium-zoom to all article images inside .blog-post-content (excluding interactive widgets)
    const zoom = mediumZoom('.blog-post-content img:not([data-no-zoom])', {
      margin: 24,
      background: 'var(--bg)',
    });

    return () => {
      zoom.detach();
    };
  }, []);

  return null;
}
