import React, { useState, useEffect, useMemo } from 'react';
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  StatusBar,
  Alert,
  Linking,
  Image,
  BackHandler,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import * as Clipboard from 'expo-clipboard';
import * as SplashScreen from 'expo-splash-screen';
import { Ionicons } from '@expo/vector-icons';
let GoogleSigninModule: any = null;
try {
  GoogleSigninModule = require('@react-native-google-signin/google-signin');
} catch {
  GoogleSigninModule = null;
}
const GoogleSignin = GoogleSigninModule?.GoogleSignin;
const statusCodes = GoogleSigninModule?.statusCodes || {};
const isSuccessResponse = GoogleSigninModule?.isSuccessResponse || (() => false);
const isErrorWithCode = GoogleSigninModule?.isErrorWithCode || (() => false);
import { userApi } from './src/api/client';
import { colors, spacing, typography } from './src/theme';
import {
  GoogleAdBanner,
  useAdConfig,
  triggerInterstitialIfReady,
} from './src/components/GoogleAdBanner';
import { HomePopupModal } from './src/components/HomePopupModal';
import { FloatingSocialMenu } from './src/components/FloatingSocialMenu';
import { getActiveSocialItems, openSocialLink } from './src/utils/socialLinks';
import {
  Category,
  Subcategory,
  CategoryEntry,
  AppConfigResponse,
  IssueReportType,
  SocialContactConfig,
} from '@mobimatch/api-contracts';

SplashScreen.preventAutoHideAsync().catch(() => {});

function HighlightedText({
  text,
  query,
  style,
}: {
  text: string;
  query: string;
  style?: any;
}) {
  const trimmed = query.trim();
  if (!trimmed) {
    return <Text style={style}>{text}</Text>;
  }
  const escaped = trimmed.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const regex = new RegExp(`(${escaped})`, 'gi');
  const parts = text.split(regex);
  return (
    <Text style={style}>
      {parts.map((part, i) =>
        i % 2 === 1 ? (
          <Text key={i} style={styles.searchHighlight}>
            {part}
          </Text>
        ) : (
          <Text key={i}>{part}</Text>
        )
      )}
    </Text>
  );
}

type Screen = 'home' | 'category' | 'report_issue' | 'profile';

const APP_VERSION = '1.0.0';

function isVersionOlder(current: string, minimum: string): boolean {
  const c = current.split('.').map((n) => parseInt(n, 10) || 0);
  const m = minimum.split('.').map((n) => parseInt(n, 10) || 0);
  for (let i = 0; i < Math.max(c.length, m.length); i++) {
    const cv = c[i] || 0;
    const mv = m[i] || 0;
    if (cv < mv) return true;
    if (cv > mv) return false;
  }
  return false;
}

function UserAppContent() {
  const [currentUser, setCurrentUser] = useState<any | null>(null);
  const [restoringSession, setRestoringSession] = useState<boolean>(true);
  const [loading, setLoading] = useState<boolean>(false);
  const [appConfig, setAppConfig] = useState<AppConfigResponse | null>(null);
  const [currentScreen, setCurrentScreen] = useState<Screen>('home');
  const [socialConfig, setSocialConfig] = useState<SocialContactConfig | null>(null);
  const adConfig = useAdConfig();

  // Demo & Profile Form States
  const [demoEmailInput, setDemoEmailInput] = useState('test@mobimatch.local');
  const [phoneInput, setPhoneInput] = useState('');
  const [shopNameInput, setShopNameInput] = useState('');
  const [cityInput, setCityInput] = useState('');
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [privacyAccepted, setPrivacyAccepted] = useState(false);

  // Profile Edit States
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [editPhone, setEditPhone] = useState('');
  const [editShopName, setEditShopName] = useState('');
  const [editCity, setEditCity] = useState('');

  // Home Screen: Categories & Category-Name Search
  const [categories, setCategories] = useState<Category[]>([]);
  const [categorySearch, setCategorySearch] = useState('');

  // Category Screen: Selected Category, Optional Subcategories & Scoped Plain-Text Entries
  const [selectedCategory, setSelectedCategory] = useState<Category | null>(null);
  const [subcategories, setSubcategories] = useState<Subcategory[]>([]);
  const [selectedSubcategory, setSelectedSubcategory] = useState<Subcategory | null>(null);
  const [entries, setEntries] = useState<CategoryEntry[]>([]);
  const [entriesLoading, setEntriesLoading] = useState<boolean>(false);
  const [entrySearch, setEntrySearch] = useState('');
  const [copiedEntryId, setCopiedEntryId] = useState<string | null>(null);

  // Issue Report Form States
  const [reportType, setReportType] = useState<IssueReportType>('incorrect_information');
  const [reportDescription, setReportDescription] = useState('');
  const [reportEntryId, setReportEntryId] = useState<string | null>(null);

  // Initial Config & Session Restoration
  useEffect(() => {
    let active = true;
    Promise.allSettled([userApi.getAppConfig(), userApi.restoreSession()]).then(
      ([configResult, sessionResult]) => {
        if (!active) return;
        if (configResult.status === 'fulfilled' && configResult.value) {
          setAppConfig(configResult.value);
        }
        if (sessionResult.status === 'fulfilled' && sessionResult.value) {
          setCurrentUser(sessionResult.value);
        }
        setRestoringSession(false);
        SplashScreen.hideAsync().catch(() => {});
      }
    );
    return () => {
      active = false;
    };
  }, []);

  // Native Android hardware back button handling
  useEffect(() => {
    const onBackPress = () => {
      if (!currentUser || !currentUser.isProfileComplete) return false;
      if (currentScreen === 'report_issue') {
        setCurrentScreen(selectedCategory ? 'category' : 'home');
        return true;
      }
      if (currentScreen === 'category' && selectedSubcategory && selectedCategory) {
        setSelectedSubcategory(null);
        setEntrySearch('');
        setEntriesLoading(true);
        userApi
          .getCategoryEntries(selectedCategory.id, undefined, 'none')
          .then((data) => setEntries(Array.isArray(data) ? data : []))
          .catch(() => {})
          .finally(() => setEntriesLoading(false));
        return true;
      }
      if (currentScreen === 'category' || currentScreen === 'profile') {
        setCurrentScreen('home');
        setSelectedCategory(null);
        setSelectedSubcategory(null);
        setSubcategories([]);
        setEntrySearch('');
        return true;
      }
      return false;
    };
    const sub = BackHandler.addEventListener('hardwareBackPress', onBackPress);
    return () => sub.remove();
  }, [currentUser, currentScreen, selectedCategory, selectedSubcategory]);

  // Configure Google Sign-In
  useEffect(() => {
    if (GoogleSignin?.configure) {
      GoogleSignin.configure({
        webClientId: process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID || undefined,
        offlineAccess: false,
      });
    }
  }, []);

  // Preload active categories & social config when authenticated
  useEffect(() => {
    if (currentUser) {
      loadCategories();
      userApi
        .getSocialConfig()
        .then((cfg) => setSocialConfig(cfg))
        .catch(() => {});
      setEditPhone(currentUser.phone || '');
      setEditShopName(currentUser.shopName || '');
      setEditCity(currentUser.city || '');
    }
  }, [currentUser]);

  // Auth Handler (Native Google Sign-In)
  const handleSignIn = async () => {
    if (!GoogleSignin) {
      Alert.alert(
        'Native Build Required',
        'Google Sign-In is not available in Expo Go. Please use Demo Login or install the EAS native APK build.'
      );
      return;
    }
    const webClientId = process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID;
    if (!webClientId) {
      Alert.alert(
        'Google Sign-In Not Configured',
        'EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID is missing. Add your Google Web Client ID in .env and rebuild the APK.'
      );
      return;
    }

    setLoading(true);
    try {
      await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
      const response = await GoogleSignin.signIn();
      if (!isSuccessResponse(response)) return;

      const idToken = response.data.idToken;
      if (!idToken) {
        Alert.alert('Sign In Error', 'Google did not return an ID token. Check your Web Client ID.');
        return;
      }

      const res = await userApi.googleAuth(idToken);
      setCurrentUser(res.user);
    } catch (err: any) {
      if (isErrorWithCode(err)) {
        if (err.code === statusCodes.SIGN_IN_CANCELLED) return;
        if (err.code === statusCodes.IN_PROGRESS) {
          Alert.alert('Sign In', 'Google Sign-In is already in progress.');
          return;
        }
        if (err.code === statusCodes.PLAY_SERVICES_NOT_AVAILABLE) {
          Alert.alert(
            'Play Services Required',
            'Google Play Services is not available or needs an update.'
          );
          return;
        }
      }
      Alert.alert('Sign In Error', err.message || 'Failed to sign in with Google');
    } finally {
      setLoading(false);
    }
  };

  const handleCompleteProfile = async () => {
    if (!phoneInput.trim() || !shopNameInput.trim() || !cityInput.trim()) {
      Alert.alert('Incomplete Profile', 'Please fill in all profile fields');
      return;
    }
    if (!termsAccepted || !privacyAccepted) {
      Alert.alert(
        'Legal Acceptance Required',
        'Please accept both Terms & Conditions and Privacy Policy'
      );
      return;
    }

    setLoading(true);
    try {
      const updated = await userApi.completeProfile({
        phone: phoneInput.trim(),
        shopName: shopNameInput.trim(),
        city: cityInput.trim(),
        termsAccepted: true,
        privacyAccepted: true,
      });
      setCurrentUser(updated);
    } catch (err: any) {
      Alert.alert('Profile Error', err.message || 'Failed to complete profile');
    } finally {
      setLoading(false);
    }
  };

  const handleSaveProfile = async () => {
    if (!editPhone.trim() || !editShopName.trim() || !editCity.trim()) {
      Alert.alert('Required Fields', 'Please fill in phone, shop name, and city');
      return;
    }
    setLoading(true);
    try {
      const updated = await userApi.updateProfile({
        phone: editPhone.trim(),
        shopName: editShopName.trim(),
        city: editCity.trim(),
      });
      setCurrentUser(updated);
      setIsEditingProfile(false);
      Alert.alert('Success', 'Your workshop profile has been updated.');
    } catch (err: any) {
      Alert.alert('Update Error', err.message || 'Failed to update profile');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteAccount = () => {
    Alert.alert(
      'Delete Account Permanently',
      'This will deactivate and anonymize your account and revoke all sessions. This action cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete Permanently',
          style: 'destructive',
          onPress: async () => {
            setLoading(true);
            try {
              await userApi.deleteAccount();
              await GoogleSignin?.signOut?.().catch(() => {});
              setCurrentUser(null);
              Alert.alert('Account Deleted', 'Your account has been permanently deleted.');
            } catch (err: any) {
              Alert.alert('Error', err.message || 'Failed to delete account');
            } finally {
              setLoading(false);
            }
          },
        },
      ]
    );
  };

  const loadCategories = async () => {
    try {
      const data = await userApi.getCategories();
      setCategories(Array.isArray(data) ? data : []);
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Failed to load categories');
    }
  };

  const openCategory = async (category: Category) => {
    setSelectedCategory(category);
    setSelectedSubcategory(null);
    setSubcategories([]);
    setEntrySearch('');
    setEntries([]);
    setCurrentScreen('category');
    setEntriesLoading(true);
    triggerInterstitialIfReady(adConfig);
    try {
      const [subsData, directEntriesData] = await Promise.all([
        userApi.getCategorySubcategories(category.id),
        userApi.getCategoryEntries(category.id, undefined, 'none'),
      ]);
      setSubcategories(Array.isArray(subsData) ? subsData : []);
      setEntries(Array.isArray(directEntriesData) ? directEntriesData : []);
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Failed to load category');
    } finally {
      setEntriesLoading(false);
    }
  };

  const openSubcategory = async (sub: Subcategory) => {
    if (!selectedCategory) return;
    setSelectedSubcategory(sub);
    setEntrySearch('');
    setEntries([]);
    setEntriesLoading(true);
    try {
      const data = await userApi.getCategoryEntries(selectedCategory.id, undefined, sub.id);
      setEntries(Array.isArray(data) ? data : []);
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Failed to load entries');
    } finally {
      setEntriesLoading(false);
    }
  };

  // Copy complete original plain-text entry (never split or modified)
  const handleCopyEntry = async (entry: CategoryEntry) => {
    try {
      await Clipboard.setStringAsync(entry.content);
      setCopiedEntryId(entry.id);
      setTimeout(() => {
        setCopiedEntryId((prev) => (prev === entry.id ? null : prev));
      }, 2200);
    } catch {
      Alert.alert('Copy Error', 'Unable to copy to clipboard.');
    }
  };

  // Alphabetical Category Filtering (Home Screen searches ONLY category names)
  const filteredCategories = useMemo(() => {
    const q = categorySearch.trim().toLowerCase();
    const sorted = [...categories].sort((a, b) => a.name.localeCompare(b.name));
    if (!q) return sorted;
    return sorted.filter((c) => c.name.toLowerCase().includes(q));
  }, [categories, categorySearch]);

  // Alphabetical Subcategory Filtering (inside selected Category)
  const filteredSubcategories = useMemo(() => {
    const q = entrySearch.trim().toLowerCase();
    const sorted = [...subcategories].sort((a, b) => a.name.localeCompare(b.name));
    if (!q) return sorted;
    return sorted.filter((s) => s.name.toLowerCase().includes(q));
  }, [subcategories, entrySearch]);

  // Category-Scoped Entry Filtering (Category Screen searches ONLY entries in selected category/subcategory)
  const filteredEntries = useMemo(() => {
    const q = entrySearch.trim().toLowerCase();
    if (!q) return entries;
    return entries.filter((e) => e.content.toLowerCase().includes(q));
  }, [entries, entrySearch]);

  // ==========================================
  // Render: Maintenance Screen
  // ==========================================
  if (appConfig?.isMaintenanceMode) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.centerCard}>
          <Text style={[typography.h1, { color: colors.warning, marginBottom: 12 }]}>
            Maintenance Mode
          </Text>
          <Text style={[typography.body, { textAlign: 'center' }]}>
            {appConfig.maintenanceMessage}
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  // ==========================================
  // Render: Force Update Required Screen
  // ==========================================
  if (appConfig?.minUserAppVersion && isVersionOlder(APP_VERSION, appConfig.minUserAppVersion)) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.centerCard}>
          <Text style={[typography.h1, { color: colors.primary, marginBottom: 12 }]}>
            Update Required
          </Text>
          <Text style={[typography.bodySecondary, { textAlign: 'center', marginBottom: 24 }]}>
            A newer version ({appConfig.latestUserAppVersion}) of MobiMatch is required to continue.
          </Text>
          <TouchableOpacity
            style={[styles.button, { backgroundColor: colors.primary }]}
            onPress={() => {
              if (appConfig.userAppUpdateUrl) {
                Linking.openURL(appConfig.userAppUpdateUrl).catch(() => {});
              }
            }}
          >
            <Text style={[typography.button, { color: '#fff' }]}>Update App</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  // ==========================================
  // Render: Branded Startup Splash Screen
  // ==========================================
  if (restoringSession) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: '#071A3E' }]}>
        <StatusBar barStyle="light-content" />
        <View style={styles.centerCard}>
          <Image
            source={require('./assets/splash.png')}
            style={styles.splashLogo}
            resizeMode="contain"
          />
          <ActivityIndicator size="small" color="#38BDF8" style={{ marginTop: 16 }} />
        </View>
      </SafeAreaView>
    );
  }

  // ==========================================
  // Render: Sign-In Screen
  // ==========================================
  if (!currentUser) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.centerCard}>
          <Text style={[typography.h1, { color: colors.primary, marginBottom: 4 }]}>
            MobiMatch
          </Text>
          <Text style={styles.brandingSubtitle}>Mobimatch by jhankar mobile</Text>
          <Text style={[typography.bodySecondary, { textAlign: 'center', marginBottom: 28 }]}>
            Search spare-part compatibility lists by category in seconds
          </Text>

          <TouchableOpacity
            style={styles.googleBtn}
            activeOpacity={0.85}
            onPress={handleSignIn}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color={colors.primary} />
            ) : (
              <>
                <Image
                  source={require('./assets/google-g.png')}
                  style={styles.googleBtnIcon}
                  resizeMode="contain"
                />
                <Text style={styles.googleBtnText}>Continue with Google</Text>
              </>
            )}
          </TouchableOpacity>

          {appConfig?.demoMode && (
            <View
              style={{
                width: '100%',
                marginTop: 22,
                paddingTop: 18,
                borderTopWidth: 1,
                borderTopColor: colors.border,
              }}
            >
              <Text style={[styles.label, { textAlign: 'center', marginBottom: 8 }]}>
                Demo / Reviewer Access
              </Text>
              <TextInput
                style={[styles.input, { marginBottom: 10 }]}
                value={demoEmailInput}
                onChangeText={setDemoEmailInput}
                placeholder="test@mobimatch.local"
                autoCapitalize="none"
                keyboardType="email-address"
              />
              <TouchableOpacity
                style={[styles.outlineBtn, { borderColor: colors.primary }]}
                disabled={loading}
                onPress={async () => {
                  setLoading(true);
                  try {
                    const res = await userApi.demoLogin(demoEmailInput.trim());
                    setCurrentUser(res.user);
                  } catch (err: any) {
                    Alert.alert('Demo Sign In Error', err.message || 'Demo login failed');
                  } finally {
                    setLoading(false);
                  }
                }}
              >
                <Text style={[styles.outlineBtnText, { color: colors.primary }]}>
                  Demo Sign In (No Password)
                </Text>
              </TouchableOpacity>
            </View>
          )}
        </View>

        <View style={styles.appFooter}>
          <Text style={styles.footerText}>
            crafted by{' '}
            <Text
              style={styles.footerLink}
              onPress={() => Linking.openURL('https://laughingdev.com')}
            >
              laughingdev
            </Text>
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  // ==========================================
  // Render: Profile Completion Screen
  // ==========================================
  if (!currentUser.isProfileComplete) {
    return (
      <SafeAreaView style={styles.container}>
        <ScrollView contentContainerStyle={styles.scrollCenter}>
          <Text style={[typography.h1, { marginBottom: 8 }]}>Complete Your Profile</Text>
          <Text style={[typography.bodySecondary, { marginBottom: 24 }]}>
            Welcome, {currentUser.name}. Please complete your workshop details to continue.
          </Text>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Phone Number *</Text>
            <TextInput
              style={styles.input}
              placeholder="+91 9876543210"
              value={phoneInput}
              onChangeText={setPhoneInput}
              keyboardType="phone-pad"
            />
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Shop / Business Name *</Text>
            <TextInput
              style={styles.input}
              placeholder="e.g. Star Mobile Care"
              value={shopNameInput}
              onChangeText={setShopNameInput}
            />
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>City *</Text>
            <TextInput
              style={styles.input}
              placeholder="e.g. Mumbai"
              value={cityInput}
              onChangeText={setCityInput}
            />
          </View>

          <View style={styles.checkboxRow}>
            <TouchableOpacity
              style={[styles.checkbox, termsAccepted && styles.checkboxActive]}
              onPress={() => setTermsAccepted(!termsAccepted)}
              activeOpacity={0.8}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: termsAccepted }}
            >
              {termsAccepted && <Text style={styles.checkboxTick}>✓</Text>}
            </TouchableOpacity>
            <Text style={[typography.bodySecondary, { flex: 1 }]}>
              <Text onPress={() => setTermsAccepted(!termsAccepted)}>I accept the </Text>
              <Text
                style={{ color: colors.primary, fontWeight: '600', textDecorationLine: 'underline' }}
                onPress={() => {
                  const url =
                    appConfig?.termsUrl ||
                    'https://mobimatch-backend-gw7a.onrender.com/terms';
                  Linking.openURL(url).catch(() =>
                    Alert.alert('Unable to Open Link', 'Could not open Terms & Conditions.')
                  );
                }}
              >
                Terms & Conditions
              </Text>
            </Text>
          </View>

          <View style={styles.checkboxRow}>
            <TouchableOpacity
              style={[styles.checkbox, privacyAccepted && styles.checkboxActive]}
              onPress={() => setPrivacyAccepted(!privacyAccepted)}
              activeOpacity={0.8}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: privacyAccepted }}
            >
              {privacyAccepted && <Text style={styles.checkboxTick}>✓</Text>}
            </TouchableOpacity>
            <Text style={[typography.bodySecondary, { flex: 1 }]}>
              <Text onPress={() => setPrivacyAccepted(!privacyAccepted)}>I accept the </Text>
              <Text
                style={{ color: colors.primary, fontWeight: '600', textDecorationLine: 'underline' }}
                onPress={() => {
                  const url =
                    appConfig?.privacyPolicyUrl ||
                    'https://mobimatch-backend-gw7a.onrender.com/privacy';
                  Linking.openURL(url).catch(() =>
                    Alert.alert('Unable to Open Link', 'Could not open Privacy Policy.')
                  );
                }}
              >
                Privacy Policy
              </Text>
            </Text>
          </View>

          <TouchableOpacity
            style={[styles.button, { backgroundColor: colors.primary, marginTop: 16 }]}
            onPress={handleCompleteProfile}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={[typography.button, { color: '#fff' }]}>Complete Registration</Text>
            )}
          </TouchableOpacity>
        </ScrollView>
      </SafeAreaView>
    );
  }

  // ==========================================
  // Render: Main App Navigation & Screens
  // ==========================================
  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" />

      {/* Top Header */}
      <View style={styles.header}>
        {currentScreen !== 'home' ? (
          <TouchableOpacity
            style={styles.headerHomeBtn}
            activeOpacity={0.75}
            onPress={() => {
              if (currentScreen === 'report_issue' && selectedCategory) {
                setCurrentScreen('category');
              } else if (currentScreen === 'category' && selectedSubcategory && selectedCategory) {
                setSelectedSubcategory(null);
                setEntrySearch('');
                setEntriesLoading(true);
                userApi
                  .getCategoryEntries(selectedCategory.id, undefined, 'none')
                  .then((data) => setEntries(Array.isArray(data) ? data : []))
                  .catch(() => {})
                  .finally(() => setEntriesLoading(false));
              } else {
                setCurrentScreen('home');
                setSelectedCategory(null);
                setSelectedSubcategory(null);
                setSubcategories([]);
                setEntrySearch('');
              }
            }}
          >
            <Ionicons name="arrow-back" size={18} color={colors.primary} />
            <Text style={styles.headerHomeBtnText}>
              {currentScreen === 'report_issue' && selectedCategory
                ? 'Back'
                : currentScreen === 'category' && selectedSubcategory
                  ? selectedCategory?.name || 'Back'
                  : 'Home'}
            </Text>
          </TouchableOpacity>
        ) : (
          <TouchableOpacity
            style={{ flexDirection: 'row', alignItems: 'center' }}
            onPress={() => {
              setCurrentScreen('home');
              setSelectedCategory(null);
              setEntrySearch('');
            }}
          >
            <Text style={[typography.h2, { color: colors.primary, fontWeight: '800' }]}>
              MobiMatch
            </Text>
          </TouchableOpacity>
        )}

        {currentScreen === 'home' ? (
          <TouchableOpacity
            style={styles.profileHeaderBtn}
            onPress={() => setCurrentScreen('profile')}
          >
            <View style={styles.profileHeaderAvatar}>
              <Text style={styles.profileHeaderAvatarText}>
                {currentUser.name ? currentUser.name.charAt(0).toUpperCase() : 'U'}
              </Text>
            </View>
            <Text style={styles.profileHeaderName}>
              {currentUser.name?.split(' ')[0] || 'Profile'}
            </Text>
          </TouchableOpacity>
        ) : (
          <Text style={[typography.h3, { color: colors.textSecondary }]} numberOfLines={1}>
            {currentScreen === 'profile'
              ? 'My Profile'
              : currentScreen === 'report_issue'
                ? 'Report Issue'
                : selectedCategory?.name || 'Category'}
          </Text>
        )}
      </View>

      {/* Main Content */}
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
      <ScrollView
        style={styles.content}
        contentContainerStyle={{ paddingBottom: 32 }}
        keyboardShouldPersistTaps="handled"
      >
        {/* Screen 1: Home Screen (Categories Browse + Category Name Search) */}
        {currentScreen === 'home' && (
          <View>
            <View style={styles.brandHeroHeader}>
              <Text style={styles.brandHeroTitle}>MobiMatch</Text>
              <Text style={styles.brandHeroTagline}>Mobimatch by jhankar mobile</Text>
            </View>

            {/* Search Categories Input */}
            <View style={styles.searchBarContainer}>
              <Ionicons name="search" size={18} color={colors.textMuted} style={{ marginRight: 8 }} />
              <TextInput
                style={styles.searchInput}
                placeholder="Search categories (e.g. Battery, Display)..."
                placeholderTextColor={colors.textMuted}
                value={categorySearch}
                onChangeText={setCategorySearch}
              />
              {categorySearch.length > 0 && (
                <TouchableOpacity
                  onPress={() => setCategorySearch('')}
                  style={styles.clearBtn}
                >
                  <Ionicons name="close-circle" size={18} color={colors.textMuted} />
                </TouchableOpacity>
              )}
            </View>

            {/* Home Advertisement Placement */}
            <GoogleAdBanner placement="home" slotIndex={0} />

            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 8, marginBottom: 10 }}>
              <Text style={[typography.h3]}>Categories ({filteredCategories.length})</Text>
              <TouchableOpacity
                style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}
                onPress={loadCategories}
              >
                <Ionicons name="refresh" size={14} color={colors.primary} />
                <Text style={{ color: colors.primary, fontSize: 12, fontWeight: '700' }}>Refresh</Text>
              </TouchableOpacity>
            </View>

            {filteredCategories.length === 0 ? (
              <View style={styles.noFilterBox}>
                <Text style={styles.noFilterText}>
                  {categories.length === 0
                    ? 'No active categories available yet.'
                    : `No categories match "${categorySearch}".`}
                </Text>
              </View>
            ) : (
              filteredCategories.map((cat, index) => {
                const interval = Math.max(2, adConfig.listingAdInterval || 5);
                const showInlineAd =
                  adConfig.showInListings !== false &&
                  (index + 1) % interval === 0 &&
                  index < filteredCategories.length - 1;
                return (
                  <React.Fragment key={cat.id}>
                    <TouchableOpacity
                      style={styles.listItem}
                      activeOpacity={0.75}
                      onPress={() => openCategory(cat)}
                    >
                      <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
                        <View style={styles.itemAvatar}>
                          <Ionicons name="folder-open-outline" size={20} color={colors.primary} />
                        </View>
                        <View style={{ flex: 1, marginLeft: 12 }}>
                          <HighlightedText
                            text={cat.name}
                            query={categorySearch}
                            style={{ fontWeight: '700', color: colors.textPrimary, fontSize: 15 }}
                          />
                          {cat.description ? (
                            <Text style={[typography.caption, { marginTop: 2 }]} numberOfLines={1}>
                              {cat.description}
                            </Text>
                          ) : null}
                        </View>
                      </View>
                      <Ionicons name="chevron-forward" size={18} color={colors.primary} />
                    </TouchableOpacity>
                    {showInlineAd && (
                      <GoogleAdBanner
                        placement="home"
                        variant="large"
                        slotIndex={Math.floor((index + 1) / interval)}
                      />
                    )}
                  </React.Fragment>
                );
              })
            )}
          </View>
        )}

        {/* Screen 2: Dedicated Category / Subcategory Screen */}
        {currentScreen === 'category' && selectedCategory && (
          <View>
            <Text style={[typography.h1, { marginBottom: 4 }]}>
              {selectedSubcategory
                ? `${selectedCategory.name} › ${selectedSubcategory.name}`
                : selectedCategory.name}
            </Text>
            {(selectedSubcategory?.description || selectedCategory.description) ? (
              <Text style={[typography.bodySecondary, { marginBottom: 12 }]}>
                {selectedSubcategory ? selectedSubcategory.description : selectedCategory.description}
              </Text>
            ) : null}

            {/* Search Subcategories / Entries within selected scope */}
            <View style={styles.subSearchBar}>
              <Ionicons name="search" size={18} color={colors.textMuted} style={{ marginRight: 8 }} />
              <TextInput
                style={styles.subSearchInput}
                placeholder={
                  selectedSubcategory
                    ? `Search inside ${selectedSubcategory.name}...`
                    : `Search inside ${selectedCategory.name}...`
                }
                placeholderTextColor={colors.textMuted}
                value={entrySearch}
                onChangeText={setEntrySearch}
              />
              {entrySearch.length > 0 && (
                <TouchableOpacity onPress={() => setEntrySearch('')} style={styles.subClearBtn}>
                  <Ionicons name="close-circle" size={18} color={colors.textMuted} />
                </TouchableOpacity>
              )}
            </View>

            {/* Category / Search Results Advertisement Placement (Never inside an entry) */}
            <GoogleAdBanner placement={entrySearch.trim() ? 'results' : 'catalog'} slotIndex={0} />

            {/* Optional Subcategories List (when at category level and subcategories exist) */}
            {!selectedSubcategory && subcategories.length > 0 && (
              <View style={{ marginBottom: 12 }}>
                <Text style={[typography.h3, { marginBottom: 8 }]}>
                  Subcategories ({filteredSubcategories.length})
                </Text>
                {filteredSubcategories.length === 0 ? (
                  <View style={styles.noFilterBox}>
                    <Text style={styles.noFilterText}>No matching subcategories found.</Text>
                  </View>
                ) : (
                  filteredSubcategories.map((sub) => (
                    <TouchableOpacity
                      key={sub.id}
                      style={styles.listItem}
                      activeOpacity={0.75}
                      onPress={() => openSubcategory(sub)}
                    >
                      <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
                        <View style={styles.itemAvatar}>
                          <Ionicons name="layers-outline" size={18} color={colors.primary} />
                        </View>
                        <View style={{ flex: 1, marginLeft: 12 }}>
                          <HighlightedText
                            text={sub.name}
                            query={entrySearch}
                            style={{ fontWeight: '700', color: colors.textPrimary, fontSize: 15 }}
                          />
                          {sub.description ? (
                            <Text style={[typography.caption, { marginTop: 2 }]} numberOfLines={1}>
                              {sub.description}
                            </Text>
                          ) : null}
                        </View>
                      </View>
                      <Ionicons name="chevron-forward" size={18} color={colors.primary} />
                    </TouchableOpacity>
                  ))
                )}
              </View>
            )}

            {entriesLoading ? (
              <ActivityIndicator size="large" color={colors.primary} style={{ marginTop: 28 }} />
            ) : entries.length === 0 && (selectedSubcategory !== null || subcategories.length === 0) ? (
              <View style={styles.noFilterBox}>
                <Text style={styles.noFilterText}>No entries available in this category.</Text>
              </View>
            ) : entries.length > 0 && filteredEntries.length === 0 && (selectedSubcategory !== null || subcategories.length === 0) ? (
              <View style={styles.noFilterBox}>
                <Text style={styles.noFilterText}>No matching entries found.</Text>
              </View>
            ) : entries.length > 0 ? (
              <View>
                <Text style={styles.filterCountText}>
                  Showing {filteredEntries.length} of {entries.length} entries
                </Text>
                {filteredEntries.map((entry, index) => {
                  const isCopied = copiedEntryId === entry.id;
                  const interval = Math.max(2, adConfig.listingAdInterval || 5);
                  const showInlineAd =
                    adConfig.showInListings !== false &&
                    (index + 1) % interval === 0 &&
                    index < filteredEntries.length - 1;

                  return (
                    <React.Fragment key={entry.id}>
                      <View style={styles.entryCard}>
                        {/* Complete Original Plain-Text Entry with Highlighted Search Match */}
                        <HighlightedText
                          text={entry.content}
                          query={entrySearch}
                          style={styles.entryContentText}
                        />
                        <View style={styles.entryActionsRow}>
                          <TouchableOpacity
                            style={[
                              styles.copyEntryBtn,
                              isCopied && styles.copyEntryBtnActive,
                            ]}
                            onPress={() => handleCopyEntry(entry)}
                          >
                            <Ionicons
                              name={isCopied ? 'checkmark-circle' : 'copy-outline'}
                              size={15}
                              color={isCopied ? colors.successText : colors.primary}
                              style={{ marginRight: 5 }}
                            />
                            <Text
                              style={[
                                styles.copyEntryBtnText,
                                isCopied && { color: colors.successText },
                              ]}
                            >
                              {isCopied ? 'Copied' : 'Copy'}
                            </Text>
                          </TouchableOpacity>

                          <TouchableOpacity
                            style={styles.reportEntryBtn}
                            onPress={() => {
                              setReportEntryId(entry.id);
                              setReportType('incorrect_information');
                              setReportDescription('');
                              setCurrentScreen('report_issue');
                            }}
                          >
                            <Ionicons
                              name="flag-outline"
                              size={14}
                              color={colors.textSecondary}
                              style={{ marginRight: 4 }}
                            />
                            <Text style={styles.reportEntryBtnText}>Report</Text>
                          </TouchableOpacity>
                        </View>
                      </View>
                      {showInlineAd && (
                        <GoogleAdBanner
                          placement={entrySearch.trim() ? 'results' : 'catalog'}
                          variant="large"
                          slotIndex={Math.floor((index + 1) / interval)}
                        />
                      )}
                    </React.Fragment>
                  );
                })}
              </View>
            ) : null}

            <TouchableOpacity
              style={[styles.outlineBtn, { marginTop: 14, flexDirection: 'row', justifyContent: 'center', gap: 6 }]}
              onPress={() => {
                setReportEntryId(null);
                setReportType('missing_entry');
                setReportDescription('');
                setCurrentScreen('report_issue');
              }}
            >
              <Ionicons name="alert-circle-outline" size={16} color={colors.primary} />
              <Text style={styles.outlineBtnText}>Report Missing or Wrong Entry</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Screen 3: Report Issue Screen */}
        {currentScreen === 'report_issue' && (
          <View>
            <TouchableOpacity
              style={styles.backBtn}
              onPress={() => setCurrentScreen(selectedCategory ? 'category' : 'home')}
            >
              <Text style={{ color: colors.primary, fontWeight: '700' }}>← Back</Text>
            </TouchableOpacity>

            <Text style={[typography.h2, { marginBottom: 4 }]}>Report an Issue</Text>
            {selectedCategory ? (
              <Text style={[typography.bodySecondary, { marginBottom: 14 }]}>
                Category: {selectedCategory.name}
              </Text>
            ) : null}

            <Text style={styles.label}>Issue Type</Text>
            {(
              [
                { key: 'incorrect_information', label: 'Incorrect Information' },
                { key: 'missing_entry', label: 'Missing Entry' },
                { key: 'wrong_category', label: 'Wrong Category' },
                { key: 'other', label: 'Other' },
              ] as const
            ).map((opt) => (
              <TouchableOpacity
                key={opt.key}
                style={[
                  styles.listItem,
                  reportType === opt.key && {
                    borderColor: colors.primary,
                    backgroundColor: colors.primaryLighter,
                  },
                ]}
                onPress={() => setReportType(opt.key)}
              >
                <Text style={{ fontWeight: '600', color: colors.textPrimary }}>{opt.label}</Text>
                <Text style={{ color: colors.primary, fontWeight: '800' }}>
                  {reportType === opt.key ? '✓' : ''}
                </Text>
              </TouchableOpacity>
            ))}

            <Text style={[styles.label, { marginTop: 10 }]}>Description (Optional)</Text>
            <TextInput
              style={[styles.input, { minHeight: 90, textAlignVertical: 'top', marginBottom: 16 }]}
              multiline
              placeholder="Describe what should be corrected or added..."
              value={reportDescription}
              onChangeText={setReportDescription}
            />

            <TouchableOpacity
              style={[styles.button, { backgroundColor: colors.primary }]}
              disabled={loading}
              onPress={async () => {
                setLoading(true);
                try {
                  await userApi.submitReport({
                    type: reportType,
                    categoryId: selectedCategory?.id || null,
                    entryId: reportEntryId || null,
                    description: reportDescription.trim() || null,
                  });
                  Alert.alert('Report Submitted ✓', 'Thank you for helping improve MobiMatch.');
                  setReportDescription('');
                  setReportEntryId(null);
                  setCurrentScreen(selectedCategory ? 'category' : 'home');
                } catch (err: any) {
                  Alert.alert('Error', err.message || 'Failed to submit report');
                } finally {
                  setLoading(false);
                }
              }}
            >
              {loading ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text style={[typography.button, { color: '#fff' }]}>Submit Report</Text>
              )}
            </TouchableOpacity>
          </View>
        )}

        {/* Screen 4: Profile Screen (No bottom tabs, single Home button in top header) */}
        {currentScreen === 'profile' && (
          <View>
            <View style={styles.profileHeroCard}>
              <View style={styles.profileAvatarLarge}>
                <Text style={styles.profileAvatarLargeText}>
                  {currentUser.name ? currentUser.name.charAt(0).toUpperCase() : 'U'}
                </Text>
              </View>
              <View style={{ flex: 1, marginLeft: 16 }}>
                <Text style={styles.profileHeroName}>{currentUser.name}</Text>
                <Text style={styles.profileHeroEmail}>{currentUser.email}</Text>
                <View style={styles.verifiedBadge}>
                  <Text style={styles.verifiedBadgeText}>✓ Verified Repair Partner</Text>
                </View>
              </View>
            </View>

            <View style={styles.profileSectionCard}>
              <View style={styles.profileSectionHeader}>
                <Text style={styles.profileSectionTitle}>🛠️ Workshop Details</Text>
                <TouchableOpacity
                  style={styles.profileEditToggleBtn}
                  onPress={() => setIsEditingProfile(!isEditingProfile)}
                >
                  <Text style={styles.profileEditToggleText}>
                    {isEditingProfile ? 'Cancel' : 'Edit ✏️'}
                  </Text>
                </TouchableOpacity>
              </View>

              {isEditingProfile ? (
                <View style={{ marginTop: 10 }}>
                  <View style={styles.inputGroup}>
                    <Text style={styles.label}>Shop / Business Name</Text>
                    <TextInput
                      style={styles.input}
                      placeholder="e.g. Star Mobile Care"
                      placeholderTextColor={colors.textMuted}
                      value={editShopName}
                      onChangeText={setEditShopName}
                    />
                  </View>
                  <View style={styles.inputGroup}>
                    <Text style={styles.label}>Phone Number</Text>
                    <TextInput
                      style={styles.input}
                      placeholder="e.g. +91 9876543210"
                      placeholderTextColor={colors.textMuted}
                      value={editPhone}
                      onChangeText={setEditPhone}
                      keyboardType="phone-pad"
                    />
                  </View>
                  <View style={styles.inputGroup}>
                    <Text style={styles.label}>City</Text>
                    <TextInput
                      style={styles.input}
                      placeholder="e.g. Mumbai"
                      placeholderTextColor={colors.textMuted}
                      value={editCity}
                      onChangeText={setEditCity}
                    />
                  </View>
                  <TouchableOpacity
                    style={[styles.button, { backgroundColor: colors.primary }]}
                    onPress={handleSaveProfile}
                    disabled={loading}
                  >
                    <Text style={[typography.button, { color: '#fff' }]}>Save Changes</Text>
                  </TouchableOpacity>
                </View>
              ) : (
                <View style={{ marginTop: 8 }}>
                  <View style={styles.infoRow}>
                    <Text style={styles.infoLabel}>🏪 Business / Shop</Text>
                    <Text style={styles.infoValue}>{currentUser.shopName || 'Not Set'}</Text>
                  </View>
                  <View style={styles.infoRow}>
                    <Text style={styles.infoLabel}>📞 Phone Number</Text>
                    <Text style={styles.infoValue}>{currentUser.phone || 'Not Set'}</Text>
                  </View>
                  <View style={[styles.infoRow, { borderBottomWidth: 0 }]}>
                    <Text style={styles.infoLabel}>📍 City / Location</Text>
                    <Text style={styles.infoValue}>{currentUser.city || 'Not Set'}</Text>
                  </View>
                </View>
              )}
            </View>

            <View style={styles.profileSectionCard}>
              <Text style={styles.profileSectionTitle}>📄 About MobiMatch</Text>
              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>App Version</Text>
                <Text style={styles.infoValue}>{APP_VERSION} (Android 10+)</Text>
              </View>
              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>Service Publisher</Text>
                <Text style={styles.infoValue}>Jhankar Mobile</Text>
              </View>
              <TouchableOpacity
                style={styles.actionRowItem}
                onPress={() => Linking.openURL('https://laughingdev.com')}
              >
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <Text style={styles.actionRowEmoji}>🚀</Text>
                  <Text style={styles.actionRowLabel}>Crafted by laughingdev</Text>
                </View>
                <Text style={{ color: colors.primary, fontWeight: '700' }}>Visit ↗</Text>
              </TouchableOpacity>
            </View>

            {(() => {
              const activeSocialItems = getActiveSocialItems(socialConfig);
              if (activeSocialItems.length === 0) return null;
              return (
                <View style={styles.profileSectionCard}>
                  <Text style={styles.profileSectionTitle}>💬 Connect With Us</Text>
                  {activeSocialItems.map((item) => (
                    <TouchableOpacity
                      key={item.platform}
                      style={styles.actionRowItem}
                      onPress={() => openSocialLink(item.url, item.label)}
                    >
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                        <View
                          style={{
                            width: 30,
                            height: 30,
                            borderRadius: 15,
                            backgroundColor: item.color,
                            justifyContent: 'center',
                            alignItems: 'center',
                          }}
                        >
                          <Ionicons name={item.iconName} size={16} color="#fff" />
                        </View>
                        <Text style={styles.actionRowLabel}>{item.label}</Text>
                      </View>
                      <Text style={{ color: colors.primary, fontWeight: '700' }}>Open ↗</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              );
            })()}

            <View style={styles.profileSectionCard}>
              <Text style={styles.profileSectionTitle}>🔐 Account & Session</Text>
              <TouchableOpacity
                style={[styles.button, { backgroundColor: colors.border, marginBottom: 10 }]}
                onPress={async () => {
                  await userApi.logout();
                  await GoogleSignin?.signOut?.().catch(() => {});
                  setCurrentUser(null);
                  setCurrentScreen('home');
                }}
              >
                <Text style={[typography.button, { color: colors.textPrimary }]}>
                  Sign Out Current Device
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.button, { backgroundColor: colors.border, marginBottom: 14 }]}
                onPress={async () => {
                  await userApi.logoutAll();
                  await GoogleSignin?.signOut?.().catch(() => {});
                  setCurrentUser(null);
                  setCurrentScreen('home');
                }}
              >
                <Text style={[typography.button, { color: colors.textPrimary }]}>
                  Sign Out All Devices
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.button,
                  { backgroundColor: colors.errorBg, borderWidth: 1, borderColor: colors.errorBorder },
                ]}
                onPress={handleDeleteAccount}
              >
                <Text style={[typography.button, { color: colors.error }]}>
                  Permanently Delete MobiMatch Account
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        )}

        <View style={{ height: 40 }} />
      </ScrollView>
      </KeyboardAvoidingView>

      {/* Server-Controlled Home Screen Popup */}
      <HomePopupModal visibleOnScreen={currentScreen === 'home'} />

      {/* Collapsible Floating Social Contacts (Home, Category, Report) */}
      {currentScreen !== 'profile' && (
        <FloatingSocialMenu socialConfig={socialConfig} />
      )}

      {/* Footer Branding */}
      <View style={styles.appFooter}>
        <Text style={styles.footerText}>
          crafted by{' '}
          <Text
            style={styles.footerLink}
            onPress={() => Linking.openURL('https://laughingdev.com')}
          >
            laughingdev
          </Text>
        </Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  centerCard: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: spacing.lg },
  splashLogo: { width: 96, height: 96, borderRadius: 20, marginBottom: 16 },
  scrollCenter: { padding: spacing.lg, justifyContent: 'center', flexGrow: 1 },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: 12,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  profileHeaderBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.background,
    paddingVertical: 4,
    paddingHorizontal: 10,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.border,
  },
  profileHeaderAvatar: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 6,
  },
  profileHeaderAvatarText: { color: '#fff', fontSize: 12, fontWeight: '700' },
  profileHeaderName: { fontSize: 13, fontWeight: '600', color: colors.textPrimary },
  headerHomeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingVertical: 6,
    paddingHorizontal: 12,
    backgroundColor: colors.primaryLighter,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.primaryBorder,
  },
  headerHomeBtnText: { fontSize: 13, fontWeight: '700', color: colors.primary },
  searchHighlight: {
    backgroundColor: '#FEF08A',
    color: '#0F172A',
    fontWeight: '800',
  },
  content: { flex: 1, padding: spacing.md },
  brandingSubtitle: { fontSize: 13, fontWeight: '700', color: colors.textSecondary, marginBottom: 12 },
  brandHeroHeader: { marginBottom: 12 },
  brandHeroTitle: { fontSize: 22, fontWeight: '800', color: colors.primary },
  brandHeroTagline: { fontSize: 12, fontWeight: '600', color: colors.textSecondary, marginTop: 2 },
  searchBarContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.primary,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginBottom: 8,
    elevation: 2,
  },
  searchIcon: { fontSize: 18, marginRight: 8 },
  searchInput: { flex: 1, fontSize: 15, color: colors.textPrimary, paddingVertical: 4 },
  clearBtn: { padding: 4 },
  clearBtnText: { color: colors.textMuted, fontSize: 16, fontWeight: '700' },
  subSearchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.borderDark,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginBottom: 10,
  },
  subSearchIcon: { fontSize: 16, marginRight: 8 },
  subSearchInput: { flex: 1, fontSize: 14, color: colors.textPrimary, paddingVertical: 2 },
  subClearBtn: { padding: 4 },
  subClearBtnText: { color: colors.textMuted, fontSize: 14, fontWeight: '700' },
  filterCountText: { fontSize: 12, color: colors.textSecondary, marginBottom: 10, fontWeight: '500' },
  noFilterBox: { padding: 28, alignItems: 'center', justifyContent: 'center' },
  noFilterText: { color: colors.textSecondary, fontSize: 14, textAlign: 'center' },
  backBtn: {
    paddingVertical: 8,
    paddingHorizontal: 14,
    backgroundColor: colors.primaryLighter,
    borderRadius: 8,
    alignSelf: 'flex-start',
    marginBottom: 14,
    borderWidth: 1,
    borderColor: colors.primaryBorder,
  },
  listItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: colors.surface,
    padding: 14,
    borderRadius: 10,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: colors.border,
  },
  itemAvatar: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: colors.primaryLighter,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.primaryBorder,
  },
  itemAvatarText: { fontSize: 16 },
  entryCard: {
    backgroundColor: colors.surface,
    padding: 14,
    borderRadius: 10,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: colors.border,
  },
  entryContentText: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.textPrimary,
    lineHeight: 20,
  },
  entryActionsRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 8,
    marginTop: 10,
  },
  copyEntryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 6,
    backgroundColor: colors.primaryLighter,
    borderWidth: 1,
    borderColor: colors.primaryBorder,
  },
  copyEntryBtnActive: {
    backgroundColor: colors.successBg,
    borderColor: colors.successBorder,
  },
  copyEntryBtnText: { fontSize: 12, fontWeight: '700', color: colors.primary },
  reportEntryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 6,
    backgroundColor: colors.surfaceSubtle,
    borderWidth: 1,
    borderColor: colors.border,
  },
  reportEntryBtnText: { fontSize: 12, fontWeight: '600', color: colors.textSecondary },
  label: { fontSize: 13, fontWeight: '600', color: colors.textSecondary, marginBottom: 6 },
  input: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.borderDark,
    borderRadius: 8,
    padding: 10,
    fontSize: 15,
  },
  inputGroup: { width: '100%', marginBottom: 14 },
  checkboxRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 12 },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 5,
    borderWidth: 2,
    borderColor: colors.primary,
    marginRight: 10,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
  },
  checkboxActive: { backgroundColor: colors.primary },
  checkboxTick: { color: colors.textInverse, fontSize: 13, fontWeight: '800', lineHeight: 16 },
  button: {
    width: '100%',
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  outlineBtn: {
    width: '100%',
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.borderDark,
    backgroundColor: colors.surface,
  },
  outlineBtnText: { fontSize: 14, fontWeight: '700', color: colors.textSecondary },
  googleBtn: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.borderDark,
    borderRadius: 10,
    paddingVertical: 13,
    paddingHorizontal: 16,
    elevation: 2,
  },
  googleBtnIcon: { width: 22, height: 22, marginRight: 12 },
  googleBtnText: { fontSize: 15, fontWeight: '700', color: colors.textPrimary },
  appFooter: {
    paddingVertical: 8,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
  },
  footerText: { fontSize: 12, color: colors.textSecondary, fontWeight: '500' },
  footerLink: { fontSize: 12, color: colors.primary, fontWeight: '700', textDecorationLine: 'underline' },
  bottomNav: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingVertical: 8,
    paddingHorizontal: 20,
    justifyContent: 'space-around',
    elevation: 8,
  },
  bottomNavItem: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 6,
    paddingHorizontal: 30,
    borderRadius: 12,
  },
  bottomNavItemActive: { backgroundColor: colors.primaryLighter },
  bottomNavIcon: { fontSize: 20, marginBottom: 2, opacity: 0.6 },
  bottomNavIconActive: { opacity: 1 },
  bottomNavLabel: { fontSize: 12, color: colors.textSecondary, fontWeight: '600' },
  bottomNavLabelActive: { color: colors.primary, fontWeight: '800' },
  profileHeroCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    padding: 16,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 14,
  },
  profileAvatarLarge: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  profileAvatarLargeText: { color: colors.textInverse, fontSize: 26, fontWeight: '800' },
  profileHeroName: { fontSize: 18, fontWeight: '800', color: colors.textPrimary },
  profileHeroEmail: { fontSize: 13, color: colors.textSecondary, marginTop: 2 },
  verifiedBadge: {
    alignSelf: 'flex-start',
    backgroundColor: colors.successBg,
    paddingVertical: 3,
    paddingHorizontal: 8,
    borderRadius: 12,
    marginTop: 6,
  },
  verifiedBadgeText: { color: colors.successText, fontSize: 11, fontWeight: '700' },
  profileSectionCard: {
    backgroundColor: colors.surface,
    padding: 16,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 14,
  },
  profileSectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  profileSectionTitle: { fontSize: 15, fontWeight: '800', color: colors.textPrimary },
  profileEditToggleBtn: {
    paddingVertical: 4,
    paddingHorizontal: 10,
    borderRadius: 6,
    backgroundColor: colors.primaryLighter,
  },
  profileEditToggleText: { fontSize: 12, fontWeight: '700', color: colors.primary },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  infoLabel: { fontSize: 13, color: colors.textSecondary, fontWeight: '500' },
  infoValue: { fontSize: 14, color: colors.textPrimary, fontWeight: '600' },
  actionRowItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
  },
  actionRowEmoji: { fontSize: 18, marginRight: 10 },
  actionRowLabel: { fontSize: 14, fontWeight: '600', color: colors.textPrimary },
});

export default function App() {
  return (
    <SafeAreaProvider>
      <UserAppContent />
    </SafeAreaProvider>
  );
}
