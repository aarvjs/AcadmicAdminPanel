import { getInitials } from "@/utils/formatters";

export default function Avatar({ name, size = "md" }) {
  const sizes = {
    sm: "w-8 h-8 text-xs",
    md: "w-9 h-9 text-xs",
    lg: "w-14 h-14 text-base",
  };

  return (
    <div
      className={`${sizes[size] || sizes.md} rounded-full bg-violet-100 text-violet-700 border border-violet-200 font-semibold inline-flex items-center justify-center shrink-0`}
      aria-hidden="true"
    >
      {getInitials(name)}
    </div>
  );
}
