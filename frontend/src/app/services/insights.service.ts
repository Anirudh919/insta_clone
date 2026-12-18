import { Injectable, signal, inject, computed } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, tap } from 'rxjs';
import {
  ReelStats,
  OverviewMetrics,
  AudienceViewers,
  AudienceDetails,
  ActionSheetItem,
  ReelComment,
  LocalImageItem,
  UploadedMediaItem,
  NewPostDraft,
  ProfileInfo
} from '../models/insights.model';

const STORAGE_KEYS = {
  API_URL: 'API_URL',
  LOCAL_IMAGES: 'INSTA_CLONE_LOCAL_IMAGES',
  POST_DRAFT: 'INSTA_CLONE_POST_DRAFT',
  LOCAL_POSTS: 'INSTA_CLONE_LOCAL_POSTS',
  PROFILE: 'INSTA_CLONE_PROFILE'
} as const;

const DEFAULT_PROFILE: ProfileInfo = {
  username: 'duo_brothers_65',
  displayName: 'Duo Brothers',
  avatar: '/assets/avatar.jpg',
  bio: ''
};

const DEFAULT_POST_DRAFT: NewPostDraft = {
  username: 'duo_brothers_65',
  userAvatar: '/assets/avatar.jpg',
  audioTitle: 'Original Audio',
  caption: '',
  thumbnailUrl: '',
  videoUrl: '',
  imageString: '',
  imageName: '',
  mediaId: '',
  views: 0,
  likes: 0,
  comments: 0,
  reposts: 0,
  shares: 0,
  bookmarks: 0
};

@Injectable({
  providedIn: 'root'
})
export class InsightsService {
  private readonly http = inject(HttpClient);

  // Dynamic Base API URL: persisted in localStorage ('API_URL'), or environment default
  readonly baseApiUrl = signal<string>(this.readStoredBaseUrl());
  readonly apiUrl = computed(() => `${this.baseApiUrl()}/api`);
  readonly apiHealthMessage = signal<string>('Checking API...');

  // Feed of multiple reels for continuous scrolling
  readonly feedReels = signal<ReelStats[]>([
    {
      id: 'reel_001',
      username: 'duo_brothers_65',
      userAvatar: '/assets/avatar.jpg',
      audioTitle: 'Vikram Sarkar · Naam Chale',
      thumbnailUrl: '/assets/gym_reel_video.jpg',
      videoUrl: '/assets/gym_reel_video.jpg',
      caption: 'Late night workout session 💪🔥 Vikram Sarkar · Naam Chale',
      views: 170,
      likes: 2,
      comments: 0,
      reposts: 0,
      shares: 0,
      bookmarks: 0,
      isLiked: false,
      isBookmarked: false
    },
    {
      id: 'reel_002',
      username: 'duo_brothers_65',
      userAvatar: '/assets/avatar.jpg',
      audioTitle: 'duo_brothers_65 · Original audio (may include au...',
      thumbnailUrl: '/assets/reel_thumb.jpg',
      videoUrl: '/assets/reel_video.jpg',
      caption: 'Flying the winter drone in sub-zero snow ❄️ Follow @duo_brothers_65 for more!',
      views: 265,
      likes: 2,
      comments: 0,
      reposts: 0,
      shares: 0,
      bookmarks: 0,
      isLiked: false,
      isBookmarked: false
    },
    {
      id: 'reel_003',
      username: 'tech_gadget_zone',
      userAvatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop',
      audioTitle: 'tech_gadget_zone · Trending Cyber Beat',
      thumbnailUrl: 'https://images.unsplash.com/photo-1527977966376-1c8408f9f108?w=400&auto=format&fit=crop',
      videoUrl: 'https://images.unsplash.com/photo-1527977966376-1c8408f9f108?w=800&auto=format&fit=crop',
      caption: 'This pocket spinner is surprisingly fast! ⚡ Review coming tomorrow.',
      views: 1420,
      likes: 89,
      comments: 14,
      reposts: 4,
      shares: 18,
      bookmarks: 31,
      isLiked: false,
      isBookmarked: false
    },
    {
      id: 'reel_004',
      username: 'wanderlust_nomad',
      userAvatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150&auto=format&fit=crop',
      audioTitle: 'Arctic Vibes · Original Chill Sound',
      thumbnailUrl: 'https://images.unsplash.com/photo-1483921020237-2ff51e8e4b22?w=400&auto=format&fit=crop',
      videoUrl: 'https://images.unsplash.com/photo-1483921020237-2ff51e8e4b22?w=800&auto=format&fit=crop',
      caption: 'Lost in the winter wonderland. The silence here is unmatched ✨',
      views: 3840,
      likes: 342,
      comments: 28,
      reposts: 15,
      shares: 64,
      bookmarks: 95,
      isLiked: false,
      isBookmarked: false
    },
    {
      id: 'reel_005',
      username: 'urban_lens_captures',
      userAvatar: 'https://images.unsplash.com/photo-1570295999919-56ceb5ecca61?w=150&auto=format&fit=crop',
      audioTitle: 'Midnight Tokyo · Lo-Fi Beats',
      thumbnailUrl: 'https://images.unsplash.com/photo-1509198397868-475647b2a1e5?w=400&auto=format&fit=crop',
      videoUrl: 'https://images.unsplash.com/photo-1509198397868-475647b2a1e5?w=800&auto=format&fit=crop',
      caption: 'Neon nights & city reflections. Shot on 35mm f/1.4 🔥',
      views: 5920,
      likes: 614,
      comments: 45,
      reposts: 33,
      shares: 112,
      bookmarks: 180,
      isLiked: false,
      isBookmarked: false
    }
  ]);

  readonly selectedReelId = signal<string>('reel_001');

  // LocalStorage & DB uploaded media states
  readonly userProfile = signal<ProfileInfo>(this.readStoredProfile());
  readonly localImages = signal<LocalImageItem[]>(this.readLocalImages());
  readonly uploadedMedia = signal<UploadedMediaItem[]>([]);
  readonly postDraft = signal<NewPostDraft>(this.readPostDraft());
  readonly isProfileEditorOpen = signal<boolean>(false);

  // Currently focused reel stats for backward compatibility
  readonly reelStats = computed(() => {
    return this.feedReels().find(r => r.id === this.selectedReelId()) || this.feedReels()[0];
  });

  // Overview metrics (Image 3)
  readonly overviewMetrics = signal<OverviewMetrics>({
    views: 265,
    accountsReached: 223,
    averageWatchTime: '5s',
    follows: 0,
    skipRate: 55.9
  });

  // Audience viewers (Images 1 & 2)
  readonly audienceViewers = signal<AudienceViewers>({
    followers: 50.8,
    nonFollowers: 49.2
  });

  // Audience details breakdown
  readonly audienceDetails = signal<AudienceDetails>({
    countries: [
      { label: 'India', percentage: 100, color: 'magenta' }
    ],
    ageRanges: [
      { label: '13-17', percentage: 0, color: 'gray' },
      { label: '18-24', percentage: 100, color: 'magenta' },
      { label: '25-34', percentage: 0, color: 'gray' },
      { label: '35-44', percentage: 0, color: 'gray' },
      { label: '45-54', percentage: 0, color: 'gray' },
      { label: '55-64', percentage: 0, color: 'gray' },
      { label: '65+', percentage: 0, color: 'gray' }
    ],
    genders: [
      { label: 'Men', percentage: 84.5, color: 'magenta' },
      { label: 'Women', percentage: 15.5, color: 'purple' }
    ]
  });

  // Action sheet menu items (20 items matching Instagram specs)
  readonly actionMenuItems = signal<ActionSheetItem[]>([
    { id: 'save', label: 'Save', icon: 'bookmark' },
    { id: 'remix', label: 'Remix', icon: 'camera-remix' },
    { id: 'boost', label: 'Boost reel', icon: 'trending-up', isPrimary: true },
    { id: 'qr', label: 'QR code', icon: 'qr-code' },
    { id: 'archive', label: 'Archive', icon: 'archive' },
    { id: 'hide-likes', label: 'Hide like count to others', icon: 'heart-slash' },
    { id: 'hide-shares', label: 'Hide share count', icon: 'share-slash' },
    { id: 'turn-off-commenting', label: 'Turn off commenting', icon: 'comment-slash' },
    { id: 'suggested-products', label: 'Suggested products', icon: 'shopping-bag' },
    { id: 'turn-off-downloading', label: 'Turn off downloading', icon: 'download-slash' },
    { id: 'edit', label: 'Edit', icon: 'edit' },
    { id: 'adjust-preview', label: 'Adjust preview', icon: 'crop' },
    { id: 'view-insights', label: 'View insights', icon: 'chart-bar' },
    { id: 'content-ad-labels', label: 'Content & ad labels', icon: 'content-ad-labels' },
    { id: 'turn-off-reuse', label: 'Turn off reuse', icon: 'ban' },
    { id: 'remove-main-grid', label: 'Remove from main grid', icon: 'minus-circle' },
    { id: 'pin-main-grid', label: 'Pin to your main grid', icon: 'pin' },
    { id: 'translations', label: 'Translations', icon: 'translations' },
    { id: 'closed-captions', label: 'Closed Captions', icon: 'closed-captions' },
    { id: 'delete', label: 'Delete', icon: 'trash', isDestructive: true }
  ]);

  // UI state
  readonly activeTab = signal<'Overview' | 'Engagement' | 'Audience'>('Audience');
  readonly activeAudienceFilter = signal<'Age' | 'Country' | 'Gender'>('Country');
  readonly isActionSheetOpen = signal<boolean>(false);
  readonly isQrModalOpen = signal<boolean>(false);
  readonly isMetricsEditorOpen = signal<boolean>(false);
  readonly isCommentsSheetOpen = signal<boolean>(false);
  readonly isCreatePostOpen = signal<boolean>(false);
  readonly comments = signal<ReelComment[]>([]);
  readonly isMuted = signal<boolean>(true);
  readonly isPlaying = signal<boolean>(true);
  readonly isBackendConnected = signal<boolean>(false);

  constructor() {
    this.applyStoredProfileToFeed();
    this.mergeOfflineLocalPosts();
    this.loadProfileFromBackend();
    this.loadFeedFromBackend();
    this.checkApiHealth().subscribe({ error: () => {} });
    this.loadUploadedMedia();
  }

  // --- Profile Management (Avatar, Username, Bio) ---

  private readStoredProfile(): ProfileInfo {
    if (typeof window === 'undefined') return { ...DEFAULT_PROFILE };
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.PROFILE);
      if (!raw) return { ...DEFAULT_PROFILE };
      return { ...DEFAULT_PROFILE, ...JSON.parse(raw) };
    } catch {
      return { ...DEFAULT_PROFILE };
    }
  }

  private persistProfileLocal(profile: ProfileInfo) {
    if (typeof window === 'undefined') return;
    try {
      localStorage.setItem(STORAGE_KEYS.PROFILE, JSON.stringify(profile));
    } catch {}
  }

  private applyStoredProfileToFeed(prevUsername?: string) {
    const profile = this.userProfile();
    const matchName = prevUsername || DEFAULT_PROFILE.username;
    this.feedReels.update(list =>
      list.map(r =>
        r.id === 'reel_001' || r.username === matchName || r.username === profile.username
          ? { ...r, userAvatar: profile.avatar, username: profile.username }
          : r
      )
    );
  }

  openProfileEditor() {
    this.isProfileEditorOpen.set(true);
  }

  closeProfileEditor() {
    this.isProfileEditorOpen.set(false);
  }

  loadProfileFromBackend() {
    this.http.get<any>(`${this.apiUrl()}/profile`).subscribe({
      next: (res) => {
        if (res?.success && res.data) {
          const p: ProfileInfo = {
            username: res.data.username || DEFAULT_PROFILE.username,
            displayName: res.data.displayName || DEFAULT_PROFILE.displayName,
            avatar: res.data.avatar || DEFAULT_PROFILE.avatar,
            bio: res.data.bio || ''
          };
          this.userProfile.set(p);
          this.persistProfileLocal(p);
        }
      },
      error: () => {}
    });
  }

  updateProfile(payload: Partial<ProfileInfo> & { syncPosts?: boolean }): Observable<any> {
    const prev = this.userProfile();
    const nextProfile: ProfileInfo = {
      username: (payload.username ?? prev.username).trim() || prev.username,
      displayName: (payload.displayName ?? prev.displayName).trim(),
      avatar: (payload.avatar ?? prev.avatar).trim() || prev.avatar,
      bio: payload.bio ?? prev.bio
    };

    // Update immediately in localStorage & signals
    this.userProfile.set(nextProfile);
    this.persistProfileLocal(nextProfile);

    if (payload.syncPosts !== false) {
      this.applyStoredProfileToFeed(prev.username);
    }

    return this.http.put<any>(`${this.apiUrl()}/profile`, {
      ...nextProfile,
      syncPosts: payload.syncPosts !== false
    }).pipe(
      tap({
        next: (res) => {
          if (res?.success && res.data) {
            const synced: ProfileInfo = {
              username: res.data.username || nextProfile.username,
              displayName: res.data.displayName ?? nextProfile.displayName,
              avatar: res.data.avatar || nextProfile.avatar,
              bio: res.data.bio ?? nextProfile.bio
            };
            this.userProfile.set(synced);
            this.persistProfileLocal(synced);
          }
        },
        error: () => {}
      })
    );
  }

  // --- Base API URL Management ---

  resolveDefaultBaseUrl(): string {
    if (
      typeof window !== 'undefined' &&
      window.location.hostname !== 'localhost' &&
      window.location.hostname !== '127.0.0.1'
    ) {
      return 'https://insta-clone-api-render.onrender.com';
    }
    return 'http://localhost:5000';
  }

  private normalizeBaseUrl(rawUrl: string): string {
    let clean = rawUrl.trim().replace(/\/+$/, '');
    if (clean.endsWith('/api')) {
      clean = clean.slice(0, -4).replace(/\/+$/, '');
    }
    return clean;
  }

  private readStoredBaseUrl(): string {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem(STORAGE_KEYS.API_URL);
      if (saved && saved.trim()) {
        return this.normalizeBaseUrl(saved);
      }
    }
    return this.resolveDefaultBaseUrl();
  }

  setBaseApiUrl(rawUrl: string): Observable<any> {
    const normalized = this.normalizeBaseUrl(rawUrl);
    if (!normalized) {
      return this.checkApiHealth();
    }
    if (typeof window !== 'undefined') {
      localStorage.setItem(STORAGE_KEYS.API_URL, normalized);
    }
    this.baseApiUrl.set(normalized);
    this.loadProfileFromBackend();
    this.loadFeedFromBackend();
    this.loadUploadedMedia();
    return this.checkApiHealth();
  }

  resetBaseApiUrl(): Observable<any> {
    if (typeof window !== 'undefined') {
      localStorage.removeItem(STORAGE_KEYS.API_URL);
    }
    this.baseApiUrl.set(this.resolveDefaultBaseUrl());
    this.loadProfileFromBackend();
    this.loadFeedFromBackend();
    this.loadUploadedMedia();
    return this.checkApiHealth();
  }

  checkApiHealth(): Observable<any> {
    this.apiHealthMessage.set('Checking connection...');
    return this.http.get<any>(`${this.apiUrl()}/health`).pipe(
      tap({
        next: (res) => {
          const connected = Boolean(res?.status === 'online');
          this.isBackendConnected.set(connected);
          this.apiHealthMessage.set(
            res?.mongoConnected ? 'Online · MongoDB Connected' : 'Online · DB Disconnected'
          );
        },
        error: () => {
          this.isBackendConnected.set(false);
          this.apiHealthMessage.set('Offline · Using localStorage fallback');
        }
      })
    );
  }

  // --- LocalStorage Image Gallery & Post Drafts ---

  private readLocalImages(): LocalImageItem[] {
    if (typeof window === 'undefined') return [];
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.LOCAL_IMAGES);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  private persistLocalImages(items: LocalImageItem[]) {
    if (typeof window === 'undefined') return;
    let list = [...items];
    while (list.length > 0) {
      try {
        localStorage.setItem(STORAGE_KEYS.LOCAL_IMAGES, JSON.stringify(list));
        return;
      } catch {
        // Evict oldest image if localStorage quota is exceeded
        list = list.slice(0, -1);
      }
    }
    try {
      localStorage.removeItem(STORAGE_KEYS.LOCAL_IMAGES);
    } catch {}
  }

  saveImageToLocalStorage(name: string, dataUrl: string): LocalImageItem {
    const newItem: LocalImageItem = {
      id: `local_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      name: name || 'selected_image.jpg',
      dataUrl,
      sizeBytes: dataUrl.length,
      createdAt: new Date().toISOString()
    };

    const existing = this.localImages().filter(i => i.dataUrl !== dataUrl);
    const updated = [newItem, ...existing].slice(0, 12);
    this.localImages.set(updated);
    this.persistLocalImages(updated);
    return newItem;
  }

  markLocalImageUploaded(localId: string, mediaId: string) {
    const updated = this.localImages().map(item =>
      item.id === localId ? { ...item, uploadedMediaId: mediaId } : item
    );
    this.localImages.set(updated);
    this.persistLocalImages(updated);
  }

  renameLocalImage(id: string, newName: string) {
    const trimmed = newName.trim();
    if (!trimmed) return;
    const updated = this.localImages().map(item =>
      item.id === id ? { ...item, name: trimmed } : item
    );
    this.localImages.set(updated);
    this.persistLocalImages(updated);
  }

  removeLocalImage(id: string) {
    const updated = this.localImages().filter(item => item.id !== id);
    this.localImages.set(updated);
    this.persistLocalImages(updated);
  }

  clearLocalImages() {
    this.localImages.set([]);
    if (typeof window !== 'undefined') {
      localStorage.removeItem(STORAGE_KEYS.LOCAL_IMAGES);
    }
  }

  private readPostDraft(): NewPostDraft {
    if (typeof window === 'undefined') return { ...DEFAULT_POST_DRAFT };
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.POST_DRAFT);
      if (!raw) return { ...DEFAULT_POST_DRAFT };
      return { ...DEFAULT_POST_DRAFT, ...JSON.parse(raw) };
    } catch {
      return { ...DEFAULT_POST_DRAFT };
    }
  }

  savePostDraft(draft: NewPostDraft) {
    this.postDraft.set(draft);
    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem(STORAGE_KEYS.POST_DRAFT, JSON.stringify(draft));
      } catch {}
    }
  }

  clearPostDraft() {
    const reset = { ...DEFAULT_POST_DRAFT };
    this.postDraft.set(reset);
    if (typeof window !== 'undefined') {
      localStorage.removeItem(STORAGE_KEYS.POST_DRAFT);
    }
  }

  private readOfflineLocalPosts(): ReelStats[] {
    if (typeof window === 'undefined') return [];
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.LOCAL_POSTS);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  private saveOfflineLocalPost(reel: ReelStats) {
    if (typeof window === 'undefined') return;
    try {
      const existing = this.readOfflineLocalPosts().filter(r => r.id !== reel.id);
      localStorage.setItem(STORAGE_KEYS.LOCAL_POSTS, JSON.stringify([reel, ...existing].slice(0, 20)));
    } catch {}
  }

  private removeOfflineLocalPost(reelId: string) {
    if (typeof window === 'undefined') return;
    try {
      const remaining = this.readOfflineLocalPosts().filter(r => r.id !== reelId);
      localStorage.setItem(STORAGE_KEYS.LOCAL_POSTS, JSON.stringify(remaining));
    } catch {}
  }

  private mergeOfflineLocalPosts() {
    const localPosts = this.readOfflineLocalPosts();
    if (localPosts.length > 0) {
      this.feedReels.update(current => {
        const localById = new Map(localPosts.map(p => [p.id, p]));
        const updatedCurrent = current.map(r => localById.get(r.id) ?? r);
        const currentIds = new Set(current.map(r => r.id));
        const uniqueLocal = localPosts.filter(p => !currentIds.has(p.id));
        return [...uniqueLocal, ...updatedCurrent];
      });
    }
  }

  // --- Media Upload API (/api/media) ---

  loadUploadedMedia() {
    this.http.get<any>(`${this.apiUrl()}/media`).subscribe({
      next: (res) => {
        if (res?.success && Array.isArray(res.data)) {
          this.uploadedMedia.set(res.data);
        }
      },
      error: () => {}
    });
  }

  uploadImageStringToDb(payload: {
    imageData: string;
    filename: string;
    mimeType?: string;
    localId?: string;
  }): Observable<any> {
    return this.http.post<any>(`${this.apiUrl()}/media/upload`, {
      imageData: payload.imageData,
      filename: payload.filename,
      mimeType: payload.mimeType,
      source: 'local-storage-upload'
    }).pipe(
      tap((res) => {
        if (res?.success && res.data) {
          const media: UploadedMediaItem = res.data;
          this.uploadedMedia.update(list => [media, ...list]);
          if (payload.localId) {
            this.markLocalImageUploaded(payload.localId, media.mediaId);
          }
        }
      })
    );
  }

  updateDbMedia(mediaId: string, payload: { filename?: string; imageData?: string }): Observable<any> {
    return this.http.put<any>(`${this.apiUrl()}/media/${mediaId}`, payload).pipe(
      tap((res) => {
        if (res?.success && res.data) {
          const updated: UploadedMediaItem = res.data;
          this.uploadedMedia.update(list =>
            list.map(m => (m.mediaId === mediaId ? updated : m))
          );
          this.feedReels.update(list =>
            list.map(r =>
              r.mediaId === mediaId
                ? {
                    ...r,
                    imageName: updated.filename ?? r.imageName,
                    thumbnailUrl: updated.imageData ?? r.thumbnailUrl,
                    videoUrl: updated.imageData ?? r.videoUrl,
                    imageString: updated.imageData ?? r.imageString
                  }
                : r
            )
          );
        }
      })
    );
  }

  deleteUploadedMedia(mediaId: string): Observable<any> {
    return this.http.delete<any>(`${this.apiUrl()}/media/${mediaId}`).pipe(
      tap(() => {
        this.uploadedMedia.update(list => list.filter(m => m.mediaId !== mediaId));
      })
    );
  }

  // --- Reels & Feed API ---

  // Fetch all reels from Node.js backend
  loadFeedFromBackend() {
    this.http.get<any>(`${this.apiUrl()}/reels`).subscribe({
      next: (res) => {
        if (res?.success && Array.isArray(res.data) && res.data.length > 0) {
          const mapped: ReelStats[] = res.data.map((d: any) => ({
            id: d.reelId || d._id,
            username: d.username,
            userAvatar: d.userAvatar,
            audioTitle: d.audioTitle,
            thumbnailUrl: d.imageString || d.thumbnailUrl,
            videoUrl: d.videoUrl || d.imageString || d.thumbnailUrl,
            imageString: d.imageString || '',
            imageName: d.imageName || '',
            mediaId: d.mediaId || '',
            caption: d.caption,
            views: d.views ?? 0,
            likes: d.likes ?? 0,
            comments: d.comments ?? 0,
            reposts: d.reposts ?? 0,
            shares: d.shares ?? 0,
            bookmarks: d.bookmarks ?? 0,
            isLiked: d.isLiked ?? false,
            isBookmarked: d.isBookmarked ?? false,
            isBoosted: d.isBoosted ?? false
          }));

          // Keep any local-only offline posts merged at top
          const localOnly = this.readOfflineLocalPosts().filter(
            lp => !mapped.some(m => m.id === lp.id)
          );
          this.feedReels.set([...localOnly, ...mapped]);
          this.isBackendConnected.set(true);
        }
      },
      error: () => {
        this.isBackendConnected.set(false);
      }
    });

    this.loadReelInsights(this.selectedReelId());
  }

  loadReelInsights(reelId: string) {
    this.selectedReelId.set(reelId);

    this.http.get<any>(`${this.apiUrl()}/insights/${reelId}`).subscribe({
      next: (res) => {
        if (res?.success && res.data) {
          const ins = res.data;
          if (ins.overview) {
            this.overviewMetrics.set(ins.overview);
          }
          if (ins.audience) {
            if (ins.audience.viewers) {
              this.audienceViewers.set(ins.audience.viewers);
            }
            this.audienceDetails.set({
              countries: ins.audience.countries || this.audienceDetails().countries,
              ageRanges: ins.audience.ageRanges || this.audienceDetails().ageRanges,
              genders: ins.audience.genders || this.audienceDetails().genders
            });
          }
          if (ins.reelStats) {
            this.feedReels.update(list =>
              list.map(r => r.id === reelId ? {
                ...r,
                likes: ins.reelStats.likes ?? r.likes,
                comments: ins.reelStats.comments ?? r.comments,
                reposts: ins.reelStats.reposts ?? r.reposts,
                shares: ins.reelStats.shares ?? r.shares,
                bookmarks: ins.reelStats.bookmarks ?? r.bookmarks,
                views: ins.reelStats.views ?? r.views
              } : r)
            );
          }
        }
      },
      error: () => {}
    });

    this.loadComments(reelId);
  }

  loadComments(reelId?: string) {
    const id = reelId || this.selectedReelId();
    this.http.get<any>(`${this.apiUrl()}/reels/${id}/comments`).subscribe({
      next: (res) => {
        if (res?.success && Array.isArray(res.data)) {
          this.comments.set(res.data);
        }
      },
      error: () => {
        this.comments.set([]);
      }
    });
  }

  postComment(text: string, reelId?: string) {
    const id = reelId || this.selectedReelId();
    const profile = this.userProfile();
    return this.http.post<any>(`${this.apiUrl()}/reels/${id}/comment`, {
      text,
      username: profile.username,
      avatar: profile.avatar
    }).pipe(
      tap((res) => {
        if (res?.success && res.data) {
          this.comments.update(c => [res.data.comment, ...c]);
          const newCount = res.data.commentsCount;
          this.feedReels.update(list =>
            list.map(r => r.id === id ? { ...r, comments: newCount } : r)
          );
        }
      })
    );
  }

  repostReel(reelId?: string) {
    const id = reelId || this.selectedReelId();
    return this.http.post<any>(`${this.apiUrl()}/reels/${id}/repost`, {}).pipe(
      tap((res) => {
        if (res?.success && res.data) {
          const count = res.data.reposts;
          this.feedReels.update(list =>
            list.map(r => r.id === id ? { ...r, reposts: count } : r)
          );
        }
      })
    );
  }

  shareReel(reelId?: string) {
    const id = reelId || this.selectedReelId();
    return this.http.post<any>(`${this.apiUrl()}/reels/${id}/share`, {}).pipe(
      tap((res) => {
        if (res?.success && res.data) {
          const count = res.data.shares;
          this.feedReels.update(list =>
            list.map(r => r.id === id ? { ...r, shares: count } : r)
          );
        }
      })
    );
  }

  updateLiveMetrics(reelId: string, payload: any): Observable<any> {
    return this.http.put<any>(`${this.apiUrl()}/insights/${reelId}`, payload).pipe(
      tap((res) => {
        if (res?.success && res.data) {
          const ins = res.data;
          if (ins.overview) this.overviewMetrics.set(ins.overview);
          if (ins.audience) {
            if (ins.audience.viewers) this.audienceViewers.set(ins.audience.viewers);
            this.audienceDetails.set({
              countries: ins.audience.countries || this.audienceDetails().countries,
              ageRanges: ins.audience.ageRanges || this.audienceDetails().ageRanges,
              genders: ins.audience.genders || this.audienceDetails().genders
            });
          }
          if (ins.reelStats) {
            this.feedReels.update(list =>
              list.map(r => r.id === reelId ? {
                ...r,
                likes: ins.reelStats.likes ?? r.likes,
                comments: ins.reelStats.comments ?? r.comments,
                reposts: ins.reelStats.reposts ?? r.reposts,
                shares: ins.reelStats.shares ?? r.shares,
                bookmarks: ins.reelStats.bookmarks ?? r.bookmarks,
                views: ins.reelStats.views ?? r.views
              } : r)
            );
          }
        }
      })
    );
  }

  getReelById(reelId: string): ReelStats | undefined {
    return this.feedReels().find(r => r.id === reelId);
  }

  fetchReelById(reelId: string): Observable<any> {
    return this.http.get<any>(`${this.apiUrl()}/reels/${reelId}`);
  }

  updateReelDetails(reelId: string, payload: any): Observable<any> {
    return this.http.put<any>(`${this.apiUrl()}/reels/${reelId}`, payload).pipe(
      tap((res) => {
        if (res?.success && res.data) {
          this.removeOfflineLocalPost(reelId);
          const updated = res.data;
          const resolvedThumb = updated.imageString || updated.thumbnailUrl;
          this.feedReels.update(list =>
            list.map(r => r.id === reelId ? {
              ...r,
              username: updated.username ?? r.username,
              userAvatar: updated.userAvatar ?? r.userAvatar,
              audioTitle: updated.audioTitle ?? r.audioTitle,
              thumbnailUrl: resolvedThumb ?? r.thumbnailUrl,
              videoUrl: updated.videoUrl ?? resolvedThumb ?? r.videoUrl,
              imageString: updated.imageString ?? r.imageString,
              imageName: updated.imageName ?? r.imageName,
              mediaId: updated.mediaId ?? r.mediaId,
              caption: updated.caption ?? r.caption,
              likes: updated.likes ?? r.likes,
              comments: updated.comments ?? r.comments,
              reposts: updated.reposts ?? r.reposts,
              shares: updated.shares ?? r.shares,
              bookmarks: updated.bookmarks ?? r.bookmarks,
              views: updated.views ?? r.views
            } : r)
          );
        }
      })
    );
  }

  updateLocalFallbackReel(reelId: string, payload: Partial<ReelStats>): ReelStats | undefined {
    let updatedReel: ReelStats | undefined;
    this.feedReels.update(list =>
      list.map(r => {
        if (r.id === reelId) {
          updatedReel = { ...r, ...payload };
          return updatedReel;
        }
        return r;
      })
    );
    if (updatedReel) {
      this.saveOfflineLocalPost(updatedReel);
    }
    return updatedReel;
  }

  resetLiveMetrics(reelId: string): Observable<any> {
    return this.http.post<any>(`${this.apiUrl()}/insights/${reelId}/reset`, {}).pipe(
      tap(() => {
        this.loadReelInsights(reelId);
      })
    );
  }

  openMetricsEditor() {
    this.isMetricsEditorOpen.set(true);
  }

  closeMetricsEditor() {
    this.isMetricsEditorOpen.set(false);
  }

  openCommentsSheet(reelId?: string) {
    if (reelId) {
      this.selectedReelId.set(reelId);
      this.loadComments(reelId);
    }
    this.isCommentsSheetOpen.set(true);
  }

  closeCommentsSheet() {
    this.isCommentsSheetOpen.set(false);
  }

  openCreatePostModal() {
    this.isCreatePostOpen.set(true);
  }

  closeCreatePostModal() {
    this.isCreatePostOpen.set(false);
  }

  createReel(payload: any): Observable<any> {
    return this.http.post<any>(`${this.apiUrl()}/reels`, payload).pipe(
      tap((res) => {
        if (res?.success && res.data) {
          const d = res.data;
          const newReel: ReelStats = {
            id: d.reelId || d._id,
            username: d.username,
            userAvatar: d.userAvatar,
            audioTitle: d.audioTitle,
            thumbnailUrl: d.imageString || d.thumbnailUrl,
            videoUrl: d.videoUrl || d.imageString || d.thumbnailUrl,
            imageString: d.imageString || '',
            imageName: d.imageName || '',
            mediaId: d.mediaId || '',
            caption: d.caption,
            views: d.views ?? 0,
            likes: d.likes ?? 0,
            comments: 0,
            reposts: 0,
            shares: 0,
            bookmarks: 0,
            isLiked: false,
            isBookmarked: false,
            isBoosted: false
          };
          this.feedReels.update(list => [newReel, ...list]);
          this.selectedReelId.set(newReel.id);
        }
      })
    );
  }

  createLocalFallbackReel(payload: NewPostDraft): ReelStats {
    const profile = this.userProfile();
    const newReel: ReelStats = {
      id: `local_reel_${Date.now()}`,
      username: payload.username || profile.username || 'duo_brothers_65',
      userAvatar: payload.userAvatar || profile.avatar || '/assets/avatar.jpg',
      audioTitle: payload.audioTitle || 'Original Audio',
      thumbnailUrl: payload.imageString || payload.thumbnailUrl,
      videoUrl: payload.imageString || payload.videoUrl || payload.thumbnailUrl,
      imageString: payload.imageString || '',
      imageName: payload.imageName || '',
      mediaId: payload.mediaId || '',
      caption: payload.caption,
      views: Number(payload.views) || 0,
      likes: Number(payload.likes) || 0,
      comments: 0,
      reposts: 0,
      shares: 0,
      bookmarks: 0,
      isLiked: false,
      isBookmarked: false,
      isBoosted: false
    };
    this.saveOfflineLocalPost(newReel);
    this.feedReels.update(list => [newReel, ...list]);
    this.selectedReelId.set(newReel.id);
    return newReel;
  }

  addCountry(reelId: string, country: { label: string; percentage: number; color?: string }): Observable<any> {
    const id = reelId || this.selectedReelId();
    return this.http.post<any>(`${this.apiUrl()}/insights/${id}/countries`, country).pipe(
      tap((res) => {
        if (res?.success && Array.isArray(res.data)) {
          this.audienceDetails.update(d => ({
            ...d,
            countries: res.data
          }));
        }
      })
    );
  }

  deleteCountry(reelId: string, countryLabel: string): Observable<any> {
    const id = reelId || this.selectedReelId();
    return this.http.delete<any>(`${this.apiUrl()}/insights/${id}/countries/${encodeURIComponent(countryLabel)}`).pipe(
      tap((res) => {
        if (res?.success && Array.isArray(res.data)) {
          this.audienceDetails.update(d => ({
            ...d,
            countries: res.data
          }));
        }
      })
    );
  }

  setTab(tab: 'Overview' | 'Engagement' | 'Audience') {
    this.activeTab.set(tab);
  }

  setAudienceFilter(filter: 'Age' | 'Country' | 'Gender') {
    this.activeAudienceFilter.set(filter);
  }

  openActionSheet(reelId?: string) {
    if (reelId) {
      this.selectedReelId.set(reelId);
    }
    this.isActionSheetOpen.set(true);
  }

  closeActionSheet() {
    this.isActionSheetOpen.set(false);
  }

  openQrModal(reelId?: string) {
    if (reelId) {
      this.selectedReelId.set(reelId);
    }
    this.isQrModalOpen.set(true);
  }

  closeQrModal() {
    this.isQrModalOpen.set(false);
  }

  toggleLike(reelId?: string) {
    const id = reelId || this.selectedReelId();

    this.feedReels.update(list =>
      list.map(r => {
        if (r.id === id) {
          const isLiked = !r.isLiked;
          const likes = isLiked ? r.likes + 1 : Math.max(0, r.likes - 1);
          return { ...r, isLiked, likes };
        }
        return r;
      })
    );

    this.http.post<any>(`${this.apiUrl()}/reels/${id}/like`, {}).subscribe({
      next: (res) => {
        if (res?.data) {
          this.feedReels.update(list =>
            list.map(r => (r.id === id ? { ...r, likes: res.data.likes, isLiked: res.data.isLiked } : r))
          );
        }
      },
      error: () => {}
    });
  }

  toggleBookmark(reelId?: string) {
    const id = reelId || this.selectedReelId();

    this.feedReels.update(list =>
      list.map(r => {
        if (r.id === id) {
          const isBookmarked = !r.isBookmarked;
          const bookmarks = isBookmarked ? r.bookmarks + 1 : Math.max(0, r.bookmarks - 1);
          return { ...r, isBookmarked, bookmarks };
        }
        return r;
      })
    );

    this.http.post<any>(`${this.apiUrl()}/reels/${id}/bookmark`, {}).subscribe({
      next: (res) => {
        if (res?.data) {
          this.feedReels.update(list =>
            list.map(r => (r.id === id ? { ...r, bookmarks: res.data.bookmarks, isBookmarked: res.data.isBookmarked } : r))
          );
        }
      },
      error: () => {}
    });
  }

  recordView(reelId?: string) {
    const id = reelId || this.selectedReelId();
    this.http.post<any>(`${this.apiUrl()}/reels/${id}/view`, {}).subscribe({
      next: (res) => {
        if (res?.data) {
          this.feedReels.update(list =>
            list.map(r => (r.id === id ? { ...r, views: res.data.views } : r))
          );
          if (res.data.accountsReached && id === this.selectedReelId()) {
            this.overviewMetrics.update(m => ({ ...m, views: res.data.views, accountsReached: res.data.accountsReached }));
          }
        }
      },
      error: () => {}
    });
  }

  boostReel(reelId?: string) {
    const id = reelId || this.selectedReelId();
    return this.http.post<any>(`${this.apiUrl()}/reels/${id}/boost`, {});
  }

  executeActionSheetItem(actionId: string, reelId?: string) {
    const id = reelId || this.selectedReelId();
    return this.http.post<any>(`${this.apiUrl()}/reels/${id}/actions/${actionId}`, {});
  }

  toggleMute() {
    this.isMuted.update(m => !m);
  }

  togglePlay() {
    this.isPlaying.update(p => !p);
  }
}
