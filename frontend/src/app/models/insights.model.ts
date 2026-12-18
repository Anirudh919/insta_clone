export interface ReelStats {
  id: string;
  username: string;
  userAvatar: string;
  audioTitle: string;
  thumbnailUrl: string;
  videoUrl?: string;
  imageString?: string;
  imageName?: string;
  mediaId?: string;
  caption?: string;
  views: number;
  likes: number;
  comments: number;
  reposts: number;
  shares: number;
  bookmarks: number;
  isLiked?: boolean;
  isBookmarked?: boolean;
  isBoosted?: boolean;
}

export interface ProfileInfo {
  username: string;
  displayName: string;
  avatar: string;
  bio: string;
}

export interface LocalImageItem {
  id: string;
  name: string;
  dataUrl: string;
  sizeBytes: number;
  createdAt: string;
  uploadedMediaId?: string;
}

export interface UploadedMediaItem {
  mediaId: string;
  filename: string;
  mimeType: string;
  sizeBytes: number;
  imageData: string;
  source?: string;
  createdAt?: string;
}

export interface NewPostDraft {
  username: string;
  userAvatar?: string;
  audioTitle: string;
  caption: string;
  thumbnailUrl: string;
  videoUrl: string;
  imageString?: string;
  imageName?: string;
  mediaId?: string;
  views: number;
  likes: number;
  comments?: number;
  reposts?: number;
  shares?: number;
  bookmarks?: number;
}

export interface OverviewMetrics {
  views: number;
  accountsReached: number;
  averageWatchTime: string;
  follows: number;
  skipRate: number;
}

export interface AudienceViewers {
  followers: number;
  nonFollowers: number;
}

export interface BreakdownItem {
  label: string;
  percentage: number;
  color?: 'magenta' | 'purple' | 'blue' | 'gray';
}

export interface AudienceDetails {
  countries: BreakdownItem[];
  ageRanges: BreakdownItem[];
  genders: BreakdownItem[];
}

export interface ActionSheetItem {
  id: string;
  label: string;
  icon: string;
  isPrimary?: boolean;
  isDestructive?: boolean;
  badge?: string;
}

export interface ReelComment {
  username: string;
  avatar: string;
  text: string;
  likes?: number;
  createdAt?: string;
}
