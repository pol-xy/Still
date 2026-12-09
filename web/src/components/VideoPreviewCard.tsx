import { useEffect, useRef, useState } from 'react';
import { Pause, Play } from '@phosphor-icons/react';

export function VideoPreviewCard() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [isPlaying, setIsPlaying] = useState(true);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion) {
      video.pause();
      setIsPlaying(false);
    } else {
      video.play().catch(() => {
        setIsPlaying(false);
      });
    }
  }, []);

  const togglePlayback = () => {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused) {
      video.play().then(() => setIsPlaying(true)).catch(() => {});
    } else {
      video.pause();
      setIsPlaying(false);
    }
  };

  return (
    <div className="still-popover group relative w-[225px] shrink-0 overflow-hidden rounded-[22px] p-2 sm:w-[245px]">
      <div className="relative aspect-[9/16] w-full overflow-hidden rounded-[16px] bg-[#060A10]">
        <video
          ref={videoRef}
          src="/still-demo.mp4"
          autoPlay
          loop
          muted
          playsInline
          preload="metadata"
          aria-label="Still cleaning demo video"
          className="h-full w-full object-cover"
        />

        <button
          type="button"
          onClick={togglePlayback}
          aria-label={isPlaying ? 'Pause preview video' : 'Play preview video'}
          className="absolute right-2.5 bottom-2.5 flex h-8 w-8 items-center justify-center rounded-full border border-white/20 bg-black/55 text-white backdrop-blur-md transition-all hover:bg-black/75 active:scale-95"
        >
          {isPlaying ? <Pause size={13} weight="fill" /> : <Play size={13} weight="fill" />}
        </button>
      </div>
    </div>
  );
}
