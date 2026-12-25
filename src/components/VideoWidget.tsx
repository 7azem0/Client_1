"use client";

import { useEffect, useState } from "react";

export type VideoItem = {
  id: string;
  title: string;
  url: string;
  thumbnailUrl: string | null;
};

function youTubeId(url: string): string | null {
  const patterns = [
    /youtu\.be\/([\w-]{6,})/,
    /[?&]v=([\w-]{6,})/,
    /\/embed\/([\w-]{6,})/,
    /\/shorts\/([\w-]{6,})/,
  ];
  for (const pattern of patterns) {
    const match = url.match(pattern);
    if (match) return match[1];
  }
  return null;
}

function vimeoId(url: string): string | null {
  const match = url.match(/vimeo\.com\/(\d+)/);
  return match ? match[1] : null;
}

function posterFor(video: VideoItem): string | null {
  if (video.thumbnailUrl) return video.thumbnailUrl;
  const yt = youTubeId(video.url);
  if (yt) return `https://img.youtube.com/vi/${yt}/hqdefault.jpg`;
  return null;
}

function PlayIcon({ size = 22 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
    >
      <path d="M8 5v14l11-7z" />
    </svg>
  );
}

function VideoPlayer({ video }: { video: VideoItem }) {
  const yt = youTubeId(video.url);

  if (yt) {
    return (
      <div className="aspect-video w-full overflow-hidden rounded-2xl bg-black">
        <iframe
          src={`https://www.youtube.com/embed/${yt}?autoplay=1`}
          title={video.title}
          className="h-full w-full"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
        />
      </div>
    );
  }

  const vimeo = vimeoId(video.url);

  if (vimeo) {
    return (
      <div className="aspect-video w-full overflow-hidden rounded-2xl bg-black">
        <iframe
          src={`https://player.vimeo.com/video/${vimeo}?autoplay=1`}
          title={video.title}
          className="h-full w-full"
          allow="autoplay; fullscreen; picture-in-picture"
          allowFullScreen
        />
      </div>
    );
  }

  return (
    <video
      src={video.url}
      poster={posterFor(video) ?? undefined}
      controls
      autoPlay
      playsInline
      className="max-h-[75vh] w-full rounded-2xl bg-black"
    />
  );
}

export default function VideoWidget({ videos }: { videos: VideoItem[] }) {
  const [active, setActive] = useState<VideoItem | null>(null);

  useEffect(() => {
    if (!active) return;

    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setActive(null);
    }

    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [active]);

  if (!videos.length) return null;

  return (
    <>
      <section className="mx-auto max-w-6xl px-4 pb-16 md:px-6">
        <div className="mb-8">
          <div className="section-kicker">فيديو</div>
          <h2 className="section-title">شاهد منتجاتنا عن قرب</h2>
        </div>

        <div className="flex snap-x gap-4 overflow-x-auto pb-4">
          {videos.map((video) => {
            const poster = posterFor(video);

            return (
              <button
                key={video.id}
                type="button"
                onClick={() => setActive(video)}
                aria-label={`تشغيل: ${video.title}`}
                className="group relative aspect-[9/16] w-40 shrink-0 snap-start overflow-hidden rounded-3xl bg-ink ring-1 ring-black/5 transition hover:ring-gold md:w-52"
              >
                {poster ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={poster}
                    alt={video.title}
                    className="h-full w-full object-cover transition group-hover:scale-105"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-ink to-gold-dark text-cream">
                    <PlayIcon size={40} />
                  </div>
                )}

                <div className="absolute inset-0 flex items-center justify-center bg-black/25 transition group-hover:bg-black/15">
                  <span className="flex h-14 w-14 items-center justify-center rounded-full bg-white/90 text-ink shadow-lg transition group-hover:scale-110">
                    <PlayIcon />
                  </span>
                </div>

                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 to-transparent p-3 text-start text-xs font-bold text-white">
                  {video.title}
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {active && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={active.title}
          onClick={() => setActive(null)}
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/85 p-4"
        >
          <div
            className="relative w-full max-w-3xl"
            onClick={(event) => event.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setActive(null)}
              aria-label="إغلاق"
              className="absolute -top-12 right-0 flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-base font-black text-white transition hover:bg-white/20"
            >
              ✕
            </button>

            <VideoPlayer video={active} />

            <p className="mt-3 text-center text-sm font-bold text-white/85">
              {active.title}
            </p>
          </div>
        </div>
      )}
    </>
  );
}
