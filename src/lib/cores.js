// Cada pessoa escolhe a sua cor, e ela vira o tema do app para ela.
export const MEMBER_COLORS = [
  { key: `azul`, name: `Azul`, hex: `#1e3a8a`, fg: `#ffffff` },
  { key: `rosa`, name: `Rosa`, hex: `#e0457b`, fg: `#ffffff` },
  { key: `preto`, name: `Preto`, hex: `#18181b`, fg: `#ffffff` },
  { key: `lilas`, name: `Lilás`, hex: `#8e6ccf`, fg: `#ffffff` },
];

export const THEME_KEYS = MEMBER_COLORS.map((c) => c.key);

// Quem entrou primeiro no lar começa azul; a segunda pessoa, rosa.
export const DEFAULT_MEMBER_COLOR = [`azul`, `rosa`];

export function memberColor(colors, uid, index) {
  const key = colors?.[uid];
  return (
    MEMBER_COLORS.find((c) => c.key === key) ??
    MEMBER_COLORS.find((c) => c.key === DEFAULT_MEMBER_COLOR[index]) ??
    MEMBER_COLORS[0]
  );
}
