"use client";

import { useState } from "react";

const heroVideos = [
  "/videos/hero-detail-01.mp4",
  "/videos/hero-detail-02.mp4",
  "/videos/hero-detail-03.mp4",
] as const;

export function HeroVideoBackground() {
  const [activeVideo, setActiveVideo] = useState(0);

  const playNextVideo = () => {
    setActiveVideo((current) => (current + 1) % heroVideos.length);
  };

  return (
    <video
      key={heroVideos[activeVideo]}
      autoPlay
      muted
      playsInline
      preload="auto"
      poster="/images/hero-bmw.jpg"
      aria-hidden="true"
      tabIndex={-1}
      onEnded={playNextVideo}
      onError={playNextVideo}
      className="absolute inset-0 -z-10 h-full w-full object-cover object-center"
    >
      <source src={heroVideos[activeVideo]} type="video/mp4" />
    </video>
  );
}
