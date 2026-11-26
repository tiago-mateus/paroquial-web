export const channelTypes = {
  whatsapp: { label: "WhatsApp", title: "Adicionar WhatsApp", field: "Número com DDI e DDD", icon: "whatsapp", color: "green", mode: "tel" },
  instagram: { label: "Instagram", title: "Adicionar Instagram", field: "Usuário ou endereço do perfil", icon: "instagram", color: "pink", mode: "text" },
  facebook: { label: "Facebook", title: "Adicionar Facebook", field: "Endereço da página", icon: "facebook", color: "blue", mode: "url" },
  youtube: { label: "YouTube", title: "Adicionar YouTube", field: "Endereço do canal ou @usuário", icon: "youtube", color: "red", mode: "text" },
  site: { label: "Site", title: "Adicionar site", field: "Endereço do site", icon: "site", color: "blue", mode: "url" },
  email: { label: "E-mail", title: "Adicionar e-mail", field: "Endereço de e-mail", icon: "email", color: "indigo", mode: "email" },
  phone: { label: "Telefone", title: "Adicionar telefone", field: "Número de telefone", icon: "phone", color: "green", mode: "tel" },
  map: { label: "Localização", title: "Adicionar localização", field: "Link da localização", icon: "map", color: "orange", mode: "url" },
  link: { label: "Link personalizado", title: "Novo canal personalizado", field: "Destino", icon: "link", color: "slate", mode: "text" },
} as const;

export type ChannelType = keyof typeof channelTypes;

export function channelDestination(type: ChannelType | null, raw: string) {
  const value = raw.trim();
  if (!value) return "";
  if (type === "email") return /^mailto:/i.test(value) ? value : "mailto:" + value;
  if (type === "phone") {
    const number = value.replace(/^tel:/i, "");
    return /^\+?[\d\s().-]+$/.test(number) ? "tel:" + number.replace(/[^\d+]/g, "") : "";
  }
  if (type === "whatsapp") {
    if (/^\+?[\d\s().-]+$/.test(value)) {
      const number = value.replace(/\D/g, "");
      return /^[1-9]\d{8,14}$/.test(number) ? "https://wa.me/" + number : "";
    }
    return /^(https:\/\/)?(wa\.me|api\.whatsapp\.com)\//i.test(value) ? value : "";
  }
  if (type === "instagram" && /^@?[\w.]+$/.test(value) && !/instagram\.com$/i.test(value)) return "https://instagram.com/" + value.replace(/^@/, "");
  if (type === "youtube" && /^@[\w.-]+$/.test(value)) return "https://youtube.com/" + value;
  return value;
}

