import React, { useState, useEffect, useMemo } from 'react';
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  Alert,
  StatusBar,
  Image,
  Linking,
  BackHandler,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { SafeAreaProvider, SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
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
import { adminApi } from './src/api/client';
import { colors, spacing, typography } from './src/theme';
import { AppConfigResponse, splitMultilineEntries } from '@mobimatch/api-contracts';

SplashScreen.preventAutoHideAsync().catch(() => {});

type AdminTab = 'categories' | 'users' | 'reports' | 'ads' | 'engagement' | 'allowlist';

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

function AdminAppContent() {
  const insets = useSafeAreaInsets();
  const [currentUser, setCurrentUser] = useState<any | null>(null);
  const [restoringSession, setRestoringSession] = useState<boolean>(true);
  const [isAllowlisted, setIsAllowlisted] = useState<boolean>(true);
  const [loading, setLoading] = useState<boolean>(false);
  const [appConfig, setAppConfig] = useState<AppConfigResponse | null>(null);
  const [activeTab, setActiveTab] = useState<AdminTab>('categories');
  const [sidebarOpen, setSidebarOpen] = useState<boolean>(false);

  // Auth State
  const [deniedEmail, setDeniedEmail] = useState<string | null>(null);
  const [demoEmailInput, setDemoEmailInput] = useState('test@mobimatch.local');

  // Categories State
  const [categories, setCategories] = useState<any[]>([]);
  const [showCreateCategoryForm, setShowCreateCategoryForm] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');
  const [newCategoryDesc, setNewCategoryDesc] = useState('');
  const [editingCategoryId, setEditingCategoryId] = useState<string | null>(null);
  const [editingCategoryName, setEditingCategoryName] = useState('');
  const [editingCategoryDesc, setEditingCategoryDesc] = useState('');

  // Optional Subcategories State (for selected category)
  const [subcategories, setSubcategories] = useState<any[]>([]);
  const [selectedSubcategory, setSelectedSubcategory] = useState<any | null>(null);
  const [showCreateSubcategoryForm, setShowCreateSubcategoryForm] = useState(false);
  const [newSubcategoryName, setNewSubcategoryName] = useState('');
  const [newSubcategoryDesc, setNewSubcategoryDesc] = useState('');
  const [editingSubcategoryId, setEditingSubcategoryId] = useState<string | null>(null);
  const [editingSubcategoryName, setEditingSubcategoryName] = useState('');
  const [editingSubcategoryDesc, setEditingSubcategoryDesc] = useState('');

  // Category Entries State (for selected category or subcategory)
  const [selectedCategory, setSelectedCategory] = useState<any | null>(null);
  const [entries, setEntries] = useState<any[]>([]);
  const [showAddEntriesForm, setShowAddEntriesForm] = useState(false);
  const [entrySearchQuery, setEntrySearchQuery] = useState('');
  const [multilineInput, setMultilineInput] = useState('');
  const [showEntryReview, setShowEntryReview] = useState(false);
  const [editingEntryId, setEditingEntryId] = useState<string | null>(null);
  const [editingEntryContent, setEditingEntryContent] = useState('');

  // Users Tab State
  const [usersList, setUsersList] = useState<any[]>([]);
  const [userSearchQuery, setUserSearchQuery] = useState('');
  const [expandedUserId, setExpandedUserId] = useState<string | null>(null);

  // Reports & Allowlist State
  const [reportsList, setReportsList] = useState<any[]>([]);
  const [adminsList, setAdminsList] = useState<any[]>([]);
  const [newAdminEmail, setNewAdminEmail] = useState('');

  // Advertisement & Monetization States (Preserved)
  const [adSettingsData, setAdSettingsData] = useState<any>({
    adsEnabled: true,
    adProvider: 'admob',
    admobAppId: 'ca-app-pub-3940256099942544~3347511713',
    admobBannerId: 'ca-app-pub-3940256099942544/6300978111',
    admobInterstitialId: 'ca-app-pub-3940256099942544/1033173712',
    admobRewardedId: 'ca-app-pub-3940256099942544/5224354917',
    showOnHome: true,
    showOnResults: true,
    showOnCatalog: true,
    showInListings: true,
    listingAdInterval: 5,
    inHouseSharePercent: 50,
    bannerRefreshIntervalSec: 30,
  });
  const [customBannersList, setCustomBannersList] = useState<any[]>([]);
  const [adsSubMode, setAdsSubMode] = useState<'admob' | 'banners' | 'preview'>('admob');
  const [savingAdSettings, setSavingAdSettings] = useState(false);
  const [previewPlacement, setPreviewPlacement] = useState<'home' | 'results' | 'catalog'>('home');
  const [editingBannerId, setEditingBannerId] = useState<string | null>(null);
  const [bannerTitleInput, setBannerTitleInput] = useState('');
  const [bannerDescInput, setBannerDescInput] = useState('');
  const [bannerImageInput, setBannerImageInput] = useState('');
  const [bannerTargetInput, setBannerTargetInput] = useState('');
  const [bannerWeightInput, setBannerWeightInput] = useState('100');
  const [bannerPlacementSelect, setBannerPlacementSelect] = useState<
    'all' | 'home' | 'results' | 'catalog'
  >('all');
  const [creatingBanner, setCreatingBanner] = useState(false);

  // Home Screen Popup & Social Contacts State
  const [popupData, setPopupData] = useState<any>({
    isEnabled: false,
    title: '',
    description: '',
    imageUrl: '',
    actionText: '',
    actionUrl: '',
    displayFrequency: 'once_per_session',
  });
  const [savingPopup, setSavingPopup] = useState(false);
  const [socialData, setSocialData] = useState<any>({
    isEnabled: false,
    whatsappEnabled: false,
    whatsappValue: '',
    instagramEnabled: false,
    instagramUrl: '',
    telegramEnabled: false,
    telegramUrl: '',
  });
  const [savingSocial, setSavingSocial] = useState(false);

  const getTabLabel = (tab: AdminTab) => {
    switch (tab) {
      case 'categories':
        return selectedCategory ? `${selectedCategory.name} Entries` : 'Categories & Entries';
      case 'users':
        return 'Users';
      case 'reports':
        return 'Issue Reports';
      case 'allowlist':
        return 'Admin Allowlist';
      case 'ads':
        return 'Advertisement & Monetization';
      case 'engagement':
        return 'Popup & Social Contacts';
      default:
        return 'Admin Dashboard';
    }
  };

  const getTabIcon = (tab: AdminTab) => {
    switch (tab) {
      case 'categories':
        return '📂';
      case 'users':
        return '👥';
      case 'reports':
        return '⚠️';
      case 'allowlist':
        return '🛡️';
      case 'ads':
        return '📢';
      case 'engagement':
        return '💬';
      default:
        return '⚙️';
    }
  };

  // Initial Config & Session Restoration
  useEffect(() => {
    let active = true;
    Promise.allSettled([adminApi.getAppConfig(), adminApi.restoreSession()]).then(
      ([configResult, sessionResult]) => {
        if (!active) return;
        if (configResult.status === 'fulfilled' && configResult.value) {
          setAppConfig(configResult.value);
        }
        if (sessionResult.status === 'fulfilled' && sessionResult.value) {
          setCurrentUser(sessionResult.value);
          setIsAllowlisted(true);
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
      if (!currentUser) return false;
      if (sidebarOpen) {
        setSidebarOpen(false);
        return true;
      }
      if (activeTab === 'categories' && selectedSubcategory) {
        setSelectedSubcategory(null);
        setEditingEntryId(null);
        setShowAddEntriesForm(false);
        if (selectedCategory) loadEntries(selectedCategory.id, 'none');
        return true;
      }
      if (activeTab === 'categories' && selectedCategory) {
        setSelectedCategory(null);
        setSelectedSubcategory(null);
        setEditingEntryId(null);
        setShowAddEntriesForm(false);
        return true;
      }
      if (activeTab !== 'categories') {
        setActiveTab('categories');
        return true;
      }
      return false;
    };
    const sub = BackHandler.addEventListener('hardwareBackPress', onBackPress);
    return () => sub.remove();
  }, [currentUser, sidebarOpen, activeTab, selectedCategory, selectedSubcategory]);

  // Configure Google Sign-In
  useEffect(() => {
    if (GoogleSignin?.configure) {
      GoogleSignin.configure({
        webClientId: process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID || undefined,
        offlineAccess: false,
      });
    }
  }, []);

  // Fetch Tab Data
  useEffect(() => {
    if (!currentUser) return;
    if (activeTab === 'categories') loadCategories();
    if (activeTab === 'users') loadUsers();
    if (activeTab === 'reports') loadReports();
    if (activeTab === 'allowlist') loadAdmins();
    if (activeTab === 'ads') loadAds();
    if (activeTab === 'engagement') loadEngagementSettings();
  }, [currentUser, activeTab]);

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
    let selectedEmail: string | null = null;
    try {
      await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
      const response = await GoogleSignin.signIn();
      if (!isSuccessResponse(response)) return;

      selectedEmail = response.data.user.email || null;
      const idToken = response.data.idToken;
      if (!idToken) {
        Alert.alert('Sign In Error', 'Google did not return an ID token. Check your Web Client ID.');
        return;
      }

      const res = await adminApi.googleAuth(idToken);
      setCurrentUser(res.user);
      setIsAllowlisted(true);
      setDeniedEmail(null);
    } catch (err: any) {
      if (err.code === 'ADMIN_ACCESS_DENIED') {
        setDeniedEmail(selectedEmail);
        setIsAllowlisted(false);
      } else if (isErrorWithCode(err)) {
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
        Alert.alert('Sign In Error', err.message || `Google Sign-In failed (${err.code})`);
      } else {
        Alert.alert('Sign In Error', err.message || 'Failed to sign in with Google');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleSignOut = async () => {
    await adminApi.logout();
    await GoogleSignin?.signOut?.().catch(() => {});
    setCurrentUser(null);
    setSelectedCategory(null);
  };

  // Data Loaders
  const loadCategories = async () => {
    try {
      const data = await adminApi.getCategories();
      setCategories(Array.isArray(data) ? data : []);
    } catch (e: any) {
      console.warn(e.message);
    }
  };

  const loadSubcategories = async (categoryId: string) => {
    try {
      const data = await adminApi.getSubcategories(categoryId);
      setSubcategories(Array.isArray(data) ? data : []);
    } catch (e: any) {
      console.warn('Failed to load subcategories:', e.message);
    }
  };

  const loadEntries = async (categoryId: string, subcategoryId?: string) => {
    try {
      const data = await adminApi.getCategoryEntries(categoryId, subcategoryId);
      setEntries(Array.isArray(data) ? data : []);
    } catch (e: any) {
      Alert.alert('Error', e.message || 'Failed to load entries');
    }
  };

  const loadUsers = async () => {
    try {
      const data = await adminApi.getUsers();
      setUsersList(Array.isArray(data) ? data : []);
    } catch (e: any) {
      console.warn(e.message);
    }
  };

  const loadReports = async () => {
    try {
      const data = await adminApi.getReports();
      setReportsList(Array.isArray(data) ? data : []);
    } catch (e: any) {
      console.warn(e.message);
    }
  };

  const loadAdmins = async () => {
    try {
      const data = await adminApi.getAdmins();
      setAdminsList(Array.isArray(data) ? data : []);
    } catch (e: any) {
      console.warn(e.message);
    }
  };

  const loadAds = async () => {
    try {
      const [settings, banners] = await Promise.all([
        adminApi.getAdSettings().catch(() => null),
        adminApi.getCustomBanners().catch(() => []),
      ]);
      if (settings) setAdSettingsData(settings);
      if (Array.isArray(banners)) setCustomBannersList(banners);
    } catch (e: any) {
      console.warn('Failed to load ads:', e.message);
    }
  };

  const loadEngagementSettings = async () => {
    try {
      const [popup, social] = await Promise.all([
        adminApi.getPopupSettings().catch(() => null),
        adminApi.getSocialSettings().catch(() => null),
      ]);
      if (popup) setPopupData(popup);
      if (social) setSocialData(social);
    } catch (e: any) {
      console.warn('Failed to load popup/social settings:', e.message);
    }
  };

  const handleSavePopupSettings = async () => {
    setSavingPopup(true);
    try {
      const updated = await adminApi.updatePopupSettings({
        isEnabled: !!popupData.isEnabled,
        title: popupData.title || '',
        description: popupData.description || '',
        imageUrl: popupData.imageUrl?.trim() ? popupData.imageUrl.trim() : null,
        actionText: popupData.actionText?.trim() ? popupData.actionText.trim() : null,
        actionUrl: popupData.actionUrl?.trim() ? popupData.actionUrl.trim() : null,
        displayFrequency: popupData.displayFrequency || 'once_per_session',
      });
      setPopupData(updated);
      Alert.alert('Popup Saved ✓', 'Home screen popup settings updated.');
    } catch (e: any) {
      Alert.alert('Save Error', e.message || 'Failed to save popup settings');
    } finally {
      setSavingPopup(false);
    }
  };

  const handleSaveSocialSettings = async () => {
    setSavingSocial(true);
    try {
      const updated = await adminApi.updateSocialSettings({
        isEnabled: !!socialData.isEnabled,
        whatsappEnabled: !!socialData.whatsappEnabled,
        whatsappValue: socialData.whatsappValue || '',
        instagramEnabled: !!socialData.instagramEnabled,
        instagramUrl: socialData.instagramUrl || '',
        telegramEnabled: !!socialData.telegramEnabled,
        telegramUrl: socialData.telegramUrl || '',
      });
      setSocialData(updated);
      Alert.alert('Social Contacts Saved ✓', 'Floating & profile social links updated.');
    } catch (e: any) {
      Alert.alert('Save Error', e.message || 'Failed to save social contact settings');
    } finally {
      setSavingSocial(false);
    }
  };

  // Multiline Entry Preview (splits ONLY on newlines, never on '=')
  const parsedLinesPreview = useMemo(() => {
    const lines = splitMultilineEntries(multilineInput);
    const existingSet = new Set(entries.map((e) => e.content.trim().toLowerCase()));
    const seenInBatch = new Set<string>();
    return lines.map((line) => {
      const key = line.toLowerCase();
      const isDuplicate = existingSet.has(key) || seenInBatch.has(key);
      seenInBatch.add(key);
      return { content: line, isDuplicate };
    });
  }, [multilineInput, entries]);

  const handleSaveEntries = async () => {
    if (!selectedCategory) return;
    const lines = splitMultilineEntries(multilineInput);
    if (lines.length === 0) {
      Alert.alert('Empty Input', 'Enter at least one non-empty line to add entries.');
      return;
    }

    setLoading(true);
    try {
      const res = await adminApi.createCategoryEntries(
        selectedCategory.id,
        multilineInput,
        selectedSubcategory?.id || null
      );
      setMultilineInput('');
      setShowEntryReview(false);
      setShowAddEntriesForm(false);
      await loadEntries(selectedCategory.id, selectedSubcategory ? selectedSubcategory.id : 'none');
      if (selectedSubcategory) {
        await loadSubcategories(selectedCategory.id);
      }
      loadCategories();
      const skippedMsg =
        res.skippedDuplicatesCount > 0
          ? ` (${res.skippedDuplicatesCount} duplicate line(s) skipped)`
          : '';
      Alert.alert('Entries Saved ✓', `Added ${res.createdCount} entry line(s)${skippedMsg}.`);
    } catch (e: any) {
      Alert.alert('Save Error', e.message || 'Failed to add entries');
    } finally {
      setLoading(false);
    }
  };

  const handleMoveEntry = async (index: number, direction: -1 | 1) => {
    if (!selectedCategory) return;
    const targetIdx = index + direction;
    if (targetIdx < 0 || targetIdx >= entries.length) return;

    const current = entries[index];
    const swap = entries[targetIdx];
    try {
      await Promise.all([
        adminApi.updateCategoryEntry(current.id, { displayOrder: swap.displayOrder }),
        adminApi.updateCategoryEntry(swap.id, { displayOrder: current.displayOrder }),
      ]);
      loadEntries(selectedCategory.id, selectedSubcategory ? selectedSubcategory.id : 'none');
    } catch (e: any) {
      Alert.alert('Reorder Error', e.message || 'Failed to reorder entry');
    }
  };

  // Advertisement Handlers (Preserved)
  const handleSaveAdSettings = async () => {
    setSavingAdSettings(true);
    try {
      const updated = await adminApi.updateAdSettings(adSettingsData);
      setAdSettingsData(updated);
      Alert.alert('Settings Saved ✓', 'AdMob & monetization configuration applied.');
    } catch (e: any) {
      Alert.alert('Save Error', e.message || 'Failed to save ad settings');
    } finally {
      setSavingAdSettings(false);
    }
  };

  const handleLoadOfficialTestIds = () => {
    setAdSettingsData((prev: any) => ({
      ...prev,
      admobAppId: 'ca-app-pub-3940256099942544~3347511713',
      admobBannerId: 'ca-app-pub-3940256099942544/6300978111',
      admobInterstitialId: 'ca-app-pub-3940256099942544/1033173712',
      admobRewardedId: 'ca-app-pub-3940256099942544/5224354917',
    }));
    Alert.alert('Test IDs Loaded ✓', 'Official Google AdMob sample IDs loaded.');
  };

  const handleStartEditBanner = (banner: any) => {
    setEditingBannerId(banner.id);
    setBannerTitleInput(banner.title || '');
    setBannerDescInput(banner.description || '');
    setBannerTargetInput(banner.targetUrl || '');
    setBannerImageInput(banner.imageUrl || '');
    setBannerWeightInput(String(banner.weightPercent ?? 100));
    setBannerPlacementSelect((banner.placement as any) || 'all');
  };

  const handleCancelEditBanner = () => {
    setEditingBannerId(null);
    setBannerTitleInput('');
    setBannerDescInput('');
    setBannerImageInput('');
    setBannerTargetInput('');
    setBannerWeightInput('100');
    setBannerPlacementSelect('all');
  };

  const handleSaveCustomBanner = async () => {
    if (!bannerTitleInput.trim() || !bannerDescInput.trim() || !bannerTargetInput.trim()) {
      Alert.alert('Required Fields', 'Please fill in banner title, description, and target URL.');
      return;
    }
    const parsedWeight = parseInt(bannerWeightInput.trim(), 10);
    const weightPercent = Number.isNaN(parsedWeight)
      ? 100
      : Math.max(0, Math.min(100, parsedWeight));

    setCreatingBanner(true);
    try {
      const payload = {
        title: bannerTitleInput.trim(),
        description: bannerDescInput.trim(),
        imageUrl: bannerImageInput.trim() || null,
        targetUrl: bannerTargetInput.trim(),
        placement: bannerPlacementSelect,
        weightPercent,
      };
      if (editingBannerId) {
        await adminApi.updateCustomBanner(editingBannerId, payload);
        Alert.alert('Campaign Updated ✓', 'Published house promotion updated successfully.');
      } else {
        await adminApi.createCustomBanner({ ...payload, isActive: true });
        Alert.alert('Banner Created ✓', 'House promotion banner published successfully.');
      }
      handleCancelEditBanner();
      loadAds();
    } catch (e: any) {
      Alert.alert('Save Error', e.message || 'Failed to save banner');
    } finally {
      setCreatingBanner(false);
    }
  };

  const handleToggleBannerActive = async (banner: any) => {
    try {
      await adminApi.updateCustomBanner(banner.id, { isActive: !banner.isActive });
      loadAds();
    } catch (e: any) {
      Alert.alert('Error', e.message || 'Failed to toggle banner status');
    }
  };

  const handleDeleteBanner = (banner: any) => {
    Alert.alert('Delete Banner', `Are you sure you want to delete "${banner.title}"?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await adminApi.deleteCustomBanner(banner.id);
            loadAds();
          } catch (e: any) {
            Alert.alert('Error', e.message || 'Failed to delete banner');
          }
        },
      },
    ]);
  };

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
  if (appConfig?.minAdminAppVersion && isVersionOlder(APP_VERSION, appConfig.minAdminAppVersion)) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.centerCard}>
          <Text style={[typography.h1, { color: colors.primary, marginBottom: 12 }]}>
            Update Required
          </Text>
          <Text style={[typography.bodySecondary, { textAlign: 'center', marginBottom: 24 }]}>
            A newer version ({appConfig.latestAdminAppVersion}) of MobiMatch Admin is required.
          </Text>
          <TouchableOpacity
            style={[styles.button, { backgroundColor: colors.primary }]}
            onPress={() => {
              if (appConfig.adminAppUpdateUrl) {
                Linking.openURL(appConfig.adminAppUpdateUrl).catch(() => {});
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
  // Render: Access Denied Screen
  // ==========================================
  if (!isAllowlisted) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.centerCard}>
          <Text style={[typography.h1, { color: colors.error, marginBottom: 12 }]}>
            Access Denied
          </Text>
          <Text style={[typography.body, { textAlign: 'center', marginBottom: 20 }]}>
            Your Google account ({deniedEmail || 'selected account'}) is not listed on the MobiMatch
            administrator allowlist.
          </Text>
          <TouchableOpacity
            style={[styles.button, { backgroundColor: colors.primary }]}
            onPress={async () => {
              await GoogleSignin?.signOut?.().catch(() => {});
              setDeniedEmail(null);
              setIsAllowlisted(true);
            }}
          >
            <Text style={[typography.button, { color: '#fff' }]}>Try Different Account</Text>
          </TouchableOpacity>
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
          <Text style={[typography.h1, { color: colors.primary, marginBottom: 8 }]}>
            MobiMatch Admin
          </Text>
          <Text style={[typography.bodySecondary, { textAlign: 'center', marginBottom: 28 }]}>
            Administrator Portal for Category & Plain-Text Entry Management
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
                <Text style={styles.googleBtnText}>Sign In with Google</Text>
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
                style={[
                  styles.button,
                  {
                    backgroundColor: colors.surfaceSubtle,
                    borderWidth: 1,
                    borderColor: colors.primary,
                  },
                ]}
                disabled={loading}
                onPress={async () => {
                  setLoading(true);
                  try {
                    const res = await adminApi.demoLogin(demoEmailInput.trim());
                    setCurrentUser(res.user);
                    setIsAllowlisted(true);
                    setDeniedEmail(null);
                  } catch (err: any) {
                    Alert.alert('Demo Sign In Error', err.message || 'Demo login failed');
                  } finally {
                    setLoading(false);
                  }
                }}
              >
                <Text style={[typography.button, { color: colors.primary }]}>
                  Demo Sign In (No Password)
                </Text>
              </TouchableOpacity>
            </View>
          )}
        </View>
      </SafeAreaView>
    );
  }

  // ==========================================
  // Render: Main Admin Dashboard
  // ==========================================
  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" />

      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <TouchableOpacity
            style={styles.bigHamburgerBtn}
            onPress={() => setSidebarOpen(true)}
            accessibilityLabel="Open Navigation Menu"
          >
            <View style={styles.bigHamburgerBar} />
            <View style={styles.bigHamburgerBar} />
            <View style={styles.bigHamburgerBar} />
          </TouchableOpacity>
          <View style={{ marginLeft: 14, flexShrink: 1 }}>
            <Text style={styles.headerTitle}>MobiMatch Admin</Text>
            <Text style={styles.headerSubtitle} numberOfLines={1}>
              {getTabIcon(activeTab)} {getTabLabel(activeTab)}
            </Text>
          </View>
        </View>

        <View style={styles.headerRightBadge}>
          <View style={styles.statusDot} />
          <Text style={styles.headerRightEmail} numberOfLines={1}>
            {currentUser.email?.split('@')[0]}
          </Text>
        </View>
      </View>

      {/* Collapsible Sidebar Drawer */}
      {sidebarOpen && (
        <View style={styles.sidebarOverlay}>
          <TouchableOpacity
            style={styles.sidebarBackdrop}
            activeOpacity={1}
            onPress={() => setSidebarOpen(false)}
          />
          <View style={[styles.sidebarDrawer, { paddingBottom: Math.max(insets.bottom, 24) + 16 }]}>
            <View style={styles.sidebarHeader}>
              <View>
                <Text style={styles.sidebarAppTitle}>MobiMatch Admin</Text>
                <View style={styles.statusRow}>
                  <View style={styles.statusDot} />
                  <Text style={styles.statusOnlineText}>Authenticated Session</Text>
                </View>
              </View>
              <TouchableOpacity
                style={styles.sidebarCloseBtn}
                onPress={() => setSidebarOpen(false)}
              >
                <Text style={styles.sidebarCloseText}>✕</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.sidebarUserCard}>
              <View style={styles.sidebarAvatar}>
                <Text style={styles.sidebarAvatarText}>
                  {currentUser.email ? currentUser.email.charAt(0).toUpperCase() : 'A'}
                </Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.sidebarUserEmail} numberOfLines={1}>
                  {currentUser.email}
                </Text>
                <Text style={styles.sidebarUserRole}>Administrator</Text>
              </View>
            </View>

            <ScrollView style={styles.sidebarNavScroll} showsVerticalScrollIndicator={false}>
              <Text style={styles.navSectionHeader}>CONTENT</Text>
              <TouchableOpacity
                style={[styles.navItem, activeTab === 'categories' && styles.navItemActive]}
                onPress={() => {
                  setActiveTab('categories');
                  setSelectedCategory(null);
                  setSidebarOpen(false);
                }}
              >
                <Text style={styles.navItemIcon}>📂</Text>
                <View style={{ flex: 1 }}>
                  <Text
                    style={[
                      styles.navItemText,
                      activeTab === 'categories' && styles.navItemTextActive,
                    ]}
                  >
                    Categories & Entries
                  </Text>
                  <Text style={styles.navItemDesc}>Manage categories & plain-text entries</Text>
                </View>
                {activeTab === 'categories' && <View style={styles.activePill} />}
              </TouchableOpacity>

              <Text style={styles.navSectionHeader}>MODERATION & USERS</Text>
              {[
                { key: 'users', label: 'Users', icon: '👥', desc: 'User stats, profiles & status' },
                { key: 'reports', label: 'Issue Reports', icon: '⚠️', desc: 'Category & entry reports' },
              ].map((item) => (
                <TouchableOpacity
                  key={item.key}
                  style={[styles.navItem, activeTab === item.key && styles.navItemActive]}
                  onPress={() => {
                    setActiveTab(item.key as AdminTab);
                    setSidebarOpen(false);
                  }}
                >
                  <Text style={styles.navItemIcon}>{item.icon}</Text>
                  <View style={{ flex: 1 }}>
                    <Text
                      style={[
                        styles.navItemText,
                        activeTab === item.key && styles.navItemTextActive,
                      ]}
                    >
                      {item.label}
                    </Text>
                    <Text style={styles.navItemDesc}>{item.desc}</Text>
                  </View>
                  {activeTab === item.key && <View style={styles.activePill} />}
                </TouchableOpacity>
              ))}

              <Text style={styles.navSectionHeader}>MONETIZATION & ENGAGEMENT</Text>
              <TouchableOpacity
                style={[styles.navItem, activeTab === 'ads' && styles.navItemActive]}
                onPress={() => {
                  setActiveTab('ads');
                  setSidebarOpen(false);
                }}
              >
                <Text style={styles.navItemIcon}>📢</Text>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.navItemText, activeTab === 'ads' && styles.navItemTextActive]}>
                    Ads & Monetization
                  </Text>
                  <Text style={styles.navItemDesc}>Google AdMob & house banners</Text>
                </View>
                {activeTab === 'ads' && <View style={styles.activePill} />}
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.navItem, activeTab === 'engagement' && styles.navItemActive]}
                onPress={() => {
                  setActiveTab('engagement');
                  setSidebarOpen(false);
                }}
              >
                <Text style={styles.navItemIcon}>💬</Text>
                <View style={{ flex: 1 }}>
                  <Text
                    style={[
                      styles.navItemText,
                      activeTab === 'engagement' && styles.navItemTextActive,
                    ]}
                  >
                    Popup & Social
                  </Text>
                  <Text style={styles.navItemDesc}>Home popup & social contacts</Text>
                </View>
                {activeTab === 'engagement' && <View style={styles.activePill} />}
              </TouchableOpacity>

              <Text style={styles.navSectionHeader}>SECURITY & ACCESS</Text>
              <TouchableOpacity
                style={[styles.navItem, activeTab === 'allowlist' && styles.navItemActive]}
                onPress={() => {
                  setActiveTab('allowlist');
                  setSidebarOpen(false);
                }}
              >
                <Text style={styles.navItemIcon}>🛡️</Text>
                <View style={{ flex: 1 }}>
                  <Text
                    style={[
                      styles.navItemText,
                      activeTab === 'allowlist' && styles.navItemTextActive,
                    ]}
                  >
                    Admin Allowlist
                  </Text>
                  <Text style={styles.navItemDesc}>Manage authorized admins</Text>
                </View>
                {activeTab === 'allowlist' && <View style={styles.activePill} />}
              </TouchableOpacity>
            </ScrollView>

            <View style={[styles.sidebarFooter, { paddingBottom: Math.max(insets.bottom, 12) }]}>
              <TouchableOpacity
                style={styles.sidebarLogoutBtn}
                onPress={() => {
                  setSidebarOpen(false);
                  handleSignOut();
                }}
              >
                <Text style={styles.sidebarLogoutText}>🚪 Sign Out</Text>
              </TouchableOpacity>
              <Text style={styles.versionText}>MobiMatch Admin • v{APP_VERSION}</Text>
            </View>
          </View>
        </View>
      )}

      {/* Tab Contents */}
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 64 : 24}
      >
      <ScrollView
        style={styles.scrollContent}
        contentContainerStyle={{ paddingBottom: 140 }}
        keyboardShouldPersistTaps="handled"
      >
        {/* 1. Categories & Entries Tab */}
        {activeTab === 'categories' && !selectedCategory && (
          <View>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
              <View style={{ flex: 1, marginRight: 10 }}>
                <Text style={[typography.h3]}>
                  Categories ({categories.length})
                </Text>
                <Text style={[typography.bodySecondary, { marginTop: 2 }]}>
                  Tap any category to manage its plain-text entries.
                </Text>
              </View>
              <TouchableOpacity
                style={[
                  styles.smallBtn,
                  {
                    backgroundColor: showCreateCategoryForm ? colors.surfaceSubtle : colors.primary,
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 4,
                    paddingHorizontal: 12,
                  },
                ]}
                onPress={() => setShowCreateCategoryForm(!showCreateCategoryForm)}
              >
                <Ionicons
                  name={showCreateCategoryForm ? 'close' : 'add'}
                  size={16}
                  color={showCreateCategoryForm ? colors.textPrimary : '#fff'}
                />
                <Text
                  style={{
                    color: showCreateCategoryForm ? colors.textPrimary : '#fff',
                    fontSize: 12,
                    fontWeight: '700',
                  }}
                >
                  {showCreateCategoryForm ? 'Close' : 'New Category'}
                </Text>
              </TouchableOpacity>
            </View>

            {/* Collapsible Create Category Card */}
            {(showCreateCategoryForm || categories.length === 0) && (
              <View style={[styles.card, { marginTop: 8 }]}>
                <Text style={styles.label}>Create New Category</Text>
                <TextInput
                  style={[styles.input, { marginBottom: 8 }]}
                  placeholder="Category Name (e.g. Battery, Display, Charging Flex)"
                  placeholderTextColor={colors.textMuted}
                  value={newCategoryName}
                  onChangeText={setNewCategoryName}
                />
                <TextInput
                  style={[styles.input, { marginBottom: 10 }]}
                  placeholder="Optional Description (e.g. Original & OEM battery compatibility)"
                  placeholderTextColor={colors.textMuted}
                  value={newCategoryDesc}
                  onChangeText={setNewCategoryDesc}
                />
                <TouchableOpacity
                  style={[styles.button, { backgroundColor: colors.primary, flexDirection: 'row', gap: 6 }]}
                  onPress={async () => {
                    const trimmed = newCategoryName.trim();
                    if (!trimmed) {
                      Alert.alert('Required', 'Please enter a category name.');
                      return;
                    }
                    try {
                      await adminApi.createCategory(trimmed, newCategoryDesc.trim() || null);
                      setNewCategoryName('');
                      setNewCategoryDesc('');
                      setShowCreateCategoryForm(false);
                      loadCategories();
                    } catch (e: any) {
                      Alert.alert('Error', e.message || 'Cannot create category');
                    }
                  }}
                >
                  <Ionicons name="add-circle-outline" size={18} color="#fff" />
                  <Text style={[typography.button, { color: '#fff' }]}>Create Category</Text>
                </TouchableOpacity>
              </View>
            )}

            <Text style={[typography.h3, { marginTop: 12, marginBottom: 10 }]}>
              All Categories
            </Text>
            {categories.map((c) => {
              const isEditing = editingCategoryId === c.id;
              return (
                <View key={c.id} style={styles.card}>
                  {isEditing ? (
                    <View>
                      <Text style={styles.label}>Edit Category</Text>
                      <TextInput
                        style={[styles.input, { marginBottom: 8 }]}
                        value={editingCategoryName}
                        onChangeText={setEditingCategoryName}
                        placeholder="Category name"
                      />
                      <TextInput
                        style={[styles.input, { marginBottom: 10 }]}
                        value={editingCategoryDesc}
                        onChangeText={setEditingCategoryDesc}
                        placeholder="Optional description"
                      />
                      <View style={{ flexDirection: 'row', gap: 8 }}>
                        <TouchableOpacity
                          style={[styles.smallBtn, { backgroundColor: colors.primary, flex: 1 }]}
                          onPress={async () => {
                            if (!editingCategoryName.trim()) return;
                            try {
                              await adminApi.updateCategory(c.id, {
                                name: editingCategoryName.trim(),
                                description: editingCategoryDesc.trim() || null,
                              });
                              setEditingCategoryId(null);
                              loadCategories();
                            } catch (e: any) {
                              Alert.alert('Error', e.message || 'Cannot update category');
                            }
                          }}
                        >
                          <Text style={{ color: '#fff', fontSize: 12, fontWeight: '700', textAlign: 'center' }}>
                            Save
                          </Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                          style={[styles.smallBtn, { backgroundColor: colors.surfaceSubtle, flex: 1 }]}
                          onPress={() => setEditingCategoryId(null)}
                        >
                          <Text style={{ color: colors.textSecondary, fontSize: 12, fontWeight: '600', textAlign: 'center' }}>
                            Cancel
                          </Text>
                        </TouchableOpacity>
                      </View>
                    </View>
                  ) : (
                    <View>
                      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                        <View style={{ flex: 1, marginRight: 8 }}>
                          <Text style={{ fontWeight: '800', fontSize: 15, color: colors.textPrimary }}>
                            {c.name}
                          </Text>
                          {c.description ? (
                            <Text style={{ fontSize: 12, color: colors.textSecondary, marginTop: 2 }}>
                              {c.description}
                            </Text>
                          ) : null}
                          <Text style={[typography.caption, { marginTop: 4 }]}>
                            {c.subcategoryCount ?? 0} subcategories • {c.entryCount ?? 0} entries • Status:{' '}
                            <Text style={{ fontWeight: '700', color: c.isActive ? colors.success : colors.error }}>
                              {c.isActive ? 'Active' : 'Deactivated'}
                            </Text>
                          </Text>
                        </View>
                      </View>

                      <View style={{ flexDirection: 'row', gap: 8, marginTop: 10 }}>
                        <TouchableOpacity
                          style={[styles.smallBtn, { backgroundColor: colors.primaryLighter, flex: 1 }]}
                          onPress={() => {
                            setSelectedCategory(c);
                            setSelectedSubcategory(null);
                            setShowCreateSubcategoryForm(false);
                            setShowAddEntriesForm(false);
                            setEntrySearchQuery('');
                            setMultilineInput('');
                            setShowEntryReview(false);
                            loadSubcategories(c.id);
                            loadEntries(c.id, 'none');
                          }}
                        >
                          <Text style={{ color: colors.primary, fontSize: 12, fontWeight: '700', textAlign: 'center' }}>
                            📋 Manage ({c.subcategoryCount ?? 0} sub • {c.entryCount ?? 0})
                          </Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                          style={[styles.iconActionBtn, { backgroundColor: colors.surfaceSubtle }]}
                          onPress={() => {
                            setEditingCategoryId(c.id);
                            setEditingCategoryName(c.name);
                            setEditingCategoryDesc(c.description || '');
                          }}
                        >
                          <Text style={{ fontSize: 12, fontWeight: '700', color: colors.textPrimary }}>✏️</Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                          style={[
                            styles.smallBtn,
                            { backgroundColor: c.isActive ? colors.errorBg : colors.successBg },
                          ]}
                          onPress={async () => {
                            try {
                              if (c.isActive) {
                                await adminApi.deactivateCategory(c.id);
                              } else {
                                await adminApi.reactivateCategory(c.id);
                              }
                              loadCategories();
                            } catch (e: any) {
                              Alert.alert('Error', e.message || 'Cannot update category');
                            }
                          }}
                        >
                          <Text
                            style={{
                              color: c.isActive ? colors.error : colors.success,
                              fontSize: 12,
                              fontWeight: '600',
                            }}
                          >
                            {c.isActive ? 'Deactivate' : 'Activate'}
                          </Text>
                        </TouchableOpacity>
                      </View>
                    </View>
                  )}
                </View>
              );
            })}
          </View>
        )}

        {/* 1B. Category / Subcategory Entries View (Inside Selected Category) */}
        {activeTab === 'categories' && selectedCategory && (
          <View>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
              <TouchableOpacity
                style={[styles.backBtn, { marginBottom: 0, flexDirection: 'row', alignItems: 'center', gap: 4 }]}
                onPress={() => {
                  if (selectedSubcategory) {
                    setSelectedSubcategory(null);
                    setEditingEntryId(null);
                    setShowAddEntriesForm(false);
                    setEntrySearchQuery('');
                    loadEntries(selectedCategory.id, 'none');
                  } else {
                    setSelectedCategory(null);
                    setSelectedSubcategory(null);
                    setEditingEntryId(null);
                    setShowAddEntriesForm(false);
                    loadCategories();
                  }
                }}
              >
                <Ionicons name="arrow-back" size={16} color={colors.primary} />
                <Text style={{ color: colors.primary, fontWeight: '700' }}>
                  {selectedSubcategory ? `Back to ${selectedCategory.name}` : 'Back to Categories'}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.smallBtn,
                  {
                    backgroundColor: showAddEntriesForm ? colors.surfaceSubtle : colors.primary,
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 4,
                    paddingHorizontal: 12,
                  },
                ]}
                onPress={() => setShowAddEntriesForm(!showAddEntriesForm)}
              >
                <Ionicons
                  name={showAddEntriesForm ? 'close' : 'add'}
                  size={16}
                  color={showAddEntriesForm ? colors.textPrimary : '#fff'}
                />
                <Text
                  style={{
                    color: showAddEntriesForm ? colors.textPrimary : '#fff',
                    fontSize: 12,
                    fontWeight: '700',
                  }}
                >
                  {showAddEntriesForm ? 'Hide Form' : 'Add Entries'}
                </Text>
              </TouchableOpacity>
            </View>

            <Text style={[typography.h2, { marginBottom: 4 }]}>
              {selectedSubcategory
                ? `${selectedCategory.name} › ${selectedSubcategory.name}`
                : selectedCategory.name}
            </Text>
            <Text style={[typography.bodySecondary, { marginBottom: 12 }]}>
              {selectedSubcategory
                ? 'Entries inside this subcategory are stored verbatim as plain text.'
                : 'Optionally organize with subcategories below, or add direct entries to this category.'}
            </Text>

            {/* Optional Subcategories Section (shown at category level) */}
            {!selectedSubcategory && (
              <View style={{ marginBottom: 14 }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                  <Text style={[typography.h3]}>
                    Subcategories ({subcategories.length})
                  </Text>
                  <TouchableOpacity
                    style={[
                      styles.smallBtn,
                      {
                        backgroundColor: showCreateSubcategoryForm ? colors.surfaceSubtle : colors.primaryLighter,
                        flexDirection: 'row',
                        alignItems: 'center',
                        gap: 4,
                        paddingHorizontal: 10,
                      },
                    ]}
                    onPress={() => setShowCreateSubcategoryForm(!showCreateSubcategoryForm)}
                  >
                    <Ionicons
                      name={showCreateSubcategoryForm ? 'close' : 'folder-open-outline'}
                      size={14}
                      color={colors.primary}
                    />
                    <Text style={{ color: colors.primary, fontSize: 12, fontWeight: '700' }}>
                      {showCreateSubcategoryForm ? 'Close' : '+ New Subcategory'}
                    </Text>
                  </TouchableOpacity>
                </View>

                {showCreateSubcategoryForm && (
                  <View style={styles.card}>
                    <Text style={styles.label}>Create Optional Subcategory</Text>
                    <TextInput
                      style={[styles.input, { marginBottom: 8 }]}
                      placeholder="Subcategory Name (e.g. Original, OEM, Redmi)"
                      placeholderTextColor={colors.textMuted}
                      value={newSubcategoryName}
                      onChangeText={setNewSubcategoryName}
                    />
                    <TextInput
                      style={[styles.input, { marginBottom: 10 }]}
                      placeholder="Optional Description"
                      placeholderTextColor={colors.textMuted}
                      value={newSubcategoryDesc}
                      onChangeText={setNewSubcategoryDesc}
                    />
                    <TouchableOpacity
                      style={[styles.button, { backgroundColor: colors.primary }]}
                      onPress={async () => {
                        const trimmed = newSubcategoryName.trim();
                        if (!trimmed) {
                          Alert.alert('Required', 'Please enter a subcategory name.');
                          return;
                        }
                        try {
                          await adminApi.createSubcategory(
                            selectedCategory.id,
                            trimmed,
                            newSubcategoryDesc.trim() || null
                          );
                          setNewSubcategoryName('');
                          setNewSubcategoryDesc('');
                          setShowCreateSubcategoryForm(false);
                          loadSubcategories(selectedCategory.id);
                          loadCategories();
                        } catch (e: any) {
                          Alert.alert('Error', e.message || 'Cannot create subcategory');
                        }
                      }}
                    >
                      <Text style={[typography.button, { color: '#fff' }]}>Create Subcategory</Text>
                    </TouchableOpacity>
                  </View>
                )}

                {subcategories.map((sub) => {
                  const isEditingSub = editingSubcategoryId === sub.id;
                  return (
                    <View key={sub.id} style={styles.card}>
                      {isEditingSub ? (
                        <View>
                          <Text style={styles.label}>Edit Subcategory</Text>
                          <TextInput
                            style={[styles.input, { marginBottom: 8 }]}
                            value={editingSubcategoryName}
                            onChangeText={setEditingSubcategoryName}
                            placeholder="Subcategory name"
                            placeholderTextColor={colors.textMuted}
                          />
                          <TextInput
                            style={[styles.input, { marginBottom: 10 }]}
                            value={editingSubcategoryDesc}
                            onChangeText={setEditingSubcategoryDesc}
                            placeholder="Optional description"
                            placeholderTextColor={colors.textMuted}
                          />
                          <View style={{ flexDirection: 'row', gap: 8 }}>
                            <TouchableOpacity
                              style={[styles.smallBtn, { backgroundColor: colors.primary, flex: 1 }]}
                              onPress={async () => {
                                if (!editingSubcategoryName.trim()) return;
                                try {
                                  await adminApi.updateSubcategory(sub.id, {
                                    name: editingSubcategoryName.trim(),
                                    description: editingSubcategoryDesc.trim() || null,
                                  });
                                  setEditingSubcategoryId(null);
                                  loadSubcategories(selectedCategory.id);
                                } catch (e: any) {
                                  Alert.alert('Error', e.message || 'Cannot update subcategory');
                                }
                              }}
                            >
                              <Text style={{ color: '#fff', fontSize: 12, fontWeight: '700', textAlign: 'center' }}>
                                Save
                              </Text>
                            </TouchableOpacity>
                            <TouchableOpacity
                              style={[styles.smallBtn, { backgroundColor: colors.surfaceSubtle, flex: 1 }]}
                              onPress={() => setEditingSubcategoryId(null)}
                            >
                              <Text style={{ color: colors.textSecondary, fontSize: 12, fontWeight: '600', textAlign: 'center' }}>
                                Cancel
                              </Text>
                            </TouchableOpacity>
                          </View>
                        </View>
                      ) : (
                        <View>
                          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                            <View style={{ flex: 1, marginRight: 8 }}>
                              <Text style={{ fontWeight: '800', fontSize: 14, color: colors.textPrimary }}>
                                {sub.name}
                              </Text>
                              {sub.description ? (
                                <Text style={{ fontSize: 12, color: colors.textSecondary, marginTop: 2 }}>
                                  {sub.description}
                                </Text>
                              ) : null}
                              <Text style={[typography.caption, { marginTop: 3 }]}>
                                {sub.entryCount ?? 0} entries •{' '}
                                <Text style={{ fontWeight: '700', color: sub.isActive ? colors.success : colors.error }}>
                                  {sub.isActive ? 'Active' : 'Paused'}
                                </Text>
                              </Text>
                            </View>
                          </View>

                          <View style={{ flexDirection: 'row', gap: 6, marginTop: 8 }}>
                            <TouchableOpacity
                              style={[styles.smallBtn, { backgroundColor: colors.primaryLighter, flex: 1 }]}
                              onPress={() => {
                                setSelectedSubcategory(sub);
                                setShowAddEntriesForm(false);
                                setEntrySearchQuery('');
                                setMultilineInput('');
                                setShowEntryReview(false);
                                loadEntries(selectedCategory.id, sub.id);
                              }}
                            >
                              <Text style={{ color: colors.primary, fontSize: 12, fontWeight: '700', textAlign: 'center' }}>
                                Open Entries ({sub.entryCount ?? 0})
                              </Text>
                            </TouchableOpacity>
                            <TouchableOpacity
                              style={[styles.iconActionBtn, { backgroundColor: colors.surfaceSubtle }]}
                              onPress={() => {
                                setEditingSubcategoryId(sub.id);
                                setEditingSubcategoryName(sub.name);
                                setEditingSubcategoryDesc(sub.description || '');
                              }}
                            >
                              <Text style={{ fontSize: 12, fontWeight: '700', color: colors.textPrimary }}>✏️</Text>
                            </TouchableOpacity>
                            <TouchableOpacity
                              style={[
                                styles.smallBtn,
                                { backgroundColor: sub.isActive ? colors.errorBg : colors.successBg },
                              ]}
                              onPress={async () => {
                                try {
                                  if (sub.isActive) {
                                    await adminApi.deactivateSubcategory(sub.id);
                                  } else {
                                    await adminApi.activateSubcategory(sub.id);
                                  }
                                  loadSubcategories(selectedCategory.id);
                                } catch (e: any) {
                                  Alert.alert('Error', e.message || 'Cannot update subcategory');
                                }
                              }}
                            >
                              <Text style={{ color: sub.isActive ? colors.error : colors.success, fontSize: 11, fontWeight: '700' }}>
                                {sub.isActive ? 'Pause' : 'Enable'}
                              </Text>
                            </TouchableOpacity>
                            <TouchableOpacity
                              style={[styles.smallBtn, { backgroundColor: colors.errorBg }]}
                              onPress={() => {
                                Alert.alert(
                                  'Delete Subcategory',
                                  `Delete "${sub.name}" and all its entries?`,
                                  [
                                    { text: 'Cancel', style: 'cancel' },
                                    {
                                      text: 'Delete',
                                      style: 'destructive',
                                      onPress: async () => {
                                        await adminApi.deleteSubcategory(sub.id);
                                        loadSubcategories(selectedCategory.id);
                                        loadCategories();
                                      },
                                    },
                                  ]
                                );
                              }}
                            >
                              <Text style={{ color: colors.error, fontSize: 11, fontWeight: '700' }}>🗑️</Text>
                            </TouchableOpacity>
                          </View>
                        </View>
                      )}
                    </View>
                  );
                })}
              </View>
            )}

            {/* Collapsible Multiline Entry Creator */}
            {(showAddEntriesForm || (entries.length === 0 && (selectedSubcategory !== null || subcategories.length === 0))) && (
              <View style={styles.card}>
                <Text style={styles.label}>Add Plain-Text Entries (One Per Line)</Text>
                <TextInput
                  style={[styles.input, { minHeight: 110, textAlignVertical: 'top', marginBottom: 10 }]}
                  multiline
                  placeholder={
                    'BT6829G = Redmi Note 9 Pro = Vivo Y30\nBN46 = Redmi Note 8 = Redmi 8\nEB-BA505ABU = Samsung A50 = Samsung A30s'
                  }
                  placeholderTextColor={colors.textMuted}
                  value={multilineInput}
                  onChangeText={setMultilineInput}
                />

                <View style={{ flexDirection: 'row', gap: 8 }}>
                  <TouchableOpacity
                    style={[
                      styles.smallBtn,
                      { backgroundColor: colors.surfaceSubtle, borderWidth: 1, borderColor: colors.borderDark, flex: 1 },
                    ]}
                    onPress={() => setShowEntryReview(!showEntryReview)}
                  >
                    <Text style={{ color: colors.textPrimary, fontSize: 12, fontWeight: '700', textAlign: 'center' }}>
                      {showEntryReview ? 'Hide Review' : `Review (${parsedLinesPreview.length})`}
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[styles.smallBtn, { backgroundColor: colors.primary, flex: 1 }]}
                    onPress={handleSaveEntries}
                    disabled={loading}
                  >
                    {loading ? (
                      <ActivityIndicator size="small" color="#fff" />
                    ) : (
                      <Text style={{ color: '#fff', fontSize: 12, fontWeight: '700', textAlign: 'center' }}>
                        Save Entries ({parsedLinesPreview.filter((l) => !l.isDuplicate).length})
                      </Text>
                    )}
                  </TouchableOpacity>
                </View>

                {showEntryReview && parsedLinesPreview.length > 0 && (
                  <View style={{ marginTop: 12, paddingTop: 10, borderTopWidth: 1, borderTopColor: colors.border }}>
                    <Text style={[typography.caption, { fontWeight: '700', marginBottom: 6 }]}>
                      Entries Preview (each line stored verbatim):
                    </Text>
                    {parsedLinesPreview.map((item, idx) => (
                      <View
                        key={`${idx}-${item.content}`}
                        style={{
                          paddingVertical: 5,
                          paddingHorizontal: 8,
                          borderRadius: 6,
                          marginBottom: 4,
                          backgroundColor: item.isDuplicate ? colors.warningBg : colors.surfaceSubtle,
                        }}
                      >
                        <Text style={{ fontSize: 12, color: colors.textPrimary }}>
                          {idx + 1}. {item.content}
                        </Text>
                        {item.isDuplicate && (
                          <Text style={{ fontSize: 10, color: colors.warningText, fontWeight: '700' }}>
                            Duplicate in category (will be skipped)
                          </Text>
                        )}
                      </View>
                    ))}
                  </View>
                )}
              </View>
            )}

            {/* Search Existing Entries in this Category */}
            <TextInput
              style={[styles.input, { marginTop: 4, marginBottom: 10 }]}
              placeholder={`Search entries inside ${selectedCategory.name}...`}
              placeholderTextColor={colors.textMuted}
              value={entrySearchQuery}
              onChangeText={setEntrySearchQuery}
            />

            <Text style={[typography.h3, { marginBottom: 10 }]}>
              Saved Entries ({entries.length})
            </Text>

            {entries
              .filter((e) =>
                entrySearchQuery.trim()
                  ? e.content.toLowerCase().includes(entrySearchQuery.trim().toLowerCase())
                  : true
              )
              .map((entry, idx, arr) => {
                const isEditing = editingEntryId === entry.id;
                return (
                  <View key={entry.id} style={styles.card}>
                    {isEditing ? (
                      <View>
                        <Text style={styles.label}>Edit Entry</Text>
                        <TextInput
                          style={[styles.input, { marginBottom: 10 }]}
                          value={editingEntryContent}
                          onChangeText={setEditingEntryContent}
                        />
                        <View style={{ flexDirection: 'row', gap: 8 }}>
                          <TouchableOpacity
                            style={[styles.smallBtn, { backgroundColor: colors.primary, flex: 1 }]}
                            onPress={async () => {
                              if (!editingEntryContent.trim()) return;
                              try {
                                await adminApi.updateCategoryEntry(entry.id, {
                                  content: editingEntryContent.trim(),
                                });
                                setEditingEntryId(null);
                                loadEntries(selectedCategory.id, selectedSubcategory ? selectedSubcategory.id : 'none');
                              } catch (e: any) {
                                Alert.alert('Error', e.message || 'Cannot update entry');
                              }
                            }}
                          >
                            <Text style={{ color: '#fff', fontSize: 12, fontWeight: '700', textAlign: 'center' }}>
                              Save
                            </Text>
                          </TouchableOpacity>
                          <TouchableOpacity
                            style={[styles.smallBtn, { backgroundColor: colors.surfaceSubtle, flex: 1 }]}
                            onPress={() => setEditingEntryId(null)}
                          >
                            <Text style={{ color: colors.textSecondary, fontSize: 12, fontWeight: '600', textAlign: 'center' }}>
                              Cancel
                            </Text>
                          </TouchableOpacity>
                        </View>
                      </View>
                    ) : (
                      <View>
                        <Text style={{ fontSize: 14, fontWeight: '600', color: colors.textPrimary, lineHeight: 20 }}>
                          {entry.content}
                        </Text>
                        <Text style={[typography.caption, { marginTop: 4 }]}>
                          Order: {entry.displayOrder} • Status:{' '}
                          <Text style={{ fontWeight: '700', color: entry.isActive ? colors.success : colors.error }}>
                            {entry.isActive ? 'Active' : 'Deactivated'}
                          </Text>
                        </Text>

                        <View style={{ flexDirection: 'row', gap: 6, marginTop: 10, flexWrap: 'wrap' }}>
                          {!entrySearchQuery.trim() && (
                            <>
                              <TouchableOpacity
                                style={[styles.iconActionBtn, { backgroundColor: colors.surfaceSubtle }]}
                                disabled={idx === 0}
                                onPress={() => handleMoveEntry(idx, -1)}
                              >
                                <Text style={{ fontSize: 12, fontWeight: '700', color: idx === 0 ? colors.textMuted : colors.textPrimary }}>
                                  ↑
                                </Text>
                              </TouchableOpacity>
                              <TouchableOpacity
                                style={[styles.iconActionBtn, { backgroundColor: colors.surfaceSubtle }]}
                                disabled={idx === arr.length - 1}
                                onPress={() => handleMoveEntry(idx, 1)}
                              >
                                <Text style={{ fontSize: 12, fontWeight: '700', color: idx === arr.length - 1 ? colors.textMuted : colors.textPrimary }}>
                                  ↓
                                </Text>
                              </TouchableOpacity>
                            </>
                          )}

                          <TouchableOpacity
                            style={[styles.iconActionBtn, { backgroundColor: colors.primaryLighter }]}
                            onPress={() => {
                              setEditingEntryId(entry.id);
                              setEditingEntryContent(entry.content);
                            }}
                          >
                            <Text style={{ fontSize: 12, fontWeight: '700', color: colors.primary }}>✏️</Text>
                          </TouchableOpacity>

                          <TouchableOpacity
                            style={[styles.iconActionBtn, { backgroundColor: colors.errorBg }]}
                            onPress={() => {
                              Alert.alert('Delete Entry', `Delete "${entry.content}"?`, [
                                { text: 'Cancel', style: 'cancel' },
                                {
                                  text: 'Delete',
                                  style: 'destructive',
                                  onPress: async () => {
                                    try {
                                      await adminApi.deleteCategoryEntry(entry.id);
                                      loadEntries(selectedCategory.id, selectedSubcategory ? selectedSubcategory.id : 'none');
                                      loadCategories();
                                    } catch (e: any) {
                                      Alert.alert('Error', e.message || 'Cannot delete entry');
                                    }
                                  },
                                },
                              ]);
                            }}
                          >
                            <Text style={{ fontSize: 12, fontWeight: '700', color: colors.error }}>🗑️</Text>
                          </TouchableOpacity>

                          <TouchableOpacity
                            style={[
                              styles.smallBtn,
                              { backgroundColor: entry.isActive ? colors.errorBg : colors.successBg },
                            ]}
                            onPress={async () => {
                              try {
                                if (entry.isActive) {
                                  await adminApi.deactivateCategoryEntry(entry.id);
                                } else {
                                  await adminApi.activateCategoryEntry(entry.id);
                                }
                                loadEntries(selectedCategory.id, selectedSubcategory ? selectedSubcategory.id : 'none');
                              } catch (e: any) {
                                Alert.alert('Error', e.message || 'Cannot update entry');
                              }
                            }}
                          >
                            <Text
                              style={{
                                color: entry.isActive ? colors.error : colors.success,
                                fontSize: 12,
                                fontWeight: '600',
                              }}
                            >
                              {entry.isActive ? 'Deactivate' : 'Activate'}
                            </Text>
                          </TouchableOpacity>
                        </View>
                      </View>
                    )}
                  </View>
                );
              })}

            {entries.length === 0 && (
              <View style={[styles.card, { alignItems: 'center', paddingVertical: 24 }]}>
                <Text style={{ fontWeight: '700', color: colors.textPrimary }}>No Entries Yet</Text>
                <Text style={[typography.caption, { marginTop: 4 }]}>
                  Add one or more plain-text lines above to populate {selectedCategory.name}.
                </Text>
              </View>
            )}
          </View>
        )}

        {/* 2. Users Tab */}
        {activeTab === 'users' && (() => {
          const totalUsers = usersList.length;
          const activeUsersCount = usersList.filter((u) => u.status === 'active').length;
          const inactiveUsersCount = totalUsers - activeUsersCount;
          const filteredUsers = usersList.filter((u) => {
            if (!userSearchQuery.trim()) return true;
            const q = userSearchQuery.toLowerCase();
            return (
              u.name?.toLowerCase().includes(q) ||
              u.email?.toLowerCase().includes(q) ||
              u.shopName?.toLowerCase().includes(q) ||
              u.city?.toLowerCase().includes(q) ||
              u.phone?.toLowerCase().includes(q)
            );
          });

          return (
            <View>
              <Text style={[typography.h3, { marginBottom: 4 }]}>Users ({totalUsers})</Text>
              <Text style={[typography.bodySecondary, { marginBottom: 12 }]}>
                Tap any user card to expand phone, shop name, and location details.
              </Text>

              <View style={styles.statsRow}>
                <View style={styles.statCard}>
                  <Text style={styles.statNumber}>{totalUsers}</Text>
                  <Text style={styles.statLabel}>Total Users</Text>
                </View>
                <View style={[styles.statCard, { borderColor: colors.successBorder }]}>
                  <Text style={[styles.statNumber, { color: colors.success }]}>{activeUsersCount}</Text>
                  <Text style={styles.statLabel}>Active</Text>
                </View>
                <View style={[styles.statCard, { borderColor: colors.borderDark }]}>
                  <Text style={[styles.statNumber, { color: colors.textSecondary }]}>
                    {inactiveUsersCount}
                  </Text>
                  <Text style={styles.statLabel}>Inactive</Text>
                </View>
              </View>

              <TextInput
                style={[styles.input, { marginBottom: 12 }]}
                placeholder="Search users by name, email, phone, shop, or city..."
                value={userSearchQuery}
                onChangeText={setUserSearchQuery}
              />

              {filteredUsers.map((u) => {
                const isDeleted = u.status === 'deleted';
                const isExpanded = expandedUserId === u.id;
                return (
                  <View key={u.id} style={styles.card}>
                    <TouchableOpacity
                      activeOpacity={0.75}
                      onPress={() => setExpandedUserId(isExpanded ? null : u.id)}
                      style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}
                    >
                      <View style={{ flex: 1, marginRight: 10 }}>
                        <Text
                          style={{
                            fontWeight: '700',
                            color: isDeleted ? colors.textMuted : colors.textPrimary,
                          }}
                          numberOfLines={1}
                        >
                          {u.name || (isDeleted ? 'Deleted User' : 'Unnamed User')}
                        </Text>
                        <Text
                          style={{
                            fontSize: 12,
                            color: isDeleted ? colors.textMuted : colors.textSecondary,
                          }}
                          numberOfLines={1}
                        >
                          {u.email}
                        </Text>
                      </View>

                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                        <View
                          style={[
                            styles.adStatusToggleBtn,
                            {
                              backgroundColor:
                                u.status === 'active'
                                  ? colors.successBg
                                  : isDeleted
                                  ? colors.surfaceSubtle
                                  : colors.errorBg,
                              borderColor: 'transparent',
                            },
                          ]}
                        >
                          <Text
                            style={{
                              fontSize: 11,
                              fontWeight: '700',
                              color:
                                u.status === 'active'
                                  ? colors.successText
                                  : isDeleted
                                  ? colors.textMuted
                                  : colors.errorText,
                            }}
                          >
                            {u.status}
                          </Text>
                        </View>
                        <Text style={{ fontSize: 14, color: colors.textMuted }}>
                          {isExpanded ? '▾' : '▸'}
                        </Text>
                      </View>
                    </TouchableOpacity>

                    {isExpanded && (
                      <View style={styles.userDetailPanel}>
                        <View style={styles.userDetailRow}>
                          <Text style={styles.userDetailLabel}>📞 Phone</Text>
                          <Text style={styles.userDetailValue}>{u.phone || 'Not provided'}</Text>
                        </View>
                        <View style={styles.userDetailRow}>
                          <Text style={styles.userDetailLabel}>🏪 Shop Name</Text>
                          <Text style={styles.userDetailValue}>{u.shopName || 'Not provided'}</Text>
                        </View>
                        <View style={styles.userDetailRow}>
                          <Text style={styles.userDetailLabel}>📍 Location</Text>
                          <Text style={styles.userDetailValue}>{u.city || 'Not provided'}</Text>
                        </View>
                        <View style={styles.userDetailRow}>
                          <Text style={styles.userDetailLabel}>📅 Joined</Text>
                          <Text style={styles.userDetailValue}>
                            {u.createdAt ? new Date(u.createdAt).toLocaleDateString() : 'N/A'}
                          </Text>
                        </View>

                        {!isDeleted && (
                          <TouchableOpacity
                            style={[
                              styles.smallBtn,
                              {
                                backgroundColor:
                                  u.status === 'active' ? colors.errorBg : colors.successBg,
                                marginTop: 10,
                                alignSelf: 'flex-end',
                              },
                            ]}
                            onPress={async () => {
                              try {
                                if (u.status === 'active') {
                                  await adminApi.deactivateUser(u.id);
                                } else {
                                  await adminApi.reactivateUser(u.id);
                                }
                                loadUsers();
                              } catch (e: any) {
                                Alert.alert('Error', e.message || 'Cannot update user status');
                              }
                            }}
                          >
                            <Text
                              style={{
                                color: u.status === 'active' ? colors.error : colors.success,
                                fontSize: 12,
                                fontWeight: '700',
                              }}
                            >
                              {u.status === 'active' ? 'Deactivate User' : 'Reactivate User'}
                            </Text>
                          </TouchableOpacity>
                        )}
                      </View>
                    )}
                  </View>
                );
              })}
            </View>
          );
        })()}

        {/* 3. Issue Reports Tab */}
        {activeTab === 'reports' && (
          <View>
            <Text style={[typography.h3, { marginBottom: 12 }]}>
              Issue Reports ({reportsList.length})
            </Text>
            {reportsList.map((r) => (
              <View key={r.id} style={styles.card}>
                <Text style={{ fontWeight: '700', color: colors.textPrimary }}>
                  Type: {r.type}
                </Text>
                {r.categoryName ? (
                  <Text style={{ fontSize: 12, color: colors.primary, fontWeight: '600', marginTop: 2 }}>
                    Category: {r.categoryName}
                  </Text>
                ) : null}
                {r.entryContent ? (
                  <Text style={{ fontSize: 12, color: colors.textSecondary, marginTop: 2 }}>
                    Entry: {r.entryContent}
                  </Text>
                ) : null}
                <Text style={[typography.caption, { marginTop: 2 }]}>
                  Status: {r.status} | Date: {new Date(r.createdAt).toLocaleDateString()}
                </Text>
                {r.description && (
                  <Text style={[typography.bodySecondary, { marginTop: 6 }]}>
                    "{r.description}"
                  </Text>
                )}
                <View style={{ flexDirection: 'row', gap: 8, marginTop: 10, flexWrap: 'wrap' }}>
                  {['open', 'reviewing', 'resolved', 'rejected'].map((st) => (
                    <TouchableOpacity
                      key={st}
                      style={[
                        styles.smallBtn,
                        {
                          backgroundColor:
                            r.status === st ? colors.primaryLight : colors.background,
                          borderWidth: 1,
                          borderColor: r.status === st ? colors.primary : colors.border,
                        },
                      ]}
                      onPress={async () => {
                        try {
                          await adminApi.updateReportStatus(r.id, st);
                          loadReports();
                        } catch (e: any) {
                          Alert.alert('Error', e.message || 'Cannot update report');
                        }
                      }}
                    >
                      <Text
                        style={{
                          fontSize: 11,
                          fontWeight: '600',
                          color: r.status === st ? colors.primary : colors.textSecondary,
                        }}
                      >
                        {st}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
            ))}
            {reportsList.length === 0 && (
              <View style={[styles.card, { alignItems: 'center', paddingVertical: 24 }]}>
                <Text style={{ fontWeight: '700', color: colors.textPrimary }}>No Issue Reports</Text>
              </View>
            )}
          </View>
        )}

        {/* 4. Advertisement & Monetization Tab (Preserved) */}
        {activeTab === 'ads' && (
          <View>
            <View style={styles.adMasterCard}>
              <View style={{ flex: 1, marginRight: 12 }}>
                <Text style={styles.adMasterTitle}>Monetization & Ads Control</Text>
                <Text style={styles.adMasterSubtitle}>
                  {adSettingsData.adsEnabled
                    ? '🟢 Advertisements are currently ACTIVE in the user app.'
                    : '🔴 Advertisements are currently PAUSED across all screens.'}
                </Text>
              </View>
              <TouchableOpacity
                style={[
                  styles.adMasterToggle,
                  { backgroundColor: adSettingsData.adsEnabled ? '#10B981' : '#64748B' },
                ]}
                onPress={() =>
                  setAdSettingsData((prev: any) => ({ ...prev, adsEnabled: !prev.adsEnabled }))
                }
              >
                <Text style={styles.adMasterToggleText}>
                  {adSettingsData.adsEnabled ? 'ON' : 'OFF'}
                </Text>
              </TouchableOpacity>
            </View>

            <View style={styles.card}>
              <Text style={styles.adFieldLabel}>Ad Delivery Mode</Text>
              <View style={styles.adPlacementRow}>
                {[
                  { key: 'admob', label: '🎯 Google AdMob' },
                  { key: 'custom', label: '🏷️ House Only' },
                  { key: 'hybrid', label: '⚡ Hybrid' },
                ].map((item) => (
                  <TouchableOpacity
                    key={item.key}
                    style={[
                      styles.adModePill,
                      adSettingsData.adProvider === item.key && styles.adModePillActive,
                    ]}
                    onPress={() =>
                      setAdSettingsData((prev: any) => ({ ...prev, adProvider: item.key }))
                    }
                  >
                    <Text
                      style={[
                        styles.adModePillText,
                        adSettingsData.adProvider === item.key && styles.adModePillTextActive,
                      ]}
                    >
                      {item.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              {adSettingsData.adProvider === 'hybrid' && (() => {
                const inHousePct = Math.max(0, Math.min(100, adSettingsData.inHouseSharePercent ?? 50));
                const googlePct = 100 - inHousePct;
                return (
                  <View style={{ marginTop: 14, padding: 12, backgroundColor: colors.surfaceSubtle, borderRadius: 10, borderWidth: 1, borderColor: colors.border }}>
                    <Text style={styles.adFieldLabel}>Ad Traffic Split (Out of 100%)</Text>
                    <Text style={[typography.caption, { marginBottom: 8 }]}>
                      In-House: <Text style={{ fontWeight: '800', color: colors.primary }}>{inHousePct}%</Text> • Google AdMob (Auto): <Text style={{ fontWeight: '800', color: colors.success }}>{googlePct}%</Text>
                    </Text>

                    {/* Visual Split Bar */}
                    <View style={{ flexDirection: 'row', height: 10, borderRadius: 6, overflow: 'hidden', backgroundColor: colors.border, marginBottom: 10 }}>
                      <View style={{ width: `${inHousePct}%`, backgroundColor: colors.primary }} />
                      <View style={{ width: `${googlePct}%`, backgroundColor: '#10B981' }} />
                    </View>

                    {/* Quick Presets */}
                    <View style={styles.adPlacementRow}>
                      {[20, 30, 50, 70, 80].map((pct) => (
                        <TouchableOpacity
                          key={pct}
                          style={[
                            styles.adScreenPill,
                            inHousePct === pct && styles.adScreenPillActive,
                          ]}
                          onPress={() =>
                            setAdSettingsData((prev: any) => ({ ...prev, inHouseSharePercent: pct }))
                          }
                        >
                          <Text
                            style={[
                              styles.adScreenPillText,
                              inHousePct === pct && styles.adScreenPillTextActive,
                            ]}
                          >
                            {pct}% House / {100 - pct}% Google
                          </Text>
                        </TouchableOpacity>
                      ))}
                    </View>

                    {/* Fine Control Input */}
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 10 }}>
                      <Text style={{ fontSize: 12, fontWeight: '600', color: colors.textSecondary }}>
                        Custom In-House %:
                      </Text>
                      <TextInput
                        style={[styles.input, { width: 80, paddingVertical: 6, textAlign: 'center' }]}
                        keyboardType="numeric"
                        placeholder="0-100"
                        placeholderTextColor={colors.textMuted}
                        value={String(inHousePct)}
                        onChangeText={(val) => {
                          const num = parseInt(val.replace(/[^0-9]/g, ''), 10);
                          setAdSettingsData((prev: any) => ({
                            ...prev,
                            inHouseSharePercent: Number.isNaN(num) ? 0 : Math.min(100, num),
                          }));
                        }}
                      />
                    </View>
                  </View>
                );
              })()}

              <Text style={[styles.adFieldLabel, { marginTop: 14 }]}>Screen Placements</Text>
              <View style={styles.adPlacementRow}>
                {[
                  { key: 'showOnHome', label: '🏠 Home Screen' },
                  { key: 'showOnResults', label: '🔍 Entry Results' },
                  { key: 'showOnCatalog', label: '📂 Category Screen' },
                  { key: 'showInListings', label: '📰 Large In-Listing Ads' },
                ].map((item) => {
                  const isChecked = !!adSettingsData[item.key];
                  return (
                    <TouchableOpacity
                      key={item.key}
                      style={[styles.adScreenPill, isChecked && styles.adScreenPillActive]}
                      onPress={() =>
                        setAdSettingsData((prev: any) => ({
                          ...prev,
                          [item.key]: !prev[item.key],
                        }))
                      }
                    >
                      <Text
                        style={[
                          styles.adScreenPillText,
                          isChecked && styles.adScreenPillTextActive,
                        ]}
                      >
                        {isChecked ? '✓ ' : '✕ '}
                        {item.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              {adSettingsData.showInListings !== false && (
                <View style={{ marginTop: 12 }}>
                  <Text style={styles.adFieldLabel}>Large Ad Frequency (Between Listings)</Text>
                  <View style={styles.adPlacementRow}>
                    {[3, 5, 8, 10].map((interval) => (
                      <TouchableOpacity
                        key={interval}
                        style={[
                          styles.adScreenPill,
                          (adSettingsData.listingAdInterval || 5) === interval &&
                            styles.adScreenPillActive,
                        ]}
                        onPress={() =>
                          setAdSettingsData((prev: any) => ({
                            ...prev,
                            listingAdInterval: interval,
                          }))
                        }
                      >
                        <Text
                          style={[
                            styles.adScreenPillText,
                            (adSettingsData.listingAdInterval || 5) === interval &&
                              styles.adScreenPillTextActive,
                          ]}
                        >
                          Every {interval} items
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </View>
              )}

              <TouchableOpacity
                style={[styles.smallBtn, { backgroundColor: colors.primary, marginTop: 14 }]}
                onPress={handleSaveAdSettings}
                disabled={savingAdSettings}
              >
                {savingAdSettings ? (
                  <ActivityIndicator size="small" color="#fff" />
                ) : (
                  <Text style={{ color: '#fff', fontWeight: '700', fontSize: 13, textAlign: 'center' }}>
                    💾 Save Mode & Placement Settings
                  </Text>
                )}
              </TouchableOpacity>
            </View>

            <View style={styles.adSubNav}>
              <TouchableOpacity
                style={[styles.adSubNavBtn, adsSubMode === 'admob' && styles.adSubNavBtnActive]}
                onPress={() => setAdsSubMode('admob')}
              >
                <Text style={[styles.adSubNavText, adsSubMode === 'admob' && styles.adSubNavTextActive]}>
                  🎯 AdMob Units
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.adSubNavBtn, adsSubMode === 'banners' && styles.adSubNavBtnActive]}
                onPress={() => setAdsSubMode('banners')}
              >
                <Text
                  style={[styles.adSubNavText, adsSubMode === 'banners' && styles.adSubNavTextActive]}
                >
                  🏷️ House Promos ({customBannersList.length})
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.adSubNavBtn, adsSubMode === 'preview' && styles.adSubNavBtnActive]}
                onPress={() => setAdsSubMode('preview')}
              >
                <Text
                  style={[styles.adSubNavText, adsSubMode === 'preview' && styles.adSubNavTextActive]}
                >
                  👁️ Live Preview
                </Text>
              </TouchableOpacity>
            </View>

            {adsSubMode === 'admob' && (
              <View style={styles.card}>
                <View
                  style={{
                    backgroundColor: colors.primaryLighter,
                    borderWidth: 1,
                    borderColor: colors.primaryBorder,
                    borderRadius: 8,
                    padding: 10,
                    marginBottom: 12,
                  }}
                >
                  <Text style={{ fontSize: 11, color: colors.primary, fontWeight: '700' }}>
                    Remote vs Release Note
                  </Text>
                  <Text style={{ fontSize: 11, color: colors.textSecondary, marginTop: 2 }}>
                    Banner, Interstitial, Rewarded Unit IDs, and placements update live without a new release. Changing Android App ID requires updating app.json and publishing a new APK/AAB build.
                  </Text>
                </View>
                <Text style={styles.adFieldLabel}>Android App ID (Native Manifest)</Text>
                <TextInput
                  style={styles.input}
                  placeholder="ca-app-pub-xxxxxxxxxxxxxxxx~yyyyyyyyyy"
                  placeholderTextColor={colors.textMuted}
                  value={adSettingsData.admobAppId || ''}
                  onChangeText={(val) =>
                    setAdSettingsData((prev: any) => ({ ...prev, admobAppId: val }))
                  }
                  autoCapitalize="none"
                />
                <Text style={[styles.adFieldLabel, { marginTop: 10 }]}>Banner Ad Unit ID</Text>
                <TextInput
                  style={styles.input}
                  placeholder="ca-app-pub-xxxxxxxxxxxxxxxx/yyyyyyyyyy"
                  placeholderTextColor={colors.textMuted}
                  value={adSettingsData.admobBannerId || ''}
                  onChangeText={(val) =>
                    setAdSettingsData((prev: any) => ({ ...prev, admobBannerId: val }))
                  }
                  autoCapitalize="none"
                />
                <Text style={[styles.adFieldLabel, { marginTop: 10 }]}>Interstitial Ad Unit ID</Text>
                <TextInput
                  style={styles.input}
                  placeholder="ca-app-pub-xxxxxxxxxxxxxxxx/yyyyyyyyyy"
                  placeholderTextColor={colors.textMuted}
                  value={adSettingsData.admobInterstitialId || ''}
                  onChangeText={(val) =>
                    setAdSettingsData((prev: any) => ({ ...prev, admobInterstitialId: val }))
                  }
                  autoCapitalize="none"
                />
                <Text style={[styles.adFieldLabel, { marginTop: 10 }]}>Rewarded Ad Unit ID</Text>
                <TextInput
                  style={styles.input}
                  placeholder="ca-app-pub-xxxxxxxxxxxxxxxx/yyyyyyyyyy"
                  placeholderTextColor={colors.textMuted}
                  value={adSettingsData.admobRewardedId || ''}
                  onChangeText={(val) =>
                    setAdSettingsData((prev: any) => ({ ...prev, admobRewardedId: val }))
                  }
                  autoCapitalize="none"
                />
                <View style={{ flexDirection: 'row', gap: 10, marginTop: 16 }}>
                  <TouchableOpacity
                    style={[
                      styles.smallBtn,
                      {
                        backgroundColor: colors.surfaceSubtle,
                        flex: 1,
                        borderWidth: 1,
                        borderColor: colors.borderDark,
                      },
                    ]}
                    onPress={handleLoadOfficialTestIds}
                  >
                    <Text style={{ color: colors.textPrimary, fontWeight: '700', fontSize: 13, textAlign: 'center' }}>
                      🧪 Load Test IDs
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.smallBtn, { backgroundColor: colors.primary, flex: 1 }]}
                    onPress={handleSaveAdSettings}
                    disabled={savingAdSettings}
                  >
                    {savingAdSettings ? (
                      <ActivityIndicator size="small" color="#fff" />
                    ) : (
                      <Text style={{ color: '#fff', fontWeight: '700', fontSize: 13, textAlign: 'center' }}>
                        💾 Save & Apply
                      </Text>
                    )}
                  </TouchableOpacity>
                </View>
              </View>
            )}

            {adsSubMode === 'banners' && (
              <View>
                <View style={styles.card}>
                  <Text style={[typography.h3, { marginBottom: 8 }]}>
                    {editingBannerId ? 'Edit Published Campaign' : 'Create In-House Promotion'}
                  </Text>
                  <Text style={styles.adFieldLabel}>Campaign Headline *</Text>
                  <TextInput
                    style={styles.input}
                    value={bannerTitleInput}
                    onChangeText={setBannerTitleInput}
                    placeholder="e.g. Wholesale OCA Glass & Touch Screens"
                    placeholderTextColor={colors.textMuted}
                  />
                  <Text style={[styles.adFieldLabel, { marginTop: 10 }]}>Description / Deal *</Text>
                  <TextInput
                    style={styles.input}
                    value={bannerDescInput}
                    onChangeText={setBannerDescInput}
                    placeholder="e.g. Original factory grade with warranty."
                    placeholderTextColor={colors.textMuted}
                  />
                  <Text style={[styles.adFieldLabel, { marginTop: 10 }]}>Destination / WhatsApp URL *</Text>
                  <TextInput
                    style={styles.input}
                    value={bannerTargetInput}
                    onChangeText={setBannerTargetInput}
                    placeholder="https://wa.me/919461000000"
                    placeholderTextColor={colors.textMuted}
                    autoCapitalize="none"
                  />
                  <Text style={[styles.adFieldLabel, { marginTop: 10 }]}>Image URL (Optional)</Text>
                  <TextInput
                    style={styles.input}
                    value={bannerImageInput}
                    onChangeText={setBannerImageInput}
                    placeholder="https://example.com/banner-icon.png"
                    placeholderTextColor={colors.textMuted}
                    autoCapitalize="none"
                  />
                  <Text style={[styles.adFieldLabel, { marginTop: 10 }]}>
                    Campaign Visibility Weight (0–100)
                  </Text>
                  <TextInput
                    style={styles.input}
                    value={bannerWeightInput}
                    onChangeText={(val) => setBannerWeightInput(val.replace(/[^0-9]/g, ''))}
                    placeholder="e.g. 50 (relative share among active in-house campaigns)"
                    placeholderTextColor={colors.textMuted}
                    keyboardType="numeric"
                  />
                  <Text style={[styles.adFieldLabel, { marginTop: 10 }]}>Target Placement</Text>
                  <View style={styles.adPlacementRow}>
                    {[
                      { key: 'all', label: 'All Screens' },
                      { key: 'home', label: 'Home' },
                      { key: 'results', label: 'Results' },
                      { key: 'catalog', label: 'Category' },
                    ].map((p) => (
                      <TouchableOpacity
                        key={p.key}
                        style={[
                          styles.adScreenPill,
                          bannerPlacementSelect === p.key && styles.adScreenPillActive,
                        ]}
                        onPress={() => setBannerPlacementSelect(p.key as any)}
                      >
                        <Text
                          style={[
                            styles.adScreenPillText,
                            bannerPlacementSelect === p.key && styles.adScreenPillTextActive,
                          ]}
                        >
                          {p.label}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                  <View style={{ flexDirection: 'row', gap: 10, marginTop: 16 }}>
                    {editingBannerId && (
                      <TouchableOpacity
                        style={[
                          styles.smallBtn,
                          { backgroundColor: colors.surfaceSubtle, flex: 1, borderWidth: 1, borderColor: colors.borderDark },
                        ]}
                        onPress={handleCancelEditBanner}
                      >
                        <Text style={{ color: colors.textSecondary, fontWeight: '700', fontSize: 13, textAlign: 'center' }}>
                          Cancel
                        </Text>
                      </TouchableOpacity>
                    )}
                    <TouchableOpacity
                      style={[styles.smallBtn, { backgroundColor: colors.primary, flex: 2 }]}
                      onPress={handleSaveCustomBanner}
                      disabled={creatingBanner}
                    >
                      {creatingBanner ? (
                        <ActivityIndicator size="small" color="#fff" />
                      ) : (
                        <Text style={{ color: '#fff', fontWeight: '700', fontSize: 13, textAlign: 'center' }}>
                          {editingBannerId ? '💾 Update Campaign' : '➕ Publish In-House Promotion'}
                        </Text>
                      )}
                    </TouchableOpacity>
                  </View>
                </View>

                {(() => {
                  const activePoolWeight = customBannersList
                    .filter((b) => b.isActive && (b.weightPercent ?? 100) > 0)
                    .reduce((sum, b) => sum + Math.max(1, b.weightPercent ?? 100), 0);
                  const inHousePoolPct =
                    adSettingsData.adProvider === 'custom'
                      ? 100
                      : adSettingsData.adProvider === 'admob'
                        ? 0
                        : Math.max(0, Math.min(100, adSettingsData.inHouseSharePercent ?? 50));

                  return customBannersList.map((banner) => {
                    const weight = banner.weightPercent ?? 100;
                    const poolShare =
                      banner.isActive && activePoolWeight > 0 && weight > 0
                        ? Math.round((weight / activePoolWeight) * 100)
                        : 0;
                    const overallShare = Math.round((poolShare * inHousePoolPct) / 100);
                    return (
                  <View key={banner.id} style={styles.adBannerItem}>
                    <View style={{ flex: 1, marginRight: 10 }}>
                      <Text style={{ fontWeight: '800', color: colors.textPrimary, fontSize: 14 }}>
                        {banner.title} ({banner.placement.toUpperCase()})
                      </Text>
                      <Text style={{ fontSize: 12, color: colors.textSecondary, marginTop: 4 }}>
                        {banner.description}
                      </Text>
                      <Text style={{ fontSize: 11, color: colors.primary, marginTop: 2 }} numberOfLines={1}>
                        🔗 {banner.targetUrl}
                      </Text>
                      <Text style={{ fontSize: 11, color: colors.textMuted, marginTop: 4 }}>
                        👁️ {banner.impressionCount ?? 0} views • 👆 {banner.clickCount ?? 0} clicks
                      </Text>
                      <Text style={{ fontSize: 11, fontWeight: '700', color: colors.primary, marginTop: 3 }}>
                        ⚖️ Weight: {weight} • {poolShare}% of In-House ({overallShare}% overall app traffic)
                      </Text>
                    </View>
                    <View style={{ alignItems: 'flex-end', gap: 6 }}>
                      <TouchableOpacity
                        style={[
                          styles.adStatusToggleBtn,
                          { backgroundColor: banner.isActive ? colors.successBg : colors.surfaceSubtle },
                        ]}
                        onPress={() => handleToggleBannerActive(banner)}
                      >
                        <Text
                          style={{
                            fontSize: 11,
                            fontWeight: '700',
                            color: banner.isActive ? colors.successText : colors.textSecondary,
                          }}
                        >
                          {banner.isActive ? 'Active' : 'Paused'}
                        </Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={[styles.smallBtn, { backgroundColor: colors.primaryLighter, paddingHorizontal: 10 }]}
                        onPress={() => handleStartEditBanner(banner)}
                      >
                        <Text style={{ color: colors.primary, fontSize: 11, fontWeight: '700' }}>Edit</Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={[styles.smallBtn, { backgroundColor: colors.errorBg, paddingHorizontal: 10 }]}
                        onPress={() => handleDeleteBanner(banner)}
                      >
                        <Text style={{ color: colors.error, fontSize: 11, fontWeight: '700' }}>Delete</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                    );
                  });
                })()}
              </View>
            )}

            {adsSubMode === 'preview' && (
              <View style={styles.card}>
                <Text style={[typography.h3, { marginBottom: 8 }]}>Live Preview Simulator</Text>
                <View style={styles.adPlacementRow}>
                  {[
                    { key: 'home', label: '🏠 Home' },
                    { key: 'results', label: '🔍 Results' },
                    { key: 'catalog', label: '📂 Category' },
                  ].map((p) => (
                    <TouchableOpacity
                      key={p.key}
                      style={[
                        styles.adScreenPill,
                        previewPlacement === p.key && styles.adScreenPillActive,
                      ]}
                      onPress={() => setPreviewPlacement(p.key as any)}
                    >
                      <Text
                        style={[
                          styles.adScreenPillText,
                          previewPlacement === p.key && styles.adScreenPillTextActive,
                        ]}
                      >
                        {p.label}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
                <Text style={[typography.caption, { marginTop: 12 }]}>
                  Status: {adSettingsData.adsEnabled ? 'Enabled' : 'Disabled'} • Provider:{' '}
                  {adSettingsData.adProvider}
                </Text>
              </View>
            )}
          </View>
        )}

        {/* 4B. Popup & Social Contacts Tab */}
        {activeTab === 'engagement' && (
          <View>
            {/* Home Screen Popup Card */}
            <View style={styles.adMasterCard}>
              <View style={{ flex: 1, marginRight: 12 }}>
                <Text style={styles.adMasterTitle}>Home Screen Popup</Text>
                <Text style={styles.adMasterSubtitle}>
                  {popupData.isEnabled
                    ? '🟢 Popup is ENABLED on the User App home screen.'
                    : '🔴 Popup is currently DISABLED.'}
                </Text>
              </View>
              <TouchableOpacity
                style={[
                  styles.adMasterToggle,
                  { backgroundColor: popupData.isEnabled ? '#10B981' : '#64748B' },
                ]}
                onPress={() =>
                  setPopupData((prev: any) => ({ ...prev, isEnabled: !prev.isEnabled }))
                }
              >
                <Text style={styles.adMasterToggleText}>
                  {popupData.isEnabled ? 'ON' : 'OFF'}
                </Text>
              </TouchableOpacity>
            </View>

            <View style={styles.card}>
              <Text style={styles.adFieldLabel}>Display Frequency</Text>
              <View style={styles.adPlacementRow}>
                {[
                  { key: 'once_per_session', label: 'Once Per Session' },
                  { key: 'once_per_day', label: 'Once Per Day' },
                  { key: 'always', label: 'Every App Open' },
                ].map((opt) => (
                  <TouchableOpacity
                    key={opt.key}
                    style={[
                      styles.adScreenPill,
                      (popupData.displayFrequency || 'once_per_session') === opt.key &&
                        styles.adScreenPillActive,
                    ]}
                    onPress={() =>
                      setPopupData((prev: any) => ({ ...prev, displayFrequency: opt.key }))
                    }
                  >
                    <Text
                      style={[
                        styles.adScreenPillText,
                        (popupData.displayFrequency || 'once_per_session') === opt.key &&
                          styles.adScreenPillTextActive,
                      ]}
                    >
                      {opt.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              <Text style={[styles.adFieldLabel, { marginTop: 12 }]}>Popup Title</Text>
              <TextInput
                style={styles.input}
                value={popupData.title || ''}
                onChangeText={(val) => setPopupData((prev: any) => ({ ...prev, title: val }))}
                placeholder="e.g. Big Diwali Wholesale Sale!"
                placeholderTextColor={colors.textMuted}
              />

              <Text style={[styles.adFieldLabel, { marginTop: 10 }]}>Description</Text>
              <TextInput
                style={[styles.input, { minHeight: 75, textAlignVertical: 'top' }]}
                multiline
                value={popupData.description || ''}
                onChangeText={(val) => setPopupData((prev: any) => ({ ...prev, description: val }))}
                placeholder="e.g. New battery & display lists updated daily. Tap below for wholesale rates."
                placeholderTextColor={colors.textMuted}
              />

              <Text style={[styles.adFieldLabel, { marginTop: 10 }]}>Banner Image URL (Optional)</Text>
              <TextInput
                style={styles.input}
                value={popupData.imageUrl || ''}
                onChangeText={(val) => setPopupData((prev: any) => ({ ...prev, imageUrl: val }))}
                placeholder="https://example.com/popup-banner.png"
                placeholderTextColor={colors.textMuted}
                autoCapitalize="none"
              />

              <Text style={[styles.adFieldLabel, { marginTop: 10 }]}>Action Button Text (Optional)</Text>
              <TextInput
                style={styles.input}
                value={popupData.actionText || ''}
                onChangeText={(val) => setPopupData((prev: any) => ({ ...prev, actionText: val }))}
                placeholder="e.g. Order on WhatsApp"
                placeholderTextColor={colors.textMuted}
              />

              <Text style={[styles.adFieldLabel, { marginTop: 10 }]}>Action Destination URL (Optional)</Text>
              <TextInput
                style={styles.input}
                value={popupData.actionUrl || ''}
                onChangeText={(val) => setPopupData((prev: any) => ({ ...prev, actionUrl: val }))}
                placeholder="https://wa.me/919876543210"
                placeholderTextColor={colors.textMuted}
                autoCapitalize="none"
              />

              <TouchableOpacity
                style={[styles.smallBtn, { backgroundColor: colors.primary, marginTop: 16 }]}
                onPress={handleSavePopupSettings}
                disabled={savingPopup}
              >
                {savingPopup ? (
                  <ActivityIndicator size="small" color="#fff" />
                ) : (
                  <Text style={{ color: '#fff', fontWeight: '700', fontSize: 13, textAlign: 'center' }}>
                    💾 Save Home Popup Settings
                  </Text>
                )}
              </TouchableOpacity>
            </View>

            {/* Social Media Floating Contacts Card */}
            <View style={[styles.adMasterCard, { marginTop: 10 }]}>
              <View style={{ flex: 1, marginRight: 12 }}>
                <Text style={styles.adMasterTitle}>Floating Social Contacts</Text>
                <Text style={styles.adMasterSubtitle}>
                  {socialData.isEnabled
                    ? '🟢 Floating contact button & Profile links are ACTIVE.'
                    : '🔴 Social contact links are currently HIDDEN.'}
                </Text>
              </View>
              <TouchableOpacity
                style={[
                  styles.adMasterToggle,
                  { backgroundColor: socialData.isEnabled ? '#10B981' : '#64748B' },
                ]}
                onPress={() =>
                  setSocialData((prev: any) => ({ ...prev, isEnabled: !prev.isEnabled }))
                }
              >
                <Text style={styles.adMasterToggleText}>
                  {socialData.isEnabled ? 'ON' : 'OFF'}
                </Text>
              </TouchableOpacity>
            </View>

            <View style={styles.card}>
              {/* WhatsApp */}
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                <Text style={styles.adFieldLabel}>WhatsApp</Text>
                <TouchableOpacity
                  style={[
                    styles.adScreenPill,
                    socialData.whatsappEnabled && styles.adScreenPillActive,
                  ]}
                  onPress={() =>
                    setSocialData((prev: any) => ({
                      ...prev,
                      whatsappEnabled: !prev.whatsappEnabled,
                    }))
                  }
                >
                  <Text
                    style={[
                      styles.adScreenPillText,
                      socialData.whatsappEnabled && styles.adScreenPillTextActive,
                    ]}
                  >
                    {socialData.whatsappEnabled ? '✓ Enabled' : 'Disabled'}
                  </Text>
                </TouchableOpacity>
              </View>
              <TextInput
                style={styles.input}
                value={socialData.whatsappValue || ''}
                onChangeText={(val) =>
                  setSocialData((prev: any) => ({ ...prev, whatsappValue: val }))
                }
                placeholder="+919876543210 or https://wa.me/919876543210"
                placeholderTextColor={colors.textMuted}
                autoCapitalize="none"
              />

              {/* Instagram */}
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 14, marginBottom: 6 }}>
                <Text style={styles.adFieldLabel}>Instagram</Text>
                <TouchableOpacity
                  style={[
                    styles.adScreenPill,
                    socialData.instagramEnabled && styles.adScreenPillActive,
                  ]}
                  onPress={() =>
                    setSocialData((prev: any) => ({
                      ...prev,
                      instagramEnabled: !prev.instagramEnabled,
                    }))
                  }
                >
                  <Text
                    style={[
                      styles.adScreenPillText,
                      socialData.instagramEnabled && styles.adScreenPillTextActive,
                    ]}
                  >
                    {socialData.instagramEnabled ? '✓ Enabled' : 'Disabled'}
                  </Text>
                </TouchableOpacity>
              </View>
              <TextInput
                style={styles.input}
                value={socialData.instagramUrl || ''}
                onChangeText={(val) =>
                  setSocialData((prev: any) => ({ ...prev, instagramUrl: val }))
                }
                placeholder="https://instagram.com/jhankarmobile"
                placeholderTextColor={colors.textMuted}
                autoCapitalize="none"
              />

              {/* Telegram */}
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 14, marginBottom: 6 }}>
                <Text style={styles.adFieldLabel}>Telegram</Text>
                <TouchableOpacity
                  style={[
                    styles.adScreenPill,
                    socialData.telegramEnabled && styles.adScreenPillActive,
                  ]}
                  onPress={() =>
                    setSocialData((prev: any) => ({
                      ...prev,
                      telegramEnabled: !prev.telegramEnabled,
                    }))
                  }
                >
                  <Text
                    style={[
                      styles.adScreenPillText,
                      socialData.telegramEnabled && styles.adScreenPillTextActive,
                    ]}
                  >
                    {socialData.telegramEnabled ? '✓ Enabled' : 'Disabled'}
                  </Text>
                </TouchableOpacity>
              </View>
              <TextInput
                style={styles.input}
                value={socialData.telegramUrl || ''}
                onChangeText={(val) =>
                  setSocialData((prev: any) => ({ ...prev, telegramUrl: val }))
                }
                placeholder="https://t.me/mobimatch_updates"
                placeholderTextColor={colors.textMuted}
                autoCapitalize="none"
              />

              <TouchableOpacity
                style={[styles.smallBtn, { backgroundColor: colors.primary, marginTop: 16 }]}
                onPress={handleSaveSocialSettings}
                disabled={savingSocial}
              >
                {savingSocial ? (
                  <ActivityIndicator size="small" color="#fff" />
                ) : (
                  <Text style={{ color: '#fff', fontWeight: '700', fontSize: 13, textAlign: 'center' }}>
                    💾 Save Social Contact Settings
                  </Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        )}

        {/* 5. Admin Allowlist Tab */}
        {activeTab === 'allowlist' && (
          <View>
            <Text style={[typography.h3, { marginBottom: 8 }]}>Add Admin Email</Text>
            <View style={{ flexDirection: 'row', gap: 8, marginBottom: 16 }}>
              <TextInput
                style={[styles.input, { flex: 1 }]}
                placeholder="admin@example.com"
                value={newAdminEmail}
                onChangeText={setNewAdminEmail}
                autoCapitalize="none"
              />
              <TouchableOpacity
                style={[styles.smallBtn, { backgroundColor: colors.primary, height: 44 }]}
                onPress={async () => {
                  if (!newAdminEmail.trim()) return;
                  try {
                    await adminApi.addAdmin(newAdminEmail.trim());
                    setNewAdminEmail('');
                    loadAdmins();
                  } catch (e: any) {
                    Alert.alert('Error', e.message || 'Cannot add admin');
                  }
                }}
              >
                <Text style={{ color: '#fff', fontWeight: '600' }}>Add</Text>
              </TouchableOpacity>
            </View>

            <Text style={[typography.h3, { marginBottom: 12 }]}>
              Allowlisted Administrators ({adminsList.length})
            </Text>
            {adminsList.map((adm) => {
              const isSelf =
                currentUser?.email &&
                adm.emailNormalized.toLowerCase() === currentUser.email.toLowerCase().trim();
              const isEnvAdmin =
                adm.emailNormalized.toLowerCase() === 'contact.mobimatch@gmail.com' ||
                adm.emailNormalized.toLowerCase() === 'jaisinghrajput9461@gmail.com' ||
                (appConfig &&
                  adm.emailNormalized.toLowerCase() ===
                    (appConfig as any).initialAdminEmail?.toLowerCase());

              return (
                <View key={adm.id} style={styles.listItem}>
                  <View style={{ flex: 1, marginRight: 10 }}>
                    <Text style={{ fontWeight: '700', color: colors.textPrimary }} numberOfLines={1}>
                      {adm.emailNormalized}
                    </Text>
                    {isSelf ? (
                      <Text style={{ fontSize: 11, color: colors.primary, fontWeight: '600', marginTop: 2 }}>
                        Your Account (Active Session)
                      </Text>
                    ) : isEnvAdmin ? (
                      <Text style={{ fontSize: 11, color: colors.warning, fontWeight: '600', marginTop: 2 }}>
                        Primary System Administrator
                      </Text>
                    ) : null}
                  </View>

                  {isSelf ? (
                    <View style={styles.selfAdminBadge}>
                      <Text style={styles.selfAdminBadgeText}>👤 You</Text>
                    </View>
                  ) : isEnvAdmin ? (
                    <View style={styles.envAdminBadge}>
                      <Text style={styles.envAdminBadgeText}>🛡️ Primary</Text>
                    </View>
                  ) : (
                    <TouchableOpacity
                      style={[styles.smallBtn, { backgroundColor: colors.errorBg }]}
                      onPress={() => {
                        Alert.alert(
                          'Remove Administrator',
                          `Remove ${adm.emailNormalized} from the admin allowlist?`,
                          [
                            { text: 'Cancel', style: 'cancel' },
                            {
                              text: 'Remove',
                              style: 'destructive',
                              onPress: async () => {
                                try {
                                  await adminApi.removeAdmin(adm.id);
                                  loadAdmins();
                                } catch (e: any) {
                                  Alert.alert('Error', e.message || 'Cannot remove admin');
                                }
                              },
                            },
                          ]
                        );
                      }}
                    >
                      <Text style={{ color: colors.error, fontSize: 12, fontWeight: '600' }}>
                        Remove
                      </Text>
                    </TouchableOpacity>
                  )}
                </View>
              );
            })}
          </View>
        )}

        <View style={{ height: 40 }} />
      </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  centerCard: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: spacing.lg },
  splashLogo: { width: 96, height: 96, borderRadius: 20, marginBottom: 16 },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: 10,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  headerLeft: { flexDirection: 'row', alignItems: 'center', flex: 1 },
  bigHamburgerBtn: {
    width: 48,
    height: 48,
    borderRadius: 10,
    backgroundColor: colors.background,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: colors.borderDark,
    elevation: 2,
  },
  bigHamburgerBar: {
    width: 22,
    height: 3,
    backgroundColor: colors.textPrimary,
    borderRadius: 2,
    marginVertical: 2.2,
  },
  headerTitle: { fontSize: 17, fontWeight: '800', color: colors.textPrimary },
  headerSubtitle: { fontSize: 12, color: colors.primary, fontWeight: '600' },
  headerRightBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 6,
    paddingHorizontal: 10,
    backgroundColor: colors.background,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
  },
  headerRightEmail: { fontSize: 12, fontWeight: '600', color: colors.textSecondary, maxWidth: 100 },
  sidebarOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 1000,
    flexDirection: 'row',
  },
  sidebarBackdrop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(15, 23, 42, 0.55)',
  },
  sidebarDrawer: {
    width: 300,
    maxWidth: '82%',
    height: '100%',
    backgroundColor: colors.surface,
    elevation: 20,
    zIndex: 1001,
  },
  sidebarHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: 16,
    backgroundColor: colors.primary,
  },
  sidebarAppTitle: { color: '#fff', fontSize: 18, fontWeight: '800' },
  statusRow: { flexDirection: 'row', alignItems: 'center', marginTop: 2 },
  statusDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#10B981', marginRight: 6 },
  statusOnlineText: { color: '#E0F2FE', fontSize: 11, fontWeight: '600' },
  sidebarCloseBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: 'rgba(255,255,255,0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  sidebarCloseText: { color: '#fff', fontSize: 16, fontWeight: '700' },
  sidebarUserCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.md,
    backgroundColor: colors.surfaceSubtle,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  sidebarAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.primaryLight,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
    borderWidth: 1,
    borderColor: colors.primary,
  },
  sidebarAvatarText: { fontSize: 18, fontWeight: '800', color: colors.primary },
  sidebarUserEmail: { fontSize: 13, fontWeight: '700', color: colors.textPrimary },
  sidebarUserRole: { fontSize: 11, color: colors.textSecondary, marginTop: 1 },
  sidebarNavScroll: { flex: 1, paddingHorizontal: 10, paddingTop: 8 },
  navSectionHeader: {
    fontSize: 10,
    fontWeight: '800',
    color: colors.textMuted,
    letterSpacing: 1,
    marginTop: 14,
    marginBottom: 6,
    paddingHorizontal: 8,
  },
  navItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 11,
    paddingHorizontal: 10,
    borderRadius: 10,
    marginBottom: 4,
    position: 'relative',
  },
  navItemActive: { backgroundColor: colors.primaryLight },
  navItemIcon: { fontSize: 20, marginRight: 12, width: 26, textAlign: 'center' },
  navItemText: { fontSize: 14, fontWeight: '600', color: colors.textPrimary },
  navItemTextActive: { color: colors.primary, fontWeight: '800' },
  navItemDesc: { fontSize: 11, color: colors.textSecondary, marginTop: 1 },
  activePill: { width: 4, height: 22, backgroundColor: colors.primary, borderRadius: 2 },
  sidebarFooter: {
    padding: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    backgroundColor: colors.surfaceSubtle,
  },
  sidebarLogoutBtn: {
    backgroundColor: colors.errorBg,
    paddingVertical: 10,
    borderRadius: 8,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.errorBorder,
  },
  sidebarLogoutText: { color: colors.error, fontWeight: '700', fontSize: 13 },
  versionText: { textAlign: 'center', fontSize: 10, color: colors.textMuted, marginTop: 8 },
  scrollContent: { flex: 1, padding: spacing.md },
  label: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textSecondary,
    marginBottom: 6,
  },
  input: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.borderDark,
    borderRadius: 8,
    padding: 10,
    fontSize: 15,
  },
  button: {
    width: '100%',
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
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
  smallBtn: {
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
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
    padding: 12,
    borderRadius: 8,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: colors.border,
  },
  card: {
    backgroundColor: colors.surface,
    padding: 12,
    borderRadius: 8,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: colors.border,
  },
  iconActionBtn: { paddingVertical: 6, paddingHorizontal: 10, borderRadius: 6 },
  statsRow: { flexDirection: 'row', gap: 8, marginBottom: 12 },
  statCard: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.border,
    paddingVertical: 10,
    paddingHorizontal: 10,
    alignItems: 'center',
  },
  statNumber: { fontSize: 18, fontWeight: '800', color: colors.primary },
  statLabel: { fontSize: 11, fontWeight: '600', color: colors.textSecondary, marginTop: 2 },
  userDetailPanel: {
    marginTop: 10,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: colors.borderLight,
  },
  userDetailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 4,
  },
  userDetailLabel: { fontSize: 12, color: colors.textSecondary, fontWeight: '600' },
  userDetailValue: { fontSize: 12, color: colors.textPrimary, fontWeight: '700' },
  selfAdminBadge: {
    paddingVertical: 6,
    paddingHorizontal: 10,
    backgroundColor: colors.primaryLight,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: colors.primary,
  },
  selfAdminBadgeText: { color: colors.primary, fontSize: 11, fontWeight: '700' },
  envAdminBadge: {
    paddingVertical: 6,
    paddingHorizontal: 10,
    backgroundColor: colors.warningBg,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: colors.warningBorder,
  },
  envAdminBadgeText: { color: colors.warningText, fontSize: 11, fontWeight: '700' },
  adMasterCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.surface,
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
    borderWidth: 1.5,
    borderColor: colors.borderDark,
  },
  adMasterTitle: { fontSize: 16, fontWeight: '800', color: colors.textPrimary },
  adMasterSubtitle: { fontSize: 12, color: colors.textSecondary, marginTop: 3 },
  adMasterToggle: { paddingVertical: 10, paddingHorizontal: 18, borderRadius: 10 },
  adMasterToggleText: { color: '#FFFFFF', fontWeight: '800', fontSize: 14 },
  adFieldLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.textPrimary,
    marginBottom: 6,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  adPlacementRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  adModePill: {
    flex: 1,
    minWidth: 100,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 8,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.background,
    alignItems: 'center',
  },
  adModePillActive: { borderColor: colors.primary, backgroundColor: colors.primaryLighter },
  adModePillText: { fontSize: 12, fontWeight: '600', color: colors.textSecondary },
  adModePillTextActive: { color: colors.primary, fontWeight: '800' },
  adScreenPill: {
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 8,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.background,
  },
  adScreenPillActive: { borderColor: colors.success, backgroundColor: colors.successBg },
  adScreenPillText: { fontSize: 12, fontWeight: '600', color: colors.textSecondary },
  adScreenPillTextActive: { color: colors.successText, fontWeight: '800' },
  adSubNav: {
    flexDirection: 'row',
    backgroundColor: colors.borderDark,
    borderRadius: 10,
    padding: 3,
    marginBottom: 14,
    gap: 4,
  },
  adSubNavBtn: { flex: 1, paddingVertical: 10, borderRadius: 8, alignItems: 'center' },
  adSubNavBtnActive: { backgroundColor: colors.surface },
  adSubNavText: { fontSize: 12, fontWeight: '600', color: colors.textSecondary },
  adSubNavTextActive: { color: colors.primary, fontWeight: '800' },
  adBannerItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: colors.surface,
    padding: 12,
    borderRadius: 8,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: colors.border,
  },
  adStatusToggleBtn: {
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: colors.border,
  },
});

export default function App() {
  return (
    <SafeAreaProvider>
      <AdminAppContent />
    </SafeAreaProvider>
  );
}
