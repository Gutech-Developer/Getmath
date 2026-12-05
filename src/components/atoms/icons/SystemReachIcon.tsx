import { cn } from "@/libs/utils";
import { IconProps } from "@/types/iconProps";

const SystemReachIcon: React.FC<IconProps> = ({ className }) => {
  return (
    <svg
      className={cn("h-4 w-4", className)}
      viewBox="0 0 20 20"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden
    >
      <path
        d="M3.5 9.25 10 3.5l6.5 5.75v6.25a.75.75 0 0 1-.75.75h-11a.75.75 0 0 1-.75-.75V9.25Z"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <path
        d="M7 13.75v-2.5M10 13.75v-4.5M13 13.75v-3.25"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  );
};

export default SystemReachIcon;
