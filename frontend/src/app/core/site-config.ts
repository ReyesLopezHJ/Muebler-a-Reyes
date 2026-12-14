
import { environment } from '../../environments/environment';

export const SITE = {
  whatsappNumber: '593978894878',
  whatsappMessage: 'Hola, me interesa un mueble de Mueblería Reyes.',
};

export const WHATSAPP_URL = `https://wa.me/${SITE.whatsappNumber}?text=${encodeURIComponent(
  SITE.whatsappMessage,
)}`;

/** Ficha de Google Play de la app móvil; null mientras no esté publicada. */
export const PLAY_STORE_URL = environment.playStoreUrl || null;

/** Client ID de Google Sign-In; null mientras no esté configurado. */
export const GOOGLE_CLIENT_ID = environment.googleClientId || null;

export type SocialIcon = 'instagram' | 'facebook' | 'tiktok' | 'youtube';

export interface SocialLink {
  name: string;
  icon: SocialIcon;
  /** URL del perfil oficial; vacía hasta contar con el enlace real. */
  url: string;
}

export const SOCIAL_LINKS: SocialLink[] = [
  { name: 'Instagram', icon: 'instagram', url: '' },
  { name: 'Facebook', icon: 'facebook', url: '' },
  { name: 'TikTok', icon: 'tiktok', url: '' },
  { name: 'YouTube', icon: 'youtube', url: '' },
];
