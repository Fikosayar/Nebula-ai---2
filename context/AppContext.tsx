
import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { User, FileItem, Folder, AppSettings, LogEntry, AppTheme, CloudConfig } from '../types';
import { db } from '../utils/db';
import { CloudService } from '../utils/cloudDb';
import { CLOUD_CONFIG } from '../config';

interface AppContextType {
  user: User | null;
  login: (provider: string, data?: any) => Promise<void>;
  register: (data: User) => Promise<void>;
  logout: () => void;
  files: FileItem[];
  folders: Folder[];
  addFile: (file: FileItem) => void;
  deleteFiles: (ids: string[]) => void;
  addFolder: (name: string, parentId: string | null) => void;
  logs: LogEntry[];
  addLog: (log: LogEntry) => void;
  settings: AppSettings;
  updateSettings: (newSettings: Partial<AppSettings>) => void;
  currentFolderId: string | null;
  setCurrentFolderId: (id: string | null) => void;
  moveFiles: (fileIds: string[], targetFolderId: string | null) => void;
  t: (key: string) => string;
  // Community
  communityFiles: FileItem[];
  publishFile: (file: FileItem) => Promise<void>;
  syncCommunity: () => Promise<void>;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

const DEFAULT_SETTINGS: AppSettings = {
  theme: AppTheme.LIGHT,
  language: 'tr', // Default language Turkish based on preference
  webhookUrl: '',
  webhookEnabled: false,
  quotaLimit: 1000,
  quotaUsed: 0,
  cloudConfig: {
    baserowUrl: CLOUD_CONFIG.baserowUrl,
    baserowToken: CLOUD_CONFIG.baserowToken,
    baserowTableId: CLOUD_CONFIG.baserowTableId,
    minioEndpoint: CLOUD_CONFIG.minioEndpoint,
    minioAccessKey: CLOUD_CONFIG.minioAccessKey,
    minioSecretKey: CLOUD_CONFIG.minioSecretKey,
    minioBucket: CLOUD_CONFIG.minioBucket
  }
};

const dictionary: any = {
  en: {
    dashboard: 'Dashboard',
    imageStudio: 'Image Studio',
    videoStudio: 'Video Studio',
    library: 'Library',
    aiAssistant: 'AI Assistant',
    settings: 'Settings',
    signOut: 'Sign Out',
    welcome: 'Welcome back',
    explore: 'Explore',
    
    // Auth
    login: 'Login',
    register: 'Register',
    emailLabel: 'Email Address',
    passwordLabel: 'Password',
    fullNameLabel: 'Full Name',
    phoneLabel: 'Phone Number',
    apiKeyLabel: 'Gemini API Key (Optional)',
    signInBtn: 'Sign In',
    createAccountBtn: 'Create Account',
    orQuickAccess: 'Or Quick Access',
    manualKeyPlaceholder: 'Enter API Key directly...',
    devLoginBtn: 'Dev Login',
    registerSuccess: 'Registration successful! Please login.',
    configError: 'Server configuration missing. Check config.ts file.',
    opFailed: 'Operation failed',

    // Server Config
    serverConfigTitle: 'Server Configuration',
    serverConfigDesc: 'Connect to your Baserow instance to enable user authentication.',
    baserowUrlLabel: 'Baserow URL',
    baserowTokenLabel: 'Baserow Token',
    tableIdLabel: 'Table ID',
    minioConfig: 'MinIO Storage Config',
    endpointLabel: 'Endpoint',
    accessKeyLabel: 'Access Key',
    secretKeyLabel: 'Secret Key',
    bucketLabel: 'Bucket Name',
    saveConnectBtn: 'Save & Connect',
    cancelBtn: 'Cancel',
    
    // Tools
    generate: 'Generate',
    edit: 'Edit',
    merge: 'Merge',
    imageSettings: 'Image Settings',
    promptLabel: 'Prompt',
    qualityLabel: 'Image Quality',
    aspectRatio: 'Aspect Ratio',
    creativityLabel: 'Creativity (Seed)',
    generating: 'Generating...',
    genBtn: 'Generate Image',
    uploadPlaceholder: 'Upload an image or select from library',
    instructionLabel: 'Edit Instruction',
    processing: 'Processing...',
    applyEdit: 'Apply Edit',
    mergePromptLabel: 'Merge Prompt',
    layers: 'Layers',
    noLayers: 'No layers added. Upload or select from library.',
    opacity: 'Opacity',
    blendMode: 'Blend Mode',
    mergeDown: 'Merge & Save to Library',
    download: 'Download',
    dreaming: 'Dreaming...',
    masterpiece: 'Your masterpiece will appear here',
    selectFromLib: 'Select from Library',
    enhancePrompt: 'Enhance Prompt',
    enhancing: 'Enhancing...',
    
    // Video
    videoGenTitle: 'Veo Video Generator',
    videoSettings: 'Video Settings',
    videoDescLabel: 'Video Prompt',
    duration: 'Duration',
    seconds: 'Seconds',
    resolution: 'Resolution',
    firstFrame: 'First Frame',
    lastFrame: 'Last Frame',
    clickToUpload: 'Click to Upload',
    backgroundMusic: 'Background Music',
    rendering: 'Rendering Video...',
    genVideoBtn: 'Generate Video',
    videoBeta: 'Video editing capabilities are currently in beta.',
    videoPreview: 'Generated video preview',
    
    // Timeline
    timeline: 'Timeline',
    montage: 'Montage Editor',
    addClip: 'Add Clip',
    renderTimeline: 'Render Montage',
    renderingTimeline: 'Merging clips...',
    removeClip: 'Remove Clip',
    moveLeft: 'Move Left',
    moveRight: 'Move Right',
    
    // Library
    myLibrary: 'My Library',
    uploadBtn: 'Upload',
    newFolder: 'New Folder',
    folderNamePlaceholder: 'Folder Name',
    createBtn: 'Create',
    selected: 'Selected',
    emptyFolder: 'This folder is empty',
    back: 'Back',
    imageProperties: 'Image Properties',
    fileName: 'File Name',
    created: 'Created',
    close: 'Close',
    shareCommunity: 'Share to Community',
    
    // Chat
    chatTitle: 'Creative Assistant',
    resetBtn: 'Reset Chat',
    chatPlaceholder: 'Ask for help with prompts...',
    
    // Settings
    genSettings: 'General Settings',
    dbSettings: 'Database Settings',
    languageLabel: 'Language',
    accountLabel: 'Account',
    webhookTitle: 'Webhook Settings',
    enabled: 'Enabled',
    disabled: 'Disabled',
    targetUrl: 'Target URL',
    saveConfig: 'Save Configuration',
    sysLogs: 'System Logs',
    noActivity: 'No recent activity',
    dbDesc: 'Configure external services for data persistence.',
    baserowConfig: 'Baserow Database Config',
    minioConfigTitle: 'MinIO Config',
    
    // Values
    square: 'Square (1:1)',
    landscape: 'Landscape (16:9)',
    portrait: 'Portrait (9:16)',
    wide: 'Wide (4:3)',
    tall: 'Tall (3:4)',
    normal: 'Normal',
    multiply: 'Multiply',
    screen: 'Screen',
    overlay: 'Overlay',
    darken: 'Darken',
    lighten: 'Lighten',
    
    // Dashboard
    totalFiles: 'Total Files',
    quotaUsed: 'Quota Used',
    successRate: 'Success Rate',
    usageAnalytics: 'Usage Analytics',
    recentActivity: 'Recent Activity',
    op: 'Operation'
  },
  tr: {
    dashboard: 'Kontrol Paneli',
    imageStudio: 'Görsel Stüdyosu',
    videoStudio: 'Video Stüdyosu',
    library: 'Kütüphane',
    aiAssistant: 'Yapay Zeka Asistanı',
    settings: 'Ayarlar',
    signOut: 'Çıkış Yap',
    welcome: 'Hoşgeldiniz',
    explore: 'Keşfet',
    
    // Auth
    login: 'Giriş Yap',
    register: 'Kayıt Ol',
    emailLabel: 'E-posta Adresi',
    passwordLabel: 'Şifre',
    fullNameLabel: 'Ad Soyad',
    phoneLabel: 'Telefon Numarası',
    apiKeyLabel: 'Gemini API Anahtarı (İsteğe Bağlı)',
    signInBtn: 'Giriş Yap',
    createAccountBtn: 'Hesap Oluştur',
    orQuickAccess: 'Veya Hızlı Erişim',
    manualKeyPlaceholder: 'API Anahtarını doğrudan girin...',
    devLoginBtn: 'Geliştirici Girişi',
    registerSuccess: 'Kayıt başarılı! Lütfen giriş yapın.',
    configError: 'Sunucu ayarları eksik. Lütfen config.ts dosyasını kontrol edin.',
    opFailed: 'İşlem başarısız',

    // Server Config
    serverConfigTitle: 'Sunucu Yapılandırması',
    serverConfigDesc: 'Kullanıcı kimlik doğrulamasını etkinleştirmek için Baserow örneğinize bağlanın.',
    baserowUrlLabel: 'Baserow URL',
    baserowTokenLabel: 'Baserow Token',
    tableIdLabel: 'Tablo ID',
    minioConfig: 'MinIO Depolama Ayarları',
    endpointLabel: 'Endpoint (Uç Nokta)',
    accessKeyLabel: 'Erişim Anahtarı (Access Key)',
    secretKeyLabel: 'Gizli Anahtar (Secret Key)',
    bucketLabel: 'Bucket Adı',
    saveConnectBtn: 'Kaydet ve Bağlan',
    cancelBtn: 'İptal',
    
    // Tools
    generate: 'Oluştur',
    edit: 'Düzenle',
    merge: 'Birleştir',
    imageSettings: 'Görsel Ayarları',
    promptLabel: 'İstem (Prompt)',
    qualityLabel: 'Görsel Kalitesi',
    aspectRatio: 'En Boy Oranı',
    creativityLabel: 'Yaratıcılık (Seed)',
    generating: 'Oluşturuluyor...',
    genBtn: 'Görsel Oluştur',
    uploadPlaceholder: 'Bir resim yükleyin veya kütüphaneden seçin',
    instructionLabel: 'Düzenleme Talimatı',
    processing: 'İşleniyor...',
    applyEdit: 'Düzenlemeyi Uygula',
    mergePromptLabel: 'Birleştirme İstemi',
    layers: 'Katmanlar',
    noLayers: 'Katman eklenmedi. Yükleyin veya kütüphaneden seçin.',
    opacity: 'Opaklık',
    blendMode: 'Karışım Modu',
    mergeDown: 'Birleştir ve Kaydet',
    download: 'İndir',
    dreaming: 'Hayal ediliyor...',
    masterpiece: 'Eseriniz burada görünecek',
    selectFromLib: 'Kütüphaneden Seç',
    enhancePrompt: 'İstemi Geliştir',
    enhancing: 'Geliştiriliyor...',
    
    // Video
    videoGenTitle: 'Veo Video Oluşturucu',
    videoSettings: 'Video Ayarları',
    videoDescLabel: 'Video İstemi',
    duration: 'Süre',
    seconds: 'Saniye',
    resolution: 'Çözünürlük',
    firstFrame: 'İlk Kare',
    lastFrame: 'Son Kare',
    clickToUpload: 'Yüklemek için tıkla',
    backgroundMusic: 'Arkaplan Müziği',
    rendering: 'Video İşleniyor...',
    genVideoBtn: 'Video Oluştur',
    videoBeta: 'Video düzenleme özellikleri şu anda beta aşamasında.',
    videoPreview: 'Oluşturulan video önizlemesi',
    
    // Timeline
    timeline: 'Zaman Çizelgesi',
    montage: 'Video Montaj',
    addClip: 'Klip Ekle',
    renderTimeline: 'Montajı Oluştur',
    renderingTimeline: 'Klipler birleştiriliyor...',
    removeClip: 'Klibi Sil',
    moveLeft: 'Sola Taşı',
    moveRight: 'Sağa Taşı',
    
    // Library
    myLibrary: 'Kütüphanem',
    uploadBtn: 'Yükle',
    newFolder: 'Yeni Klasör',
    folderNamePlaceholder: 'Klasör Adı',
    createBtn: 'Oluştur',
    selected: 'Seçildi',
    emptyFolder: 'Bu klasör boş',
    back: 'Geri',
    imageProperties: 'Görsel Özellikleri',
    fileName: 'Dosya Adı',
    created: 'Oluşturulma',
    close: 'Kapat',
    shareCommunity: 'Toplulukta Paylaş',
    
    // Chat
    chatTitle: 'Yaratıcı Asistan',
    resetBtn: 'Sohbeti Sıfırla',
    chatPlaceholder: 'İstemler konusunda yardım isteyin...',
    
    // Settings
    genSettings: 'Genel Ayarlar',
    dbSettings: 'Veritabanı Ayarları',
    languageLabel: 'Dil',
    accountLabel: 'Hesap',
    webhookTitle: 'Webhook Ayarları',
    enabled: 'Aktif',
    disabled: 'Pasif',
    targetUrl: 'Hedef URL',
    saveConfig: 'Ayarları Kaydet',
    sysLogs: 'Sistem Kayıtları',
    noActivity: 'Son aktivite yok',
    dbDesc: 'Veri kalıcılığı için harici servisleri yapılandırın.',
    baserowConfig: 'Baserow Veritabanı Ayarları',
    minioConfigTitle: 'MinIO Ayarları',
    
    // Values
    square: 'Kare (1:1)',
    landscape: 'Yatay (16:9)',
    portrait: 'Dikey (9:16)',
    wide: 'Geniş (4:3)',
    tall: 'Uzun (3:4)',
    normal: 'Normal',
    multiply: 'Çoğalt (Multiply)',
    screen: 'Ekran (Screen)',
    overlay: 'Kaplama (Overlay)',
    darken: 'Koyulaştır',
    lighten: 'Aydınlat',
    
    // Dashboard
    totalFiles: 'Toplam Dosya',
    quotaUsed: 'Kota Kullanımı',
    successRate: 'Başarı Oranı',
    usageAnalytics: 'Kullanım Analizi',
    recentActivity: 'Son Aktiviteler',
    op: 'İşlem'
  }
};

export const AppProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [files, setFiles] = useState<FileItem[]>([]);
  const [folders, setFolders] = useState<Folder[]>([]);
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [currentFolderId, setCurrentFolderId] = useState<string | null>(null);
  const [dbReady, setDbReady] = useState(false);
  const [communityFiles, setCommunityFiles] = useState<FileItem[]>([]);

  // Initialize DB and load settings
  useEffect(() => {
    const initData = async () => {
      try {
        await db.init();
        
        // 1. Load LocalStorage Settings
        const localSettings = localStorage.getItem('nebula_settings');
        let initialSettings = { ...DEFAULT_SETTINGS }; // Use default config as base

        if (localSettings) {
             try {
                const parsed = JSON.parse(localSettings);
                // Merge carefully: Preserve config.ts values if localstorage has empty/old values
                initialSettings = { 
                    ...initialSettings, 
                    ...parsed, 
                    cloudConfig: { 
                        ...initialSettings.cloudConfig, 
                        // Prioritize config.ts if available, otherwise allow overwrite if intended.
                        // For this use case (Hardcoded Config), we force CLOUD_CONFIG over saved settings
                        // if CLOUD_CONFIG has values.
                        baserowUrl: CLOUD_CONFIG.baserowUrl || parsed.cloudConfig?.baserowUrl || '',
                        baserowToken: CLOUD_CONFIG.baserowToken || parsed.cloudConfig?.baserowToken || '',
                        baserowTableId: CLOUD_CONFIG.baserowTableId || parsed.cloudConfig?.baserowTableId || '',
                        // MinIO is optional, let saved values override if needed or use config
                        minioEndpoint: CLOUD_CONFIG.minioEndpoint || parsed.cloudConfig?.minioEndpoint || '',
                        minioAccessKey: CLOUD_CONFIG.minioAccessKey || parsed.cloudConfig?.minioAccessKey || '',
                        minioSecretKey: CLOUD_CONFIG.minioSecretKey || parsed.cloudConfig?.minioSecretKey || '',
                        minioBucket: CLOUD_CONFIG.minioBucket || parsed.cloudConfig?.minioBucket || '',
                    }
                };
             } catch(e) {}
        }

        setSettings(initialSettings);

        // Load other data from Local DB (IndexedDB)
        const [loadedFiles, loadedFolders, loadedLogs] = await Promise.all([
          db.getAllFiles(),
          db.getAllFolders(),
          db.getAllLogs()
        ]);
        
        setFolders(loadedFolders);
        setLogs(loadedLogs);
        
        // Initially set files from local DB. Cloud sync will filter/update this later.
        setFiles(loadedFiles);
        setDbReady(true);

      } catch (e) {
        console.error("Failed to initialize DB:", e);
      }
    };

    initData();

    // Check LocalStorage for user session
    const savedUser = localStorage.getItem('nebula_user');
    if (savedUser) {
       try {
         setUser(JSON.parse(savedUser));
       } catch (e) {
         localStorage.removeItem('nebula_user');
       }
    }
  }, []);

  // Sync with Cloud (Baserow) for Files - ONLY AFTER USER LOGIN
  useEffect(() => {
    const syncCloud = async () => {
        if (dbReady && user && user.provider === 'cloud' && settings.cloudConfig.baserowUrl) {
            const cloudService = new CloudService(settings.cloudConfig);
            if (cloudService.isConfigValid()) {
                // IMPORTANT: Pass user email to sync specific user's data
                const remoteFiles = await cloudService.syncFromBaserow(user.email);
                
                setFiles(prevLocalFiles => {
                     const unsyncedLocalFiles = prevLocalFiles.filter(f => !f.metadata?.baserowRowId);
                     // Combine: Remote Files + Unsynced Local Files
                     return [...remoteFiles, ...unsyncedLocalFiles];
                });

                // Also optionally persist remote files to local DB for offline access (cache)
                if (remoteFiles.length > 0) {
                   Promise.all(remoteFiles.map(f => db.addFile(f)))
                     .catch(err => console.error("Error persisting synced files", err));
                }
                
                // Sync Community Files
                syncCommunity();
            }
        }
    };
    syncCloud();
  }, [dbReady, settings.cloudConfig, user]);

  const syncCommunity = async () => {
      if (user && user.provider === 'cloud') {
          const cloudService = new CloudService(settings.cloudConfig);
          const publicFiles = await cloudService.syncCommunityFiles(user.email);
          setCommunityFiles(publicFiles);
      }
  };

  const publishFile = async (file: FileItem) => {
      if (!file.metadata?.baserowRowId || !user) return;
      const cloudService = new CloudService(settings.cloudConfig);
      await cloudService.publishToCommunity(file.id, file.metadata.baserowRowId, file.metadata);
      alert(t('registerSuccess')); // Reuse success message or add new one
      syncCommunity();
  };

  // Apply theme
  useEffect(() => {
    const html = document.querySelector('html');
    if (html) {
      html.classList.remove('light', 'dark');
      html.classList.add(settings.theme);
    }
  }, [settings.theme]);

  // --- AUTH ACTIONS ---

  const login = async (provider: string, data?: any) => {
    if (provider === 'cloud') {
        const cloudService = new CloudService(settings.cloudConfig);
        const loggedInUser = await cloudService.loginUser(data.email, data.password);
        
        setUser(loggedInUser);
        localStorage.setItem('nebula_user', JSON.stringify(loggedInUser));

        // Apply Cloud Settings if available
        if (loggedInUser.savedSettings && Object.keys(loggedInUser.savedSettings).length > 0) {
             const mergedSettings = { ...settings, ...loggedInUser.savedSettings };
             mergedSettings.cloudConfig = settings.cloudConfig;
             
             setSettings(mergedSettings);
             db.saveSettings(mergedSettings);
             localStorage.setItem('nebula_settings', JSON.stringify(mergedSettings));
        }
    } else {
        const newUser: User = {
            id: 'user-' + Date.now(),
            name: provider === 'developer' ? 'Dev User' : 'Google User',
            email: 'user@nebula.ai',
            avatar: 'https://picsum.photos/100/100',
            provider: provider as any,
            apiKey: data, 
        };
        setUser(newUser);
        localStorage.setItem('nebula_user', JSON.stringify(newUser));
    }
  };

  const register = async (userData: User) => {
     const cloudService = new CloudService(settings.cloudConfig);
     await cloudService.registerUser(userData);
  };

  const logout = () => {
    setUser(null);
    setFiles([]); // Clear files from view on logout
    localStorage.removeItem('nebula_user');
  };

  const updateSettings = async (newSettings: Partial<AppSettings>) => {
    const updated = { ...settings, ...newSettings };
    setSettings(updated);
    
    // 1. Save Local
    localStorage.setItem('nebula_settings', JSON.stringify(updated));
    if (dbReady) await db.saveSettings(updated);

    // 2. Sync to User Profile (if logged in via Cloud)
    if (user && user.provider === 'cloud' && user.rowId) {
        const cloudService = new CloudService(updated.cloudConfig); 
        cloudService.updateUserProfile(user, updated).catch(e => console.error("Profile sync failed", e));
    }
  };

  // --- FILE ACTIONS ---

  const addFile = async (file: FileItem) => {
    // Add owner information
    let finalFile = { ...file, ownerId: user?.email };
    
    setFiles(prev => [finalFile, ...prev]);

    if (settings.cloudConfig.minioEndpoint) {
        const cloudService = new CloudService(settings.cloudConfig);
        if (cloudService.isConfigValid()) {
            const publicUrl = await cloudService.uploadToMinio(finalFile);
            if (publicUrl) {
                finalFile.url = publicUrl; 
                // Create Baserow Record with Ownership
                const baserowId = await cloudService.createBaserowRecord(finalFile, publicUrl);
                if (baserowId) {
                    finalFile.metadata = { ...finalFile.metadata, baserowRowId: baserowId };
                }
            }
        }
    }
    if (dbReady) await db.addFile(finalFile);
    // Update state if URL or Metadata changed during upload
    if (finalFile.url !== file.url || finalFile.metadata !== file.metadata) {
        setFiles(prev => prev.map(f => f.id === file.id ? finalFile : f));
    }
  };

  const deleteFiles = async (ids: string[]) => {
    const filesToDelete = files.filter(f => ids.includes(f.id));
    setFiles(prev => prev.filter(f => !ids.includes(f.id)));
    if (dbReady) await db.deleteFiles(ids);

    if (settings.cloudConfig.minioEndpoint) {
        const cloudService = new CloudService(settings.cloudConfig);
        if (cloudService.isConfigValid()) {
             for (const file of filesToDelete) {
                 if (file.metadata?.baserowRowId) {
                     await cloudService.deleteBaserowRecord(file.metadata.baserowRowId);
                 }
                 if (file.url.startsWith('http')) {
                     await cloudService.deleteFromMinio(file.url);
                 }
             }
        }
    }
  };

  const addFolder = async (name: string, parentId: string | null) => {
    const newFolder: Folder = { id: crypto.randomUUID(), name, parentId };
    setFolders(prev => [...prev, newFolder]);
    if (dbReady) await db.addFolder(newFolder);
  };

  const addLog = async (log: LogEntry) => {
    setLogs(prev => [log, ...prev]);
    if (dbReady) await db.addLog(log);
  };

  const moveFiles = async (fileIds: string[], targetFolderId: string | null) => {
    setFiles(prev => {
        const next = prev.map(f => {
            if (fileIds.includes(f.id)) {
                const updatedFile = { ...f, folderId: targetFolderId };
                if(dbReady) db.updateFile(updatedFile);
                return updatedFile;
            }
            return f;
        });
        return next;
    });
  };

  const t = (key: string) => {
    const lang = settings.language as 'en' | 'tr';
    const dict = dictionary as any; // Quick cast
    return dict[lang]?.[key] || key;
  };

  return (
    <AppContext.Provider value={{
      user, login, register, logout,
      files, folders, addFile, deleteFiles,
      addFolder, currentFolderId, setCurrentFolderId, moveFiles,
      logs, addLog,
      settings, updateSettings, t,
      communityFiles, publishFile, syncCommunity
    }}>
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) throw new Error("useApp must be used within AppProvider");
  return context;
};
