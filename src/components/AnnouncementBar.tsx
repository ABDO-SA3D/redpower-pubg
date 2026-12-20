interface AnnouncementBarProps {
  enabled: boolean;
  text: string;
}

/** Slim crimson announcement strip controlled from the Web Studio. */
export function AnnouncementBar({ enabled, text }: AnnouncementBarProps) {
  const clean = text.trim();
  if (!enabled || !clean) return null;
  return (
    <div
      data-testid="site-announcement-bar"
      className="relative z-40 w-full bg-[#8C0C10] px-4 py-2 text-center text-[12px] font-bold text-white sm:text-[13px]"
    >
      {clean}
    </div>
  );
}
