import { cn } from "@/lib/cn";
import type { ComponentPropsWithoutRef, ElementType, ReactNode } from "react";
import {
  eyebrowClass,
  eyebrowToneClass,
  eyebrowTrackingClass,
  publicCtaCreamClass,
  publicCtaWineClass,
  sectionContainerClass,
  sectionLeadClass,
  sectionLeadOnDarkClass,
  sectionSurfaceClass,
  sectionTitleClass,
  sectionTitleSizeClass,
  subsectionTitleClass,
} from "./styles";

type EyebrowTone = keyof typeof eyebrowToneClass;
type EyebrowTracking = keyof typeof eyebrowTrackingClass;
type SectionTitleSize = keyof typeof sectionTitleSizeClass;
type SectionSurface = keyof typeof sectionSurfaceClass;

export function PublicEyebrow({
  tone,
  tracking = "default",
  className,
  children,
}: {
  tone: EyebrowTone;
  tracking?: EyebrowTracking;
  className?: string;
  children: ReactNode;
}) {
  return (
    <p className={eyebrowClass(tone, tracking, className)}>{children}</p>
  );
}

export function PublicSectionTitle({
  as: Tag = "h2",
  size = "default",
  inverse = false,
  id,
  className,
  children,
}: {
  as?: "h1" | "h2" | "h3";
  size?: SectionTitleSize;
  inverse?: boolean;
  id?: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <Tag id={id} className={sectionTitleClass(size, { inverse, extra: className })}>
      {children}
    </Tag>
  );
}

export function PublicSubsectionTitle({
  className,
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  return <h3 className={cn(subsectionTitleClass, className)}>{children}</h3>;
}

export function PublicSectionLead({
  onDark = false,
  className,
  children,
}: {
  onDark?: boolean;
  className?: string;
  children: ReactNode;
}) {
  return (
    <p className={cn(onDark ? sectionLeadOnDarkClass : sectionLeadClass, className)}>
      {children}
    </p>
  );
}

export function PublicSectionHeader({
  eyebrow,
  eyebrowTone,
  eyebrowTracking = "default",
  title,
  titleId,
  titleAs = "h2",
  titleSize = "default",
  titleInverse = false,
  titleClassName,
  titleTopClass = "",
  description,
  leadOnDark = false,
  align = "center",
  className,
}: {
  eyebrow: ReactNode;
  eyebrowTone: EyebrowTone;
  eyebrowTracking?: EyebrowTracking;
  title: ReactNode;
  titleId?: string;
  titleAs?: "h1" | "h2" | "h3";
  titleSize?: SectionTitleSize;
  titleInverse?: boolean;
  titleClassName?: string;
  titleTopClass?: string;
  description?: ReactNode;
  leadOnDark?: boolean;
  align?: "center" | "left";
  className?: string;
}) {
  const alignClass = align === "center" ? "mx-auto max-w-3xl text-center" : "max-w-2xl";
  return (
    <div className={cn(alignClass, className)}>
      <PublicEyebrow tone={eyebrowTone} tracking={eyebrowTracking}>
        {eyebrow}
      </PublicEyebrow>
      <PublicSectionTitle
        as={titleAs}
        size={titleSize}
        inverse={titleInverse}
        id={titleId}
        className={cn(titleTopClass, titleClassName)}
      >
        {title}
      </PublicSectionTitle>
      {description ? (
        <PublicSectionLead onDark={leadOnDark} className="mt-5">
          {description}
        </PublicSectionLead>
      ) : null}
    </div>
  );
}

export function PublicSection({
  as: Tag = "section",
  surface,
  id,
  className,
  children,
  ...rest
}: {
  as?: "section" | "article" | "div";
  surface: SectionSurface;
  id?: string;
  className?: string;
  children: ReactNode;
} & Omit<ComponentPropsWithoutRef<"section">, "className" | "id" | "children">) {
  return (
    <Tag id={id} className={cn(sectionSurfaceClass[surface], className)} {...rest}>
      {children}
    </Tag>
  );
}

export function PublicSectionContainer({
  className,
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  return <div className={cn(sectionContainerClass, className)}>{children}</div>;
}

type CtaVariant = "wine" | "cream";

const ctaVariantClass: Record<CtaVariant, string> = {
  wine: publicCtaWineClass,
  cream: publicCtaCreamClass,
};

type PublicCtaProps<T extends ElementType> = {
  as?: T;
  variant: CtaVariant;
  className?: string;
  children: ReactNode;
} & Omit<ComponentPropsWithoutRef<T>, "as" | "className" | "children">;

export function PublicCta<T extends ElementType = "a">({
  as,
  variant,
  className,
  children,
  ...props
}: PublicCtaProps<T>) {
  const Component = as ?? "a";
  return (
    <Component className={cn(ctaVariantClass[variant], className)} {...props}>
      {children}
    </Component>
  );
}