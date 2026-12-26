"use client";

import { useState } from "react";
import { ProductImage } from "./ProductCard";

export default function ProductGallery({
  images,
  alt,
}: {
  images: Array<string | null>;
  alt: string;
}) {
  const [activeIndex, setActiveIndex] = useState(0);
  const usableImages = images.filter((image): image is string => Boolean(image));
  const slides: Array<string | null> = usableImages.length > 0 ? usableImages : [null];
  const selectedIndex = Math.min(activeIndex, slides.length - 1);

  return (
    <div className="space-y-3">
      <div className="relative aspect-square overflow-hidden rounded-3xl bg-sand shadow-card ring-1 ring-black/5">
        <ProductImage src={slides[selectedIndex]} alt={alt} />
      </div>

      {slides.length > 1 && (
        <div aria-label="صور المنتج" className="grid grid-cols-4 gap-2 sm:grid-cols-5">
          {slides.map((image, index) => (
            <button
              key={`${image ?? "placeholder"}-${index}`}
              type="button"
              aria-label={`عرض صورة ${index + 1} من ${slides.length}`}
              aria-pressed={selectedIndex === index}
              onClick={() => setActiveIndex(index)}
              className={`aspect-square overflow-hidden rounded-xl bg-sand ring-2 transition ${
                selectedIndex === index
                  ? "ring-gold"
                  : "ring-transparent hover:ring-gold/50"
              }`}
            >
              <ProductImage src={image} alt={`${alt} — صورة ${index + 1}`} />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
