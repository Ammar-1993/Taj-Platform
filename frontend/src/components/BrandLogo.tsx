import React from "react";
import Link from "next/link";
import { cn } from "@/lib/utils";

export type BrandSize = "sm" | "md" | "lg" | "xl";
export type BrandVariant = "primary" | "on-dark" | "gold";

export interface BrandMarkProps {
  size?: BrandSize;
  variant?: BrandVariant;
  className?: string;
}

export interface BrandLogoProps {
  size?: BrandSize;
  variant?: BrandVariant;
  showWordmark?: boolean;
  wordmark?: string;
  subtitle?: string;
  clickable?: boolean;
  className?: string;
  textClassName?: string;
}

const SIZE_MAP: Record<
  BrandSize,
  { box: string; icon: string; text: string; gap: string }
> = {
  sm: {
    box: "w-8 h-8 rounded-[8px]",
    icon: "w-5 h-5",
    text: "text-base",
    gap: "gap-2.5",
  },
  md: {
    box: "w-11 h-11 rounded-[11px]",
    icon: "w-[26px] h-[26px]",
    text: "text-lg",
    gap: "gap-3",
  },
  lg: {
    box: "w-14 h-14 sm:w-16 sm:h-16 rounded-2xl",
    icon: "w-8 h-8 sm:w-10 sm:h-10",
    text: "text-xl sm:text-2xl",
    gap: "gap-3.5",
  },
  xl: {
    box: "w-20 h-20 rounded-[20px]",
    icon: "w-12 h-12",
    text: "text-2xl sm:text-3xl",
    gap: "gap-4",
  },
};

const VARIANT_MAP: Record<BrandVariant, { container: string; crown: string }> = {
  primary: {
    container:
      "bg-gradient-to-br from-[#4F46E5] via-[#4338CA] to-[#3730A3] shadow-md shadow-indigo-500/25 ring-1 ring-white/15",
    crown: "text-[#FBBF24]",
  },
  "on-dark": {
    container:
      "bg-gradient-to-br from-[#4F46E5] via-[#4338CA] to-[#3730A3] shadow-lg shadow-indigo-500/30 ring-1 ring-white/20",
    crown: "text-[#FBBF24]",
  },
  gold: {
    container:
      "bg-gradient-to-br from-[#FDE047] via-[#FBBF24] to-[#F59E0B] shadow-lg shadow-amber-400/25 ring-1 ring-white/30",
    crown: "text-[#0F172A]",
  },
};

export function BrandMark({
  size = "md",
  variant = "primary",
  className,
}: BrandMarkProps) {
  const currentSize = SIZE_MAP[size];
  const currentVariant = VARIANT_MAP[variant];

  return (
    <div
      className={cn(
        "relative inline-flex items-center justify-center shrink-0 select-none transition-transform duration-200 motion-reduce:transition-none",
        currentSize.box,
        currentVariant.container,
        className
      )}
      aria-hidden="true"
    >
      <svg
        className={cn(currentSize.icon, currentVariant.crown)}
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 24 24"
        fill="currentColor"
      >
        <path d="M5 16L3 5l5.5 5L12 4l3.5 6L21 5l-2 11H5zm14 3c0 .6-.4 1-1 1H6c-.6 0-1-.4-1-1s.4-1 1-1h12c.6 0 1 .4 1 1z" />
      </svg>
    </div>
  );
}

export function BrandLogo({
  size = "md",
  variant = "primary",
  showWordmark = true,
  wordmark = "منصة تاج التعليمية",
  subtitle,
  clickable = false,
  className,
  textClassName,
}: BrandLogoProps) {
  const currentSize = SIZE_MAP[size];

  const content = (
    <div
      className={cn(
        "inline-flex items-center group select-none",
        currentSize.gap,
        className
      )}
    >
      <BrandMark
        size={size}
        variant={variant}
        className={clickable ? "group-hover:scale-105" : undefined}
      />

      {showWordmark && (
        <div className="flex flex-col text-right min-w-0">
          <span
            className={cn(
              "font-black tracking-tight text-slate-900 truncate",
              currentSize.text,
              textClassName
            )}
          >
            {wordmark}
          </span>
          {subtitle && (
            <span className="text-xs text-slate-500 font-medium -mt-0.5 truncate">
              {subtitle}
            </span>
          )}
        </div>
      )}
    </div>
  );

  if (clickable) {
    return (
      <Link
        href="/"
        prefetch={false}
        title="العودة للصفحة الرئيسية"
        className="inline-block focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2 rounded-2xl"
      >
        {content}
      </Link>
    );
  }

  return content;
}

export default BrandLogo;
