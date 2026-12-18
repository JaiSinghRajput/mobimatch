import React, { useEffect, useState } from 'react';
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  Image,
  StyleSheet,
  Linking,
  Alert,
} from 'react-native';
import * as SecureStore from 'expo-secure-store';
import { Ionicons } from '@expo/vector-icons';
import { HomePopupConfig } from '@mobimatch/api-contracts';
import { userApi } from '../api/client';
import { colors, borderRadius, fontWeights } from '../theme';

const POPUP_DAILY_KEY = 'mobimatch_popup_last_shown_date';

// Session-level guard so navigating back to Home never re-opens the popup
let shownInCurrentSession = false;

interface HomePopupModalProps {
  visibleOnScreen: boolean;
}

export const HomePopupModal: React.FC<HomePopupModalProps> = ({ visibleOnScreen }) => {
  const [popupConfig, setPopupConfig] = useState<HomePopupConfig | null>(null);
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    if (!visibleOnScreen) return;

    let active = true;
    userApi
      .getPopupConfig()
      .then(async (cfg) => {
        if (!active || !cfg || !cfg.isEnabled) return;

        // Skip gracefully if admin enabled it without any content
        const hasContent = !!(
          cfg.title?.trim() ||
          cfg.description?.trim() ||
          cfg.imageUrl?.trim()
        );
        if (!hasContent) return;

        const freq = cfg.displayFrequency || 'once_per_session';

        if (freq === 'once_per_session') {
          if (shownInCurrentSession) return;
          shownInCurrentSession = true;
        } else if (freq === 'once_per_day') {
          if (shownInCurrentSession) return;
          const today = new Date().toISOString().slice(0, 10);
          const lastDate = await SecureStore.getItemAsync(POPUP_DAILY_KEY).catch(() => null);
          if (lastDate === today) {
            shownInCurrentSession = true;
            return;
          }
          await SecureStore.setItemAsync(POPUP_DAILY_KEY, today).catch(() => {});
          shownInCurrentSession = true;
        } else if (freq === 'always') {
          // Even in 'always', avoid re-opening during the exact same mount cycle after dismissal
          if (shownInCurrentSession) return;
          shownInCurrentSession = true;
        }

        if (active) {
          setPopupConfig(cfg);
          setIsOpen(true);
        }
      })
      .catch(() => {
        // Offline or API error: gracefully skip popup
      });

    return () => {
      active = false;
    };
  }, [visibleOnScreen]);

  if (!isOpen || !popupConfig || !visibleOnScreen) return null;

  const hasAction = !!(popupConfig.actionText?.trim() && popupConfig.actionUrl?.trim());

  return (
    <Modal
      visible={isOpen}
      transparent
      animationType="fade"
      onRequestClose={() => setIsOpen(false)}
    >
      <View style={styles.backdrop}>
        <View style={styles.card}>
          <TouchableOpacity
            style={styles.closeBtn}
            onPress={() => setIsOpen(false)}
            accessibilityLabel="Close announcement"
          >
            <Ionicons name="close" size={20} color={colors.textSecondary} />
          </TouchableOpacity>

          {popupConfig.imageUrl ? (
            <Image
              source={{ uri: popupConfig.imageUrl }}
              style={styles.bannerImage}
              resizeMode="cover"
            />
          ) : null}

          <View style={styles.body}>
            {popupConfig.title ? (
              <Text style={styles.title}>{popupConfig.title}</Text>
            ) : null}
            {popupConfig.description ? (
              <Text style={styles.description}>{popupConfig.description}</Text>
            ) : null}

            <View style={styles.actionsRow}>
              {hasAction && (
                <TouchableOpacity
                  style={styles.primaryBtn}
                  activeOpacity={0.85}
                  onPress={() => {
                    const url = popupConfig.actionUrl!.trim();
                    setIsOpen(false);
                    Linking.openURL(url).catch(() => {
                      Alert.alert('Unable to Open', 'Could not open the configured link.');
                    });
                  }}
                >
                  <Text style={styles.primaryBtnText}>{popupConfig.actionText}</Text>
                </TouchableOpacity>
              )}

              <TouchableOpacity
                style={[styles.secondaryBtn, !hasAction && { flex: 1 }]}
                onPress={() => setIsOpen(false)}
              >
                <Text style={styles.secondaryBtnText}>Dismiss</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.58)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  card: {
    width: '100%',
    maxWidth: 360,
    backgroundColor: colors.surface,
    borderRadius: borderRadius.xl,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colors.border,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.2,
    shadowRadius: 16,
    elevation: 10,
  },
  closeBtn: {
    position: 'absolute',
    top: 10,
    right: 10,
    zIndex: 10,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(255, 255, 255, 0.92)',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  bannerImage: {
    width: '100%',
    height: 170,
    backgroundColor: colors.surfaceSubtle,
  },
  body: {
    padding: 18,
  },
  title: {
    fontSize: 18,
    fontWeight: fontWeights.heavy,
    color: colors.textPrimary,
    marginBottom: 8,
    paddingRight: 28,
  },
  description: {
    fontSize: 14,
    lineHeight: 20,
    color: colors.textSecondary,
    marginBottom: 16,
  },
  actionsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  primaryBtn: {
    flex: 2,
    backgroundColor: colors.primary,
    paddingVertical: 11,
    paddingHorizontal: 14,
    borderRadius: borderRadius.md,
    alignItems: 'center',
  },
  primaryBtnText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: fontWeights.bold,
  },
  secondaryBtn: {
    flex: 1,
    backgroundColor: colors.surfaceSubtle,
    paddingVertical: 11,
    paddingHorizontal: 14,
    borderRadius: borderRadius.md,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  secondaryBtnText: {
    color: colors.textSecondary,
    fontSize: 14,
    fontWeight: fontWeights.semiBold,
  },
});
