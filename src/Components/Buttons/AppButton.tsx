import { ButtonHTMLAttributes } from "react";

export type AppButtonColor =
  | "purple"
  | "yellow"
  | "rose"
  | "blue"
  | "gray"
  | "white"
  | "ghost"
  | "dangerOutline";

const colorClasses: Record<AppButtonColor, string> = {
  purple:
    "bg-edcPurple-60 text-white border-edcPurple-60 hover:bg-edcPurple-70 hover:border-edcPurple-70",
  yellow:
    "bg-edcYellow-60 text-edcPurple-80 border-edcPurple-60 hover:bg-edcYellow-40",
  rose: "bg-rose-600 text-white border-rose-600 hover:bg-rose-700 hover:border-rose-700",
  blue: "bg-edcBlue-80 text-white border-edcBlue-80 hover:bg-edcBlue-60 hover:border-edcBlue-60",
  gray: "bg-gray-300 text-black border-gray-300 hover:bg-gray-400 hover:border-gray-400",
  white: "bg-white text-black border-black hover:bg-gray-100",
  ghost:
    "bg-white text-black border-black hover:border-rose-600 hover:text-rose-600 hover:bg-rose-100",
  dangerOutline:
    "bg-rose-100 text-rose-600 border-transparent hover:bg-rose-800 hover:text-white hover:border-rose-800",
};

interface IAppButton extends ButtonHTMLAttributes<HTMLButtonElement> {
  color?: AppButtonColor;
  /** Stretch to fill its container at every width. */
  fullWidth?: boolean;
  /** Full width on phones, natural width from sm up (e.g. Log Out). */
  fullWidthMobile?: boolean;
}

export default function AppButton({
  color = "purple",
  fullWidth = false,
  fullWidthMobile = false,
  className = "",
  type = "button",
  children,
  ...props
}: IAppButton) {
  return (
    <button
      type={type}
      className={`min-h-11 px-4 rounded-md border-2 flex items-center justify-center gap-2 transition-colors disabled:opacity-50 ${colorClasses[color]} ${
        fullWidth ? "w-full" : ""
      } ${fullWidthMobile ? "w-full sm:w-auto" : ""} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}
