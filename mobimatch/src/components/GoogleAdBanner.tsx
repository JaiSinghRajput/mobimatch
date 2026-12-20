import React, { useState, useEffect, useRef, useMemo } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Linking, Image } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ADMOB_CONFIG } from '../config/ads';
import { userApi } from '../api/client';
import { colors, fontWeights, borderRadius } from '../theme';

// Safely load react-native-google-mobile-ads (present in EAS/native builds, absent in Expo Go)
let MobileAdsModule: any = null;
try {
  MobileAdsModule = require('react-native-google-mobile-ads');
} catch {
  MobileAdsModule = null;
}

export interface AdConfigState {
  adsEnabled: boolean;
  adProvider: 'admob' | 'custom' | 'hybrid' | string;
  admobAppId?: string;
  admobBannerId?: string;
  admobInterstitialId?: string;
  admobRewardedId?: string;
  showOnHome: boolean;
  showOnResults: boolean;
  showOnCatalog: boolean;
  showInListings: boolean;
  listingAdInterval: number;
  inHouseSharePercent: number;
  bannerRefreshIntervalSec?: number;
  customBanners: any[];
}

interface GoogleAdBannerProps {
  placement?: 'home' | 'results' | 'catalog' | 'modal';
  variant?: 'banner' | 'large';
  slotIndex?: number;
  style?: any;
}

// Module-level in-memory cache for ads configuration
let cachedAdConfig: AdConfigState | null = null;
let lastFetchTime = 0;
let mobileAdsInitialized = false;
let lastInterstitialShownAt = 0;
const CACHE_TTL_MS = 60 * 1000; // 1 minute
const INTERSTITIAL_COOLDOWN_MS = 3 * 60 * 1000; // 3 minutes minimum between interstitials

const DEFAULT_AD_CONFIG: AdConfigState = {
  adsEnabled: ADMOB_CONFIG.enabled,
  adProvider: 'admob',
  admobAppId: ADMOB_CONFIG.androidAppId,
  admobBannerId: ADMOB_CONFIG.bannerAdUnitId,
  admobInterstitialId: ADMOB_CONFIG.interstitialAdUnitId,
  admobRewardedId: ADMOB_CONFIG.rewardedAdUnitId,
  showOnHome: true,
  showOnResults: true,
  showOnCatalog: true,
  showInListings: true,
  listingAdInterval: 5,
  inHouseSharePercent: 50,
  bannerRefreshIntervalSec: 30,
  customBanners: [],
};

export function initMobileAdsIfAvailable() {
  if (mobileAdsInitialized || !MobileAdsModule?.default) return;
  mobileAdsInitialized = true;
  try {
    MobileAdsModule.default()
      .initialize()
      .catch(() => {});
  } catch {
    // Ignore initialization errors in non-native environments
  }
}

export function useAdConfig(): { adConfig: AdConfigState; loaded: boolean } {
  const [adConfig, setAdConfig] = useState<AdConfigState>(cachedAdConfig || DEFAULT_AD_CONFIG);
  const [loaded, setLoaded] = useState<boolean>(!!cachedAdConfig);

  useEffect(() => {
    initMobileAdsIfAvailable();
    const now = Date.now();
    if (cachedAdConfig && now - lastFetchTime < CACHE_TTL_MS) {
      setAdConfig(cachedAdConfig);
      setLoaded(true);
      return;
    }

    userApi
      .getAdConfig()
      .then((config) => {
        if (config) {
          const normalized: AdConfigState = {
            ...DEFAULT_AD_CONFIG,
            ...config,
          };
          cachedAdConfig = normalized;
          lastFetchTime = Date.now();
          setAdConfig(normalized);
        }
        setLoaded(true);
      })
      .catch(() => {
        if (!cachedAdConfig) {
          setAdConfig(DEFAULT_AD_CONFIG);
        }
        setLoaded(true);
      });
  }, []);

  return { adConfig, loaded };
}

export function triggerInterstitialIfReady(adConfig?: AdConfigState | null) {
  if (!adConfig?.adsEnabled || adConfig.adProvider === 'custom') return;
  if (!MobileAdsModule?.InterstitialAd || !MobileAdsModule?.AdEventType) return;

  const now = Date.now();
  if (now - lastInterstitialShownAt < INTERSTITIAL_COOLDOWN_MS) return;

  const unitId = adConfig.admobInterstitialId || ADMOB_CONFIG.interstitialAdUnitId;
  if (!unitId) return;

  try {
    const interstitial = MobileAdsModule.InterstitialAd.createForAdRequest(unitId, {
      requestNonPersonalizedAdsOnly: false,
    });
    const unsubscribe = interstitial.addAdEventListener(
      MobileAdsModule.AdEventType.LOADED,
      () => {
        lastInterstitialShownAt = Date.now();
        interstitial.show().catch(() => {});
        unsubscribe();
      }
    );
    interstitial.load();
  } catch {
    // Gracefully skip if AdMob native module unavailable
  }
}

function pickWeightedBanner(banners: any[]): any | null {
  const eligible = banners.filter((b) => (b.weightPercent ?? 100) > 0);
  if (eligible.length === 0) return null;
  const totalWeight = eligible.reduce((sum, b) => sum + Math.max(1, b.weightPercent ?? 100), 0);
  let roll = Math.random() * totalWeight;
  for (const b of eligible) {
    roll -= Math.max(1, b.weightPercent ?? 100);
    if (roll <= 0) return b;
  }
  return eligible[eligible.length - 1];
}

export const GoogleAdBanner: React.FC<GoogleAdBannerProps> = React.memo(
  ({ placement = 'home', variant = 'banner', slotIndex = 0, style }) => {
    const { adConfig, loaded } = useAdConfig();
    const [admobFailed, setAdmobFailed] = useState(false);
    const recordedBannerIdRef = useRef<string | null>(null);

    const bannerId = adConfig?.admobBannerId || ADMOB_CONFIG.bannerAdUnitId;

    // Reset failure state if unit ID or provider changes from backend
    useEffect(() => {
      setAdmobFailed(false);
    }, [bannerId, adConfig?.adProvider]);

    // 1. Check Global Ads Switch
    const isPlacementEnabled =
      adConfig &&
      adConfig.adsEnabled !== false &&
      !(placement === 'home' && adConfig.showOnHome === false) &&
      !(placement === 'results' && adConfig.showOnResults === false) &&
      !(placement === 'catalog' && adConfig.showOnCatalog === false);

    // 2. Matching Active House Banners
    const activeCustomBanners: any[] = (adConfig?.customBanners || []).filter(
      (b: any) =>
        b.isActive &&
        (b.placement === 'all' || b.placement === placement) &&
        (b.weightPercent ?? 100) > 0
    );

    const bannerSignature = activeCustomBanners
      .map((b) => `${b.id}:${b.weightPercent ?? 100}`)
      .join('|');

    // 3. Roll once per mount/config/slotIndex using Hybrid % split + weighted campaign selection
    const { preferCustom, selectedBanner } = useMemo(() => {
      if (activeCustomBanners.length === 0) {
        return { preferCustom: false, selectedBanner: null };
      }
      const picked = pickWeightedBanner(activeCustomBanners);
      if (adConfig.adProvider === 'custom') {
        return { preferCustom: true, selectedBanner: picked };
      }
      if (adConfig.adProvider === 'hybrid') {
        const share = Math.max(0, Math.min(100, adConfig.inHouseSharePercent ?? 50));
        const showInHouse = share > 0 && (share === 100 || Math.random() * 100 < share);
        return { preferCustom: showInHouse, selectedBanner: picked };
      }
      return { preferCustom: false, selectedBanner: picked };
    }, [adConfig.adProvider, adConfig.inHouseSharePercent, placement, slotIndex, bannerSignature]);

    const matchingCustomBanner = selectedBanner;
    const shouldShowCustom =
      !!isPlacementEnabled &&
      !!matchingCustomBanner &&
      (preferCustom || admobFailed);

    // Record impression once per displayed custom banner
    useEffect(() => {
      if (shouldShowCustom && matchingCustomBanner?.id) {
        if (recordedBannerIdRef.current !== matchingCustomBanner.id) {
          recordedBannerIdRef.current = matchingCustomBanner.id;
          userApi.recordBannerImpression(matchingCustomBanner.id).catch(() => {});
        }
      }
    }, [shouldShowCustom, matchingCustomBanner?.id]);

    if (!loaded || !isPlacementEnabled) return null;

    if (shouldShowCustom && matchingCustomBanner) {
      const isLarge = variant === 'large';
      return (
        <View style={[styles.adContainer, styles.customBannerBorder, style]}>
          <View style={styles.adHeader}>
            <View style={[styles.adBadge, { backgroundColor: colors.promoBadgeBg }]}>
              <Text style={[styles.adBadgeText, { color: colors.promoBadgeText }]}>PROMO</Text>
            </View>
            <Text style={styles.adMetaText}>Sponsored Partner</Text>
          </View>

          <TouchableOpacity
            style={[styles.adContentBox, isLarge && styles.adContentBoxLarge]}
            activeOpacity={0.85}
            onPress={() => {
              userApi.recordBannerClick(matchingCustomBanner.id).catch(() => {});
              if (matchingCustomBanner.targetUrl) {
                Linking.openURL(matchingCustomBanner.targetUrl).catch(() => {});
              }
            }}
          >
            {matchingCustomBanner.imageUrl ? (
              <Image
                source={{ uri: matchingCustomBanner.imageUrl }}
                style={isLarge ? styles.customBannerImageLarge : styles.customBannerImage}
                resizeMode="cover"
              />
            ) : (
              <View
                style={[
                  styles.adIconBox,
                  isLarge && styles.adIconBoxLarge,
                  { backgroundColor: colors.promoBg, borderColor: colors.promoBorder },
                ]}
              >
                <Ionicons name="megaphone-outline" size={isLarge ? 28 : 20} color={colors.promoBadgeText} />
              </View>
            )}

            <View style={{ flex: 1, marginLeft: 12 }}>
              <Text style={[styles.adHeadline, isLarge && { fontSize: 15 }]} numberOfLines={isLarge ? 2 : 1}>
                {matchingCustomBanner.title}
              </Text>
              <Text style={[styles.adDescription, isLarge && { fontSize: 13, marginTop: 4 }]} numberOfLines={isLarge ? 3 : 1}>
                {matchingCustomBanner.description}
              </Text>
            </View>

            <View style={[styles.adActionPill, { backgroundColor: colors.promoActionBg }]}>
              <Text style={styles.adActionText}>Open</Text>
            </View>
          </TouchableOpacity>
        </View>
      );
    }

    // 4. Real Google AdMob Banner (Native Build)
    if (adConfig.adProvider === 'custom') return null;

    const BannerAd = MobileAdsModule?.BannerAd;
    const BannerAdSize = MobileAdsModule?.BannerAdSize;

    if (BannerAd && BannerAdSize && bannerId && !admobFailed) {
      const adSize =
        variant === 'large'
          ? BannerAdSize.MEDIUM_RECTANGLE
          : BannerAdSize.ANCHORED_ADAPTIVE_BANNER;

      return (
        <View style={[styles.admobWrapper, variant === 'large' && styles.admobLargeWrapper, style]}>
          <BannerAd
            key={bannerId}
            unitId={bannerId}
            size={adSize}
            requestOptions={{ requestNonPersonalizedAdsOnly: false }}
            onAdFailedToLoad={(err: any) => {
              console.warn('AdMob Banner failed to load:', err?.message || err);
              setAdmobFailed(true);
            }}
          />
        </View>
      );
    }

    // Graceful fallback if AdMob native SDK isn't loaded (e.g. Expo Go)
    if (!matchingCustomBanner) return null;
    return null;
  }
);

const styles = StyleSheet.create({
  admobWrapper: {
    marginVertical: 10,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 54,
    backgroundColor: colors.surface,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    borderColor: colors.borderLight,
    overflow: 'hidden',
  },
  admobLargeWrapper: {
    marginVertical: 14,
    paddingVertical: 8,
    minHeight: 260,
  },
  adContainer: {
    marginVertical: 10,
    backgroundColor: colors.surface,
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  customBannerBorder: {
    borderColor: colors.promoBorder,
  },
  adHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surfaceSubtle,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderLight,
  },
  adBadge: {
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: borderRadius.xs,
    marginRight: 6,
  },
  adBadgeText: {
    fontSize: 9,
    fontWeight: fontWeights.heavy,
    letterSpacing: 0.5,
  },
  adMetaText: {
    fontSize: 10,
    color: colors.textMuted,
    fontWeight: fontWeights.medium,
  },
  adContentBox: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 12,
    minHeight: 58,
  },
  adContentBoxLarge: {
    paddingVertical: 18,
    paddingHorizontal: 14,
    minHeight: 112,
  },
  customBannerImage: {
    width: 42,
    height: 42,
    borderRadius: borderRadius.md,
  },
  customBannerImageLarge: {
    width: 68,
    height: 68,
    borderRadius: borderRadius.md,
  },
  adIconBox: {
    width: 42,
    height: 42,
    borderRadius: borderRadius.md,
    backgroundColor: colors.primaryLighter,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.primaryBorder,
  },
  adIconBoxLarge: {
    width: 64,
    height: 64,
  },
  adHeadline: {
    fontSize: 13,
    fontWeight: fontWeights.bold,
    color: colors.textPrimary,
  },
  adDescription: {
    fontSize: 11,
    color: colors.textSecondary,
    marginTop: 2,
  },
  adActionPill: {
    backgroundColor: colors.primary,
    paddingVertical: 7,
    paddingHorizontal: 12,
    borderRadius: borderRadius.md,
    marginLeft: 8,
  },
  adActionText: {
    color: colors.textInverse,
    fontSize: 11,
    fontWeight: fontWeights.bold,
  },
});
