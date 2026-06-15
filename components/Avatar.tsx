import type { CSSProperties } from "react";
import { accentColor } from "@/lib/game/cosmetics";
import type { Player } from "@/lib/types";

interface AvatarProps {
  player: Pick<Player, "avatar" | "accent" | "border">;
  size?: number;
}

/** Renders a player's avatar emoji with their chosen accent + border cosmetic. */
export function Avatar({ player, size = 40 }: AvatarProps) {
  const accent = accentColor(player.accent);
  const border = player.border ?? "ring";
  const inner = (
    <span style={{ fontSize: Math.round(size * 0.56), lineHeight: 1 }} aria-hidden>
      {player.avatar}
    </span>
  );
  const base: CSSProperties = {
    width: size,
    height: size,
    borderRadius: "50%",
    display: "grid",
    placeItems: "center",
    background: "#12121c",
  };

  if (border === "gradient" || border === "holo") {
    return (
      <div
        className={border === "holo" ? "holo-ring" : undefined}
        style={{
          padding: 2,
          borderRadius: "50%",
          background: border === "holo" ? undefined : `linear-gradient(135deg, ${accent}, #ffffff)`,
        }}
      >
        <div style={base}>{inner}</div>
      </div>
    );
  }

  const style: CSSProperties = { ...base };
  if (border === "ring") style.boxShadow = `0 0 0 2px ${accent}`;
  else if (border === "glow") style.boxShadow = `0 0 0 2px ${accent}, 0 0 14px ${accent}aa`;
  return <div style={style}>{inner}</div>;
}
