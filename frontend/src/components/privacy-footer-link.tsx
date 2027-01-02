import { mainPrivacyLink, showMainPrivacyLink } from "@/config/privacy";

export function PrivacyFooterLink({
  enabled = showMainPrivacyLink,
}: {
  enabled?: boolean;
}) {
  if (!enabled) return null;

  return (
    <a href={mainPrivacyLink.href} target="_blank" rel="noopener noreferrer">
      {mainPrivacyLink.label}
    </a>
  );
}
