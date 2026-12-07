"use client";

import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  // glossy / glass controls with press feedback; a clear focus ring
  "inline-flex max-w-full items-center justify-center gap-2 whitespace-normal text-center sm:whitespace-nowrap rounded-xl text-sm font-medium transition-[colors,transform,box-shadow] duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:pointer-events-none disabled:opacity-50 select-none",
  {
    variants: {
      variant: {
        default: "btn-gloss text-white font-semibold",
        secondary: "btn-glass text-slate-900 dark:text-slate-100",
        outline: "btn-glass text-slate-900 dark:text-slate-100",
        ghost: "text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100",
        destructive: "bg-gradient-to-b from-rose-500 to-rose-700 text-white font-semibold shadow-[0_1px_0_rgb(255_255_255/0.3)_inset,0_6px_16px_-4px_rgb(225_29_72/0.5)] hover:brightness-105 active:scale-[0.985]",
        amber: "bg-gradient-to-b from-amber-300 to-amber-500 text-slate-950 font-semibold shadow-[0_1px_0_rgb(255_255_255/0.5)_inset,0_6px_16px_-4px_rgb(245_184_58/0.55)] hover:brightness-105 active:scale-[0.985]",
      },
      size: {
        default: "px-4 py-2 min-h-[44px] md:min-h-[40px]",
        sm: "rounded-lg px-3 py-1.5 text-xs min-h-[36px]",
        lg: "px-5 py-2.5 text-sm min-h-[44px]",
        icon: "h-10 w-10 min-h-[44px] min-w-[44px] md:min-h-[40px] md:min-w-[40px]",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  isLoading?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, isLoading, children, disabled, ...props }, ref) => {
    return (
      <button
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        disabled={disabled || isLoading}
        {...props}
      >
        {isLoading && (
          <svg
            className="animate-spin -ml-1 mr-2 h-4 w-4"
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 24 24"
          >
            <circle
              className="opacity-25"
              cx="12"
              cy="12"
              r="10"
              stroke="currentColor"
              strokeWidth="4"
            />
            <path
              className="opacity-75"
              fill="currentColor"
              d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
            />
          </svg>
        )}
        {children}
      </button>
    );
  }
);
Button.displayName = "Button";

export { Button, buttonVariants };
