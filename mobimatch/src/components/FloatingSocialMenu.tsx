import React, { useState } from 'react';
import { View, TouchableOpacity, Text, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { SocialContactConfig } from '@mobimatch/api-contracts';
import { getActiveSocialItems, openSocialLink } from '../utils/socialLinks';
import { colors, borderRadius, fontWeights } from '../theme';

interface FloatingSocialMenuProps {
  socialConfig: SocialContactConfig | null;
}

export const FloatingSocialMenu: React.FC<FloatingSocialMenuProps> = ({ socialConfig }) => {
  const insets = useSafeAreaInsets();
  const [expanded, setExpanded] = useState(false);
  const items = getActiveSocialItems(socialConfig);

  if (items.length === 0) return null;

  return (
    <View style={[styles.container, { bottom: Math.max(insets.bottom, 16) + 20 }]} pointerEvents="box-none">
      {expanded && (
        <View style={styles.menuList}>
          {items.map((item) => (
            <TouchableOpacity
              key={item.platform}
              style={styles.menuItemRow}
              activeOpacity={0.85}
              onPress={() => {
                setExpanded(false);
                openSocialLink(item.url, item.label);
              }}
            >
              <View style={styles.labelPill}>
                <Text style={styles.labelText}>{item.label}</Text>
              </View>
              <View style={[styles.socialCircle, { backgroundColor: item.color }]}>
                <Ionicons name={item.iconName} size={20} color="#fff" />
              </View>
            </TouchableOpacity>
          ))}
        </View>
      )}

      <TouchableOpacity
        style={[styles.fab, expanded && styles.fabExpanded]}
        activeOpacity={0.85}
        onPress={() => setExpanded((prev) => !prev)}
        accessibilityLabel="Contact via social media"
      >
        <Ionicons
          name={expanded ? 'close' : 'chatbubble-ellipses'}
          size={24}
          color="#fff"
        />
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    right: 16,
    bottom: 20,
    alignItems: 'flex-end',
    zIndex: 50,
  },
  menuList: {
    marginBottom: 10,
    gap: 10,
    alignItems: 'flex-end',
  },
  menuItemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  labelPill: {
    backgroundColor: colors.surface,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    borderColor: colors.border,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.12,
    shadowRadius: 4,
    elevation: 3,
  },
  labelText: {
    fontSize: 12,
    fontWeight: fontWeights.bold,
    color: colors.textPrimary,
  },
  socialCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 4,
  },
  fab: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: '#25D366',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 6,
    elevation: 6,
  },
  fabExpanded: {
    backgroundColor: colors.primary,
  },
});
