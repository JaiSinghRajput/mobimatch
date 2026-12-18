import { Alert, Linking } from 'react-native';
import { SocialContactConfig } from '@mobimatch/api-contracts';

export type SocialPlatform = 'whatsapp' | 'instagram' | 'telegram';

export interface SocialPlatformItem {
  platform: SocialPlatform;
  label: string;
  url: string;
  color: string;
  iconName: 'logo-whatsapp' | 'logo-instagram' | 'paper-plane';
}

/**
 * Normalizes user-entered phone numbers, handles, or URLs into safe external links.
 * Returns null if the input is empty or invalid.
 */
export function normalizeSocialUrl(platform: SocialPlatform, rawValue?: string | null): string | null {
  const trimmed = (rawValue || '').trim();
  if (!trimmed) return null;

  if (platform === 'whatsapp') {
    if (/^https?:\/\//i.test(trimmed) || /^whatsapp:\/\//i.test(trimmed)) {
      return trimmed;
    }
    const digits = trimmed.replace(/[^0-9]/g, '');
    if (digits.length < 7) return null;
    return `https://wa.me/${digits}`;
  }

  if (platform === 'instagram') {
    if (/^https?:\/\//i.test(trimmed)) return trimmed;
    const handle = trimmed.replace(/^@/, '').trim();
    if (!handle || /\s/.test(handle)) return null;
    if (handle.includes('instagram.com')) return `https://${handle}`;
    return `https://instagram.com/${handle}`;
  }

  if (platform === 'telegram') {
    if (/^https?:\/\//i.test(trimmed) || /^tg:\/\//i.test(trimmed)) return trimmed;
    const handle = trimmed.replace(/^@/, '').trim();
    if (!handle || /\s/.test(handle)) return null;
    if (handle.includes('t.me') || handle.includes('telegram.me')) return `https://${handle}`;
    return `https://t.me/${handle}`;
  }

  return null;
}

export function getActiveSocialItems(config?: SocialContactConfig | null): SocialPlatformItem[] {
  if (!config || !config.isEnabled) return [];

  const items: SocialPlatformItem[] = [];

  if (config.whatsappEnabled) {
    const url = normalizeSocialUrl('whatsapp', config.whatsappValue);
    if (url) {
      items.push({
        platform: 'whatsapp',
        label: 'WhatsApp',
        url,
        color: '#25D366',
        iconName: 'logo-whatsapp',
      });
    }
  }

  if (config.instagramEnabled) {
    const url = normalizeSocialUrl('instagram', config.instagramUrl);
    if (url) {
      items.push({
        platform: 'instagram',
        label: 'Instagram',
        url,
        color: '#E4405F',
        iconName: 'logo-instagram',
      });
    }
  }

  if (config.telegramEnabled) {
    const url = normalizeSocialUrl('telegram', config.telegramUrl);
    if (url) {
      items.push({
        platform: 'telegram',
        label: 'Telegram',
        url,
        color: '#0088CC',
        iconName: 'paper-plane',
      });
    }
  }

  return items;
}

export async function openSocialLink(url: string, label?: string): Promise<void> {
  try {
    const supported = await Linking.canOpenURL(url);
    if (!supported) {
      Alert.alert(
        'Unavailable',
        `Unable to open ${label || 'this link'} on your device.`
      );
      return;
    }
    await Linking.openURL(url);
  } catch {
    Alert.alert(
      'Unable to Open',
      `Could not open ${label || 'the configured destination'}.`
    );
  }
}
