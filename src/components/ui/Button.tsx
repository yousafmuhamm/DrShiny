import type { AnchorHTMLAttributes, ButtonHTMLAttributes, ReactNode } from "react";
import { ArrowRightIcon } from "@/components/icons";

type Variant = "primary" | "secondary" | "light";
type Size = "sm" | "md";

const variants: Record<Variant, string> = {
  // solid teal fill, white text
  primary:
    "bg-teal-500 text-white hover:bg-teal-400 active:bg-teal-600 shadow-lg shadow-teal-500/20",
  // white outline, transparent fill (for dark backgrounds)
  secondary:
    "border border-white/70 text-white hover:bg-white hover:text-navy-900",
  // teal fill on light backgrounds
  light:
    "bg-teal-500 text-white hover:bg-teal-600 shadow-md shadow-teal-500/20",
};

const sizes: Record<Size, string> = {
  sm: "px-5 py-2.5 text-sm",
  md: "px-7 py-3.5 text-sm sm:text-base",
};

const baseClass =
  "inline-flex items-center justify-center gap-2 rounded-full font-display font-semibold uppercase tracking-wide transition-colors duration-200 disabled:opacity-60 disabled:pointer-events-none";

type CommonProps = {
  variant?: Variant;
  size?: Size;
  withArrow?: boolean;
  children: ReactNode;
  className?: string;
};

type AsLink = CommonProps &
  AnchorHTMLAttributes<HTMLAnchorElement> & { href: string };
type AsButton = CommonProps &
  ButtonHTMLAttributes<HTMLButtonElement> & { href?: undefined };

export default function Button(props: AsLink | AsButton) {
  const {
    variant = "primary",
    size = "md",
    withArrow = true,
    children,
    className = "",
    ...rest
  } = props;

  const cls = `${baseClass} ${variants[variant]} ${sizes[size]} ${className}`;
  const content = (
    <>
      {children}
      {withArrow && (
        <span className="grid h-5 w-5 place-items-center rounded-full bg-white/20">
          <ArrowRightIcon className="h-3 w-3" />
        </span>
      )}
    </>
  );

  if ("href" in props && props.href !== undefined) {
    return (
      <a className={cls} {...(rest as AnchorHTMLAttributes<HTMLAnchorElement>)}>
        {content}
      </a>
    );
  }

  return (
    <button className={cls} {...(rest as ButtonHTMLAttributes<HTMLButtonElement>)}>
      {content}
    </button>
  );
}
