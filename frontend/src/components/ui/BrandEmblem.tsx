import React from "react";
import { BrandLogo, type BrandSize, type BrandVariant } from "@/components/BrandLogo";

interface BrandEmblemProps {
  size?: BrandSize;
  variant?: BrandVariant;
  className?: string;
  withText?: boolean;
  clickable?: boolean;
}

export default function BrandEmblem({
  size = "md",
  variant = "primary",
  className,
  withText = false,
  clickable = true,
}: BrandEmblemProps) {
  return (
    <BrandLogo
      size={size}
      variant={variant}
      showWordmark={withText}
      subtitle={withText ? "المنظومة التعليمية الذكية" : undefined}
      clickable={clickable}
      className={className}
    />
  );
}
