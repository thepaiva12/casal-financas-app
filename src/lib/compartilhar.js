export function publicUrl() {
  return (import.meta.env.VITE_PUBLIC_URL || location.origin).replace(/\/$/, ``);
}

export function withAppLink(e, t = publicUrl()) {
  return t ? `${e}\n\n📱 Casal Finanças: ${t}` : e;
}

export function whatsappLink(e) {
  return `https://wa.me/?text=${encodeURIComponent(withAppLink(e))}`;
}
