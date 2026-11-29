'use client';

import { useEffect, useRef, useState } from 'react';

/*
 * Both files hold only the centre square of the original vertical 720×1280 clip — the part the
 * square, object-cover frame shows anyway — and no audio track (the video always plays muted).
 *  - AV1 (~1.9 MB): Chrome, Edge, Firefox, Android and newer Apple devices
 *  - H.264 (~4.1 MB): fallback for browsers without AV1 (older Safari)
 * The original file was 6.4 MB. Quality measured against it: SSIM 0.985 (AV1) / 0.983 (H.264).
 */
const VIDEO_AV1 = '/this-is-esn-ukraine.av1.mp4';
const VIDEO_H264 = '/this-is-esn-ukraine.mp4';
const POSTER = '/this-is-esn-ukraine-poster.jpg';
const AV1_TYPE = 'video/mp4; codecs="av01.0.04M.08"';

function pickSource(video: HTMLVideoElement): string {
  return video.canPlayType(AV1_TYPE) === 'probably' ? VIDEO_AV1 : VIDEO_H264;
}

/**
 * Nothing is downloaded on page load. Shortly before the block scrolls into view the poster
 * (first frame, 67 KB) is shown and the right video file is chosen; the video itself is only
 * fetched when the block is visible, plays while visible and pauses off-screen. Visitors who
 * prefer reduced motion get controls instead of autoplay.
 */
export default function MissionVideo() {
  const ref = useRef<HTMLVideoElement>(null);
  const [reduceMotion, setReduceMotion] = useState(false);

  useEffect(() => {
    const video = ref.current;
    if (!video) return;

    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    setReduceMotion(reduce);

    // Prepare a little ahead of time: with preload="none" setting src downloads nothing yet
    const prepare = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        if (!video.poster) video.poster = POSTER;
        if (!video.getAttribute('src')) video.src = pickSource(video);
        prepare.disconnect();
      },
      { rootMargin: '300px 0px' }
    );

    const playback = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          if (!video.getAttribute('src')) video.src = pickSource(video);
          if (!reduce) video.play().catch(() => {});
        } else if (!video.paused) {
          video.pause();
        }
      },
      { threshold: 0.25 }
    );

    prepare.observe(video);
    playback.observe(video);
    return () => {
      prepare.disconnect();
      playback.disconnect();
    };
  }, []);

  return (
    <video
      ref={ref}
      muted
      loop
      playsInline
      preload="none"
      controls={reduceMotion}
      aria-label="This is ESN Ukraine"
      className="w-full h-full object-cover"
    />
  );
}
