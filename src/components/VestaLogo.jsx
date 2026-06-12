import React from "react";

export function VestaLogo({ compact = false }) {
  return (
    <span className={compact ? "vesta-logo vesta-logo--compact" : "vesta-logo"} aria-hidden="true">
      <svg className="vesta-logo__mark" viewBox="0 0 64 64" focusable="false">
        <rect className="vesta-logo__outer" x="14" y="14" width="36" height="36" rx="4" transform="rotate(45 32 32)" />
        <rect className="vesta-logo__middle" x="20" y="20" width="24" height="24" rx="3" transform="rotate(45 32 32)" />
        <rect className="vesta-logo__inner" x="25" y="25" width="14" height="14" rx="2" transform="rotate(45 32 32)" />
      </svg>
      {!compact && <span className="vesta-logo__word">vesta</span>}
    </span>
  );
}
