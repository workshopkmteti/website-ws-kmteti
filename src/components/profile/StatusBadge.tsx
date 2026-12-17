interface StatusBadgeProps {
  label: string;
  color: string;
}

export default function StatusBadge({
  label,
  color,
}: StatusBadgeProps) {
  return (
    <span className="inline-flex items-center gap-2 rounded-md border border-[#5e3786] bg-linear-to-r from-[#5e3786]/50 to-[#333333]/50 px-2.5 py-1 text-sm text-[#ebe6f0] shadow-[0_3px_8px_#5e378666] @3xl:text-base">
      <span
        className={`size-2.5 shrink-0 rounded-full ${
          color === "emerald"
            ? "bg-[#37cd85]"
            : "bg-[#657ed4]"
        }`}
        aria-hidden="true"
      />
      {label}
    </span>
  );
}
