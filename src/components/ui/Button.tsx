import { Link } from "@/components/i18n/navigation";
import type { ComponentPropsWithoutRef, ReactNode } from "react";
import { cn } from "@/lib/utils";

type Variant = "primary" | "secondary" | "outline" | "ghost" | "pill";
type Size = "sm" | "md" | "lg";

const base =
  "inline-flex items-center justify-center gap-2 rounded-full font-bold whitespace-nowrap select-none " +
  "transition-[background-color,color,border-color,transform] duration-200 ease-out-soft " +
  "active:scale-[0.98] motion-reduce:transition-none motion-reduce:active:scale-100 " +
  "disabled:pointer-events-none disabled:opacity-50";

const variants: Record<Variant, string> = {
  primary: "bg-primary text-navy-deep hover:bg-primary-hover",
  secondary: "bg-navy text-white hover:bg-navy-deep",
  outline: "border-[1.5px] border-navy text-navy hover:bg-navy hover:text-white",
  ghost: "text-navy hover:bg-surface",
  pill: "bg-peach text-navy hover:bg-primary/25",
};

const sizes: Record<Size, string> = {
  sm: "min-h-10 px-4 text-sm",
  md: "min-h-11 px-6 text-sm sm:text-[0.9375rem]",
  lg: "min-h-13 px-8 text-base",
};

export function buttonClasses(variant: Variant = "primary", size: Size = "md", className?: string) {
  return cn(base, variants[variant], sizes[size], className);
}

type LinkRest = { href: string; external?: boolean } & Omit<
  ComponentPropsWithoutRef<"a">,
  "href" | "className" | "children"
>;
type NativeRest = { href?: undefined } & Omit<ComponentPropsWithoutRef<"button">, "className" | "children">;

export type ButtonProps = {
  variant?: Variant;
  size?: Size;
  leftIcon?: ReactNode;
  rightIcon?: ReactNode;
  className?: string;
  children: ReactNode;
} & (LinkRest | NativeRest);

function isLink(props: LinkRest | NativeRest): props is LinkRest {
  return typeof props.href === "string";
}

/** Renders a `<Link>` when `href` is set (an `<a target=_blank>` when `external`), otherwise a `<button>`. */
export function Button({ variant, size, leftIcon, rightIcon, className, children, ...props }: ButtonProps) {
  const classes = buttonClasses(variant, size, className);
  const content = (
    <>
      {leftIcon}
      <span>{children}</span>
      {rightIcon}
    </>
  );

  if (isLink(props)) {
    const { href, external, ...rest } = props;
    if (external) {
      return (
        <a href={href} target="_blank" rel="noopener noreferrer" className={classes} {...rest}>
          {content}
        </a>
      );
    }
    return (
      <Link href={href} className={classes} {...rest}>
        {content}
      </Link>
    );
  }

  const { type, ...rest } = props;
  return (
    <button type={type ?? "button"} className={classes} {...rest}>
      {content}
    </button>
  );
}
