import axios from 'axios';
import { formatRelativeTime } from '../lib/utils';

const SOCIAL_API_BASE_URL =
  (import.meta.env.VITE_SOCIAL_MEDIA_API_URL as string | undefined) ||
  'https://be-social-media-api-production.up.railway.app/api';

const ACCOUNTS_STORAGE_KEY = 'sociality_accounts';
const SESSION_STORAGE_KEY = 'sociality_session';
const TOKEN_STORAGE_KEY = 'sociality_token';
const LEGACY_TOKEN_STORAGE_KEY = 'token';
const LEGACY_USER_STORAGE_KEY = 'user';
const FOLLOW_RELATIONSHIPS_STORAGE_KEY = 'sociality_follow_relationships';
const FOLLOW_STATE_CHANGED_EVENT = 'sociality-follow-state-changed';

const api = axios.create({
  baseURL: SOCIAL_API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

const getStoredAuthToken = (): string | null => {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem(TOKEN_STORAGE_KEY) || localStorage.getItem(LEGACY_TOKEN_STORAGE_KEY);
};

api.interceptors.request.use((config) => {
  const token = getStoredAuthToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export interface SocialAccount {
  email: string;
  username: string;
  phoneNumber: string;
  password: string;
  name: string;
  createdAt: string;
  avatarUrl?: string | null;
  bio?: string;
  followersCount?: number;
  followingCount?: number;
  postsCount?: number;
  likesCount?: number;
}

export interface TimelinePost {
  id: number;
  authorName: string;
  username: string;
  timestamp: string;
  caption: string;
  imageClass: string;
  imageUrl?: string | null;
  authorAvatarUrl?: string | null;
  likeCount: number;
  commentCount: number;
  shareCount: number;
  savedCount: number;
  saved?: boolean;
  likedByMe?: boolean;
}

export interface PostComment {
  id: number;
  authorName: string;
  authorUsername?: string;
  authorAvatarUrl?: string | null;
  text: string;
  timestamp: string;
  createdAt?: string | null;
}

export interface SearchUserResult {
  id: number;
  name: string;
  username: string;
  avatarUrl: string | null;
  isFollowedByMe: boolean;
  bio?: string | null;
  followersCount?: number;
  followingCount?: number;
  postsCount?: number;
  likesCount?: number;
}

const normalizeCount = (value: unknown): number => {
  const numericValue = typeof value === 'number' ? value : Number(value ?? 0);
  return Number.isFinite(numericValue) ? numericValue : 0;
};

const getNestedCountValue = (
  source: Record<string, unknown> | null | undefined,
  keys: string[]
): unknown => {
  if (!source) return undefined;

  for (const key of keys) {
    const value = source[key];
    if (value !== undefined && value !== null && value !== '') {
      return value;
    }
  }

  return undefined;
};

const hasNestedField = (
  source: Record<string, unknown> | null | undefined,
  keys: string[]
): boolean => {
  if (!source) return false;

  const hasKey = (data: Record<string, unknown>) =>
    keys.some(
      (key) =>
        Object.prototype.hasOwnProperty.call(data, key) &&
        data[key] !== undefined &&
        data[key] !== null
    );

  if (hasKey(source)) return true;

  const nestedStats = source.stats ?? source.counts;
  if (nestedStats && typeof nestedStats === 'object') {
    return hasKey(nestedStats as Record<string, unknown>);
  }

  return false;
};

const normalizeAccount = (
  account: (Partial<SocialAccount> & Record<string, unknown>) | SocialAccount,
  fallback?: SocialAccount | null
): SocialAccount => {
  const recordAccount = account as Partial<SocialAccount> & Record<string, unknown>;
  const counts =
    recordAccount.counts && typeof recordAccount.counts === 'object'
      ? (recordAccount.counts as Record<string, unknown>)
      : undefined;
  const isSameAccount = Boolean(
    (typeof recordAccount.email === 'string' &&
      typeof fallback?.email === 'string' &&
      recordAccount.email.trim().toLowerCase() === fallback.email.trim().toLowerCase()) ||
    (typeof recordAccount.username === 'string' &&
      typeof fallback?.username === 'string' &&
      recordAccount.username.trim() === fallback.username.trim())
  );
  const fallbackEmail = isSameAccount ? (fallback?.email ?? '') : '';
  const fallbackUsername = isSameAccount ? (fallback?.username ?? '') : '';
  const fallbackAvatarUrl = isSameAccount ? fallback?.avatarUrl : null;
  const fallbackBio = isSameAccount ? fallback?.bio : '';
  const fallbackPhoneNumber = isSameAccount ? fallback?.phoneNumber : '';
  const fallbackPassword = isSameAccount ? fallback?.password : '';
  const fallbackName = isSameAccount ? fallback?.name : undefined;
  const fallbackCreatedAt = isSameAccount ? fallback?.createdAt : undefined;
  const email = String(recordAccount.email ?? fallbackEmail)
    .trim()
    .toLowerCase();
  const username = String(recordAccount.username ?? fallbackUsername).trim();
  const avatarUrl =
    (typeof recordAccount.avatarUrl === 'string' && recordAccount.avatarUrl) ||
    (typeof recordAccount.avatar === 'string' && recordAccount.avatar) ||
    (typeof recordAccount.profilePicture === 'string' && recordAccount.profilePicture) ||
    (typeof recordAccount.imageUrl === 'string' && recordAccount.imageUrl) ||
    (typeof recordAccount.photoUrl === 'string' && recordAccount.photoUrl) ||
    fallbackAvatarUrl ||
    null;
  const bio =
    (typeof recordAccount.bio === 'string' && recordAccount.bio) ||
    (typeof recordAccount.about === 'string' && recordAccount.about) ||
    (typeof recordAccount.description === 'string' && recordAccount.description) ||
    fallbackBio ||
    '';

  return {
    email,
    username,
    phoneNumber: String(
      recordAccount.phoneNumber ?? recordAccount.phone ?? fallbackPhoneNumber ?? ''
    ),
    password: String(recordAccount.password ?? fallbackPassword ?? ''),
    name: String(
      recordAccount.name ?? recordAccount.fullName ?? fallbackName ?? username ?? 'John Doe'
    ),
    createdAt: String(
      recordAccount.createdAt ??
        recordAccount.created_at ??
        fallbackCreatedAt ??
        new Date().toISOString()
    ),
    avatarUrl,
    bio,
    followersCount: normalizeCount(
      getNestedCountValue(recordAccount, ['followersCount', 'followers', 'followers_count']) ??
        getNestedCountValue(counts, ['followers', 'followersCount', 'followers_count']) ??
        fallback?.followersCount
    ),
    followingCount: normalizeCount(
      getNestedCountValue(recordAccount, ['followingCount', 'following', 'following_count']) ??
        getNestedCountValue(counts, ['following', 'followingCount', 'following_count']) ??
        fallback?.followingCount
    ),
    postsCount: normalizeCount(
      getNestedCountValue(recordAccount, [
        'postsCount',
        'postCount',
        'posts_count',
        'posts',
        'post',
      ]) ??
        getNestedCountValue(counts, ['post', 'posts', 'postsCount', 'postCount', 'posts_count']) ??
        fallback?.postsCount
    ),
    likesCount: normalizeCount(
      getNestedCountValue(recordAccount, [
        'likesCount',
        'likeCount',
        'likes_count',
        'likedCount',
        'liked_count',
      ]) ??
        getNestedCountValue(counts, ['likes', 'like', 'liked', 'likesCount', 'likeCount']) ??
        fallback?.likesCount
    ),
  };
};

export const getStoredAccounts = (): SocialAccount[] => {
  if (typeof window === 'undefined') return [];
  const raw = localStorage.getItem(ACCOUNTS_STORAGE_KEY);
  if (!raw) return [];

  try {
    return JSON.parse(raw) as SocialAccount[];
  } catch {
    return [];
  }
};

export const createPost = async (payload: { caption: string; imageDataUrl?: string | null }) => {
  const currentUser = getCurrentUser();
  const formData = new FormData();
  formData.append('caption', payload.caption.trim());

  if (payload.imageDataUrl) {
    try {
      const response = await fetch(payload.imageDataUrl);
      const blob = await response.blob();
      const fileName = `post-${Date.now()}.${blob.type.includes('png') ? 'png' : blob.type.includes('jpeg') ? 'jpg' : 'jpg'}`;
      const file = new File([blob], fileName, { type: blob.type || 'image/png' });
      formData.append('image', file);
    } catch {
      // Fall back to caption-only submission if image conversion fails.
    }
  }

  await api.post('/posts', formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
  });

  if (currentUser) {
    const updatedUser = {
      ...currentUser,
      postsCount: (currentUser.postsCount ?? 0) + 1,
    };
    saveSession(updatedUser);
  }

  window.dispatchEvent(new Event('sociality-post-created'));
  window.dispatchEvent(new Event('sociality-profile-updated'));

  return true;
};

export const saveAccount = (account: SocialAccount) => {
  const normalizedAccount = normalizeAccount(account);
  const accounts = getStoredAccounts();
  const nextAccounts = [
    ...accounts.filter((item) => item.email !== normalizedAccount.email),
    normalizedAccount,
  ];
  localStorage.setItem(ACCOUNTS_STORAGE_KEY, JSON.stringify(nextAccounts));
};

const createAvatarFile = (avatarValue: unknown): File | null => {
  if (avatarValue instanceof File) return avatarValue;
  if (avatarValue instanceof Blob) {
    const fileName = `avatar-${Date.now()}.png`;
    return new File([avatarValue], fileName, { type: avatarValue.type || 'image/png' });
  }

  if (typeof avatarValue === 'string' && avatarValue.startsWith('data:')) {
    const matches = avatarValue.match(/^data:(image\/[-a-zA-Z0-9+.;=]+);base64,(.*)$/);
    if (!matches) return null;

    const mimeType = matches[1] || 'image/png';
    const base64 = matches[2] ?? '';
    const binaryString = window.atob(base64);
    const byteArray = new Uint8Array(binaryString.length);

    for (let index = 0; index < binaryString.length; index += 1) {
      byteArray[index] = binaryString.charCodeAt(index);
    }

    const extension = mimeType.includes('png') ? 'png' : mimeType.includes('jpeg') ? 'jpg' : 'png';
    const fileName = `avatar-${Date.now()}.${extension}`;
    return new File([byteArray], fileName, { type: mimeType });
  }

  return null;
};

const buildProfileFormData = (
  updates: Partial<SocialAccount>,
  currentUser?: SocialAccount | null,
  fieldName: 'avatar' | 'image' = 'avatar'
) => {
  const formData = new FormData();
  const nextUser = { ...currentUser, ...updates } as SocialAccount;

  formData.append('name', nextUser.name ?? '');
  formData.append('username', nextUser.username ?? '');
  formData.append('phoneNumber', nextUser.phoneNumber ?? '');
  formData.append('bio', nextUser.bio ?? '');
  formData.append('email', nextUser.email ?? '');

  const avatarValue = updates.avatarUrl ?? currentUser?.avatarUrl ?? null;
  const avatarFile = createAvatarFile(avatarValue);

  if (avatarFile) {
    formData.append(fieldName, avatarFile);
  } else if (typeof avatarValue === 'string' && avatarValue) {
    formData.append('avatarUrl', avatarValue);
  }

  return formData;
};

export const saveAvatarToCurrentUser = (avatarUrl: string | null) => {
  return updateCurrentUserProfile({ avatarUrl });
};

export const saveSession = (account: SocialAccount, token?: string) => {
  const normalizedAccount = normalizeAccount(account);
  const resolvedToken = token || getStoredAuthToken() || `local-${normalizedAccount.email}`;

  localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(normalizedAccount));
  localStorage.setItem(TOKEN_STORAGE_KEY, resolvedToken);
  localStorage.setItem(LEGACY_TOKEN_STORAGE_KEY, resolvedToken);
  localStorage.setItem(LEGACY_USER_STORAGE_KEY, JSON.stringify(normalizedAccount));
};

const extractCollection = (payload: unknown): unknown[] => {
  if (Array.isArray(payload)) return payload;

  if (payload && typeof payload === 'object') {
    const root = payload as Record<string, unknown>;
    const dataNode = root.data;

    if (Array.isArray(dataNode)) return dataNode;

    if (dataNode && typeof dataNode === 'object') {
      const nested = dataNode as Record<string, unknown>;
      if (Array.isArray(nested.users)) return nested.users;
      if (Array.isArray(nested.followers)) return nested.followers;
      if (Array.isArray(nested.following)) return nested.following;
      if (Array.isArray(nested.likes)) return nested.likes;
    }

    if (Array.isArray(root.users)) return root.users;
    if (Array.isArray(root.followers)) return root.followers;
    if (Array.isArray(root.following)) return root.following;
    if (Array.isArray(root.likes)) return root.likes;
  }

  return [];
};

const getLegacyCurrentUser = (): SocialAccount | null => {
  if (typeof window === 'undefined') return null;

  const raw = localStorage.getItem(LEGACY_USER_STORAGE_KEY);
  if (!raw) return null;

  try {
    return normalizeAccount(JSON.parse(raw) as Partial<SocialAccount> & Record<string, unknown>);
  } catch {
    return null;
  }
};

const extractProfileUser = (payload: unknown): Record<string, unknown> => {
  if (!payload || typeof payload !== 'object') return {};

  const root = payload as Record<string, unknown>;
  const dataNode = root.data;

  if (dataNode && typeof dataNode === 'object') {
    const dataRecord = dataNode as Record<string, unknown>;
    if (dataRecord.profile && typeof dataRecord.profile === 'object') {
      return dataRecord.profile as Record<string, unknown>;
    }
    if (dataRecord.user && typeof dataRecord.user === 'object') {
      return dataRecord.user as Record<string, unknown>;
    }
    return dataRecord as Record<string, unknown>;
  }

  if (root.profile && typeof root.profile === 'object') {
    return root.profile as Record<string, unknown>;
  }

  if (root.user && typeof root.user === 'object') {
    return root.user as Record<string, unknown>;
  }

  return root;
};

const extractProfileStats = (payload: unknown): Record<string, unknown> => {
  if (!payload || typeof payload !== 'object') return {};

  const root = payload as Record<string, unknown>;
  const dataNode = root.data;

  if (dataNode && typeof dataNode === 'object') {
    const dataRecord = dataNode as Record<string, unknown>;
    if (dataRecord.stats && typeof dataRecord.stats === 'object') {
      return dataRecord.stats as Record<string, unknown>;
    }
  }

  if (root.stats && typeof root.stats === 'object') {
    return root.stats as Record<string, unknown>;
  }

  return {};
};

export const syncCurrentUserFromServer = async (): Promise<SocialAccount | null> => {
  if (typeof window === 'undefined') return null;

  try {
    const [profileResponse, followersResponse, followingResponse] = await Promise.all([
      api.get('/me'),
      api.get('/me/followers', { params: { page: 1, limit: 20 } }),
      api.get('/me/following', { params: { page: 1, limit: 20 } }),
    ]);

    const profileUser = extractProfileUser(profileResponse?.data);
    const statsRecord = extractProfileStats(profileResponse?.data);
    const followersCount = extractCollection(followersResponse?.data).length;
    const followingCount = extractCollection(followingResponse?.data).length;
    const profileUserRecord = (profileUser as Record<string, unknown>) ?? {};
    const counts =
      profileUserRecord.counts && typeof profileUserRecord.counts === 'object'
        ? (profileUserRecord.counts as Record<string, unknown>)
        : undefined;
    const nextUser = normalizeAccount(
      {
        ...(profileUserRecord as Record<string, unknown>),
        email: String(profileUserRecord.email ?? getCurrentUser()?.email ?? ''),
        username: String(profileUserRecord.username ?? getCurrentUser()?.username ?? ''),
        phoneNumber: String(profileUserRecord.phoneNumber ?? profileUserRecord.phone ?? ''),
        password: String(getCurrentUser()?.password ?? ''),
        followersCount: normalizeCount(
          getNestedCountValue(statsRecord, ['followers', 'followersCount', 'followers_count']) ??
            followersCount
        ),
        followingCount: normalizeCount(
          getNestedCountValue(statsRecord, ['following', 'followingCount', 'following_count']) ??
            followingCount
        ),
        postsCount: normalizeCount(
          getNestedCountValue(statsRecord, ['posts', 'postCount', 'postsCount', 'posts_count']) ??
            getNestedCountValue(profileUserRecord, [
              'postsCount',
              'postCount',
              'posts_count',
              'posts',
              'post',
            ]) ??
            getNestedCountValue(counts, ['post', 'posts', 'postsCount', 'postCount', 'posts_count'])
        ),
        likesCount: normalizeCount(
          getNestedCountValue(statsRecord, ['likes', 'likeCount', 'likesCount', 'likedCount']) ??
            getNestedCountValue(profileUserRecord, [
              'likesCount',
              'likeCount',
              'likes_count',
              'likedCount',
              'liked_count',
            ]) ??
            getNestedCountValue(counts, ['likes', 'like', 'liked', 'likesCount', 'likeCount'])
        ),
      },
      getCurrentUser()
    );

    saveSession(nextUser);
    saveAccount(nextUser);
    window.dispatchEvent(new Event('sociality-profile-updated'));
    return nextUser;
  } catch {
    const legacyUser = getLegacyCurrentUser() ?? getCurrentUser();
    if (legacyUser) {
      saveSession(legacyUser);
      saveAccount(legacyUser);
      window.dispatchEvent(new Event('sociality-profile-updated'));
      return legacyUser;
    }

    return getCurrentUser();
  }
};

export const updateCurrentUserProfile = async (updates: Partial<SocialAccount>) => {
  if (typeof window === 'undefined') return null;

  let currentUser = getCurrentUser();
  if (!currentUser) {
    const storedAccounts = getStoredAccounts();
    if (storedAccounts.length > 0) {
      currentUser = storedAccounts[0];
      saveSession(currentUser);
    }
  }

  if (!currentUser) return null;

  const nextUser = { ...currentUser, ...updates };
  const shouldUploadAvatar = Boolean(createAvatarFile(updates.avatarUrl ?? currentUser.avatarUrl));
  const payload = {
    name: nextUser.name,
    username: nextUser.username,
    phoneNumber: nextUser.phoneNumber,
    bio: nextUser.bio,
    avatarUrl: nextUser.avatarUrl ?? null,
  };

  const endpointCandidates = [
    ...(shouldUploadAvatar
      ? [
          {
            method: 'patch' as const,
            url: '/me',
            data: buildProfileFormData(updates, currentUser, 'avatar'),
            headers: {
              'Content-Type': 'multipart/form-data',
            },
          },
          {
            method: 'patch' as const,
            url: '/me',
            data: buildProfileFormData(updates, currentUser, 'image'),
            headers: {
              'Content-Type': 'multipart/form-data',
            },
          },
        ]
      : []),
    { method: 'patch' as const, url: '/me', data: payload },
  ];

  for (const candidate of endpointCandidates) {
    try {
      const response = await api.request({
        method: candidate.method,
        url: candidate.url,
        data: candidate.data,
        headers: candidate.headers,
      });

      const serverUser = extractProfileUser(response?.data);
      const normalizedServerUser = serverUser as Record<string, unknown>;
      const mergedUser = {
        ...nextUser,
        ...(typeof normalizedServerUser.name === 'string' && { name: normalizedServerUser.name }),
        ...(typeof normalizedServerUser.username === 'string' && {
          username: normalizedServerUser.username,
        }),
        ...(typeof normalizedServerUser.phoneNumber === 'string' && {
          phoneNumber: normalizedServerUser.phoneNumber,
        }),
        ...(typeof normalizedServerUser.phone === 'string' && {
          phoneNumber: normalizedServerUser.phone,
        }),
        ...(typeof normalizedServerUser.bio === 'string' && { bio: normalizedServerUser.bio }),
        ...(typeof normalizedServerUser.avatarUrl === 'string' && {
          avatarUrl: normalizedServerUser.avatarUrl,
        }),
        ...(typeof normalizedServerUser.email === 'string' && {
          email: normalizedServerUser.email,
        }),
      } as SocialAccount;

      saveSession(mergedUser);
      saveAccount(mergedUser);
      window.dispatchEvent(new Event('sociality-profile-updated'));
      return mergedUser;
    } catch {
      // Keep trying the next candidate. If all fail, we still persist locally.
    }
  }

  const persistedUser = {
    ...nextUser,
    email: nextUser.email.trim().toLowerCase(),
    username: nextUser.username.trim(),
    name: nextUser.name.trim() || 'John Doe',
    phoneNumber: nextUser.phoneNumber.trim(),
    bio: nextUser.bio?.trim() ?? '',
  } as SocialAccount;

  saveSession(persistedUser);
  saveAccount(persistedUser);
  window.dispatchEvent(new Event('sociality-profile-updated'));
  return persistedUser;
};

export const clearSession = () => {
  localStorage.removeItem(SESSION_STORAGE_KEY);
  localStorage.removeItem(TOKEN_STORAGE_KEY);
  localStorage.removeItem(LEGACY_TOKEN_STORAGE_KEY);
  localStorage.removeItem(LEGACY_USER_STORAGE_KEY);
};

export const getCurrentUser = (): SocialAccount | null => {
  if (typeof window === 'undefined') return null;

  const raw = localStorage.getItem(SESSION_STORAGE_KEY);
  if (raw) {
    try {
      return normalizeAccount(JSON.parse(raw) as Partial<SocialAccount> & Record<string, unknown>);
    } catch {
      // fall through to legacy storage
    }
  }

  return getLegacyCurrentUser();
};

type FollowRelationship = {
  userId: number;
  username: string;
  isFollowing: boolean;
};

export const getStoredFollowRelationships = (): Record<string, FollowRelationship> => {
  if (typeof window === 'undefined') return {};

  const raw = localStorage.getItem(FOLLOW_RELATIONSHIPS_STORAGE_KEY);
  if (!raw) return {};

  try {
    return JSON.parse(raw) as Record<string, FollowRelationship>;
  } catch {
    return {};
  }
};

export const getFollowRelationship = (username?: string | null): FollowRelationship | null => {
  if (!username) return null;
  return getStoredFollowRelationships()[username] ?? null;
};

export const getFollowingCount = (): number => {
  return Object.values(getStoredFollowRelationships()).filter((item) => item.isFollowing).length;
};

const buildSearchUserResult = (
  user: Record<string, unknown>,
  followRelationships: Record<string, FollowRelationship>
): SearchUserResult => {
  const username = String(user.username ?? user.userName ?? '');
  const followStateFromPayload =
    typeof user.isFollowing === 'boolean'
      ? user.isFollowing
      : typeof user.isFollowedByMe === 'boolean'
        ? user.isFollowedByMe
        : undefined;
  const counts =
    user.counts && typeof user.counts === 'object'
      ? (user.counts as Record<string, unknown>)
      : undefined;
  const normalizedUser = normalizeAccount(
    {
      ...user,
      username,
      name: String(user.name ?? user.fullName ?? user.username ?? 'Unknown user'),
      email: String(user.email ?? ''),
      phoneNumber: String(user.phoneNumber ?? user.phone ?? ''),
      password: '',
      createdAt: String(user.createdAt ?? user.created_at ?? new Date().toISOString()),
      avatarUrl:
        (typeof user.avatarUrl === 'string' && user.avatarUrl) ||
        (typeof user.avatar === 'string' && user.avatar) ||
        (typeof user.profilePicture === 'string' && user.profilePicture) ||
        (typeof user.photoUrl === 'string' && user.photoUrl) ||
        null,
      bio:
        (typeof user.bio === 'string' && user.bio) ||
        (typeof user.about === 'string' && user.about) ||
        (typeof user.description === 'string' && user.description) ||
        '',
      followersCount: normalizeCount(
        getNestedCountValue(user as Record<string, unknown>, [
          'followersCount',
          'followers',
          'followers_count',
        ]) ?? getNestedCountValue(counts, ['followers', 'followersCount', 'followers_count'])
      ),
      followingCount: normalizeCount(
        getNestedCountValue(user as Record<string, unknown>, [
          'followingCount',
          'following',
          'following_count',
        ]) ?? getNestedCountValue(counts, ['following', 'followingCount', 'following_count'])
      ),
      postsCount: normalizeCount(
        getNestedCountValue(user as Record<string, unknown>, [
          'postsCount',
          'postCount',
          'posts_count',
          'posts',
          'post',
        ]) ??
          getNestedCountValue(counts, ['post', 'posts', 'postsCount', 'postCount', 'posts_count'])
      ),
      likesCount: normalizeCount(
        getNestedCountValue(user as Record<string, unknown>, [
          'likesCount',
          'likeCount',
          'likes_count',
          'likedCount',
          'liked_count',
        ]) ?? getNestedCountValue(counts, ['likes', 'like', 'liked', 'likesCount', 'likeCount'])
      ),
    },
    null
  );

  return {
    id: Number(user.id ?? 0),
    name: normalizedUser.name,
    username: normalizedUser.username,
    avatarUrl: normalizedUser.avatarUrl ?? null,
    isFollowedByMe:
      followRelationships[username]?.isFollowing ??
      (typeof followStateFromPayload === 'boolean' ? followStateFromPayload : false),
    bio: normalizedUser.bio || null,
    followersCount: normalizedUser.followersCount,
    followingCount: normalizedUser.followingCount,
    postsCount: normalizedUser.postsCount,
    likesCount: normalizedUser.likesCount,
  };
};

export const persistFollowRelationship = (
  user: Pick<SearchUserResult, 'id' | 'username'>,
  isFollowing: boolean
) => {
  if (typeof window === 'undefined') return;

  const relationships = getStoredFollowRelationships();
  relationships[user.username] = {
    userId: user.id,
    username: user.username,
    isFollowing,
  };

  localStorage.setItem(FOLLOW_RELATIONSHIPS_STORAGE_KEY, JSON.stringify(relationships));
  window.dispatchEvent(new Event(FOLLOW_STATE_CHANGED_EVENT));
};

export const followUser = async (
  user: Pick<SearchUserResult, 'id' | 'username'>,
  isFollowing: boolean
) => {
  const normalizedUsername = user.username.trim();
  const endpointAttempts = isFollowing
    ? [
        {
          method: 'post',
          url: `/follow/${encodeURIComponent(normalizedUsername)}`,
          data: { userId: user.id, username: normalizedUsername },
        },
        {
          method: 'post',
          url: `/follows/${encodeURIComponent(normalizedUsername)}`,
          data: { userId: user.id, username: normalizedUsername },
        },
        {
          method: 'post',
          url: `/users/${user.id}/follow`,
          data: { userId: user.id, username: normalizedUsername },
        },
        {
          method: 'post',
          url: '/users/follow',
          data: { userId: user.id, username: normalizedUsername },
        },
        { method: 'post', url: '/follow', data: { userId: user.id, username: normalizedUsername } },
      ]
    : [
        {
          method: 'delete',
          url: `/follow/${encodeURIComponent(normalizedUsername)}`,
          data: { userId: user.id, username: normalizedUsername },
        },
        {
          method: 'delete',
          url: `/follows/${encodeURIComponent(normalizedUsername)}`,
          data: { userId: user.id, username: normalizedUsername },
        },
        {
          method: 'delete',
          url: `/users/${user.id}/follow`,
          data: { userId: user.id, username: normalizedUsername },
        },
        {
          method: 'delete',
          url: '/users/follow',
          data: { userId: user.id, username: normalizedUsername },
        },
        {
          method: 'delete',
          url: '/follow',
          data: { userId: user.id, username: normalizedUsername },
        },
      ];

  for (const attempt of endpointAttempts) {
    try {
      await api.request({
        method: attempt.method as 'post' | 'delete',
        url: attempt.url,
        data: attempt.data,
      });

      persistFollowRelationship(user, isFollowing);
      return true;
    } catch {
      // Try the next endpoint shape if the backend rejects this one.
    }
  }

  persistFollowRelationship(user, isFollowing);
  return false;
};

export const syncFollowStateFromServer = async (
  username: string,
  fallbackUser?: Pick<SearchUserResult, 'id' | 'username'>
): Promise<SearchUserResult | null> => {
  const normalizedUsername = username.trim();
  if (!normalizedUsername) return null;

  const followRelationships = getStoredFollowRelationships();
  const endpointCandidates = [
    `/users/${encodeURIComponent(normalizedUsername)}`,
    `/profiles/${encodeURIComponent(normalizedUsername)}`,
  ];

  for (const endpoint of endpointCandidates) {
    try {
      const response = await api.get(endpoint);
      const profileNode = extractProfileUser(response?.data);
      const profileRecord = (profileNode as Record<string, unknown>) ?? {};
      const resolvedUsername = String(
        profileRecord.username ??
          profileRecord.userName ??
          fallbackUser?.username ??
          normalizedUsername
      );
      const resolvedId = Number(profileRecord.id ?? fallbackUser?.id ?? 0);
      const followValue =
        typeof profileRecord.isFollowing === 'boolean'
          ? profileRecord.isFollowing
          : typeof profileRecord.isFollowedByMe === 'boolean'
            ? profileRecord.isFollowedByMe
            : undefined;

      if (typeof followValue === 'boolean') {
        const nextRelationships = {
          ...followRelationships,
          [resolvedUsername]: {
            userId: resolvedId,
            username: resolvedUsername,
            isFollowing: followValue,
          },
        };

        persistFollowRelationship({ id: resolvedId, username: resolvedUsername }, followValue);
        return buildSearchUserResult(
          { ...profileRecord, id: resolvedId, username: resolvedUsername },
          nextRelationships
        );
      }
    } catch {
      // Try the next candidate.
    }
  }

  return null;
};

export const fetchMyFollowers = async (): Promise<SearchUserResult[]> => {
  const followRelationships = getStoredFollowRelationships();

  const endpointCandidates = ['/me/followers', '/followers/me', '/me/followers?page=1&limit=50'];

  for (const endpoint of endpointCandidates) {
    try {
      const response = await api.get(endpoint, { params: { page: 1, limit: 50 } });
      const source = extractCollection(response?.data);

      if (Array.isArray(source)) {
        return source.map((user) =>
          buildSearchUserResult(user as Record<string, unknown>, followRelationships)
        );
      }
    } catch {
      // Try the next endpoint candidate.
    }
  }

  return [];
};

export const fetchMyFollowing = async (): Promise<SearchUserResult[]> => {
  const followRelationships = getStoredFollowRelationships();

  const endpointCandidates = ['/me/following', '/following/me', '/me/following?page=1&limit=50'];

  for (const endpoint of endpointCandidates) {
    try {
      const response = await api.get(endpoint, { params: { page: 1, limit: 50 } });
      const source = extractCollection(response?.data);

      if (Array.isArray(source)) {
        return source.map((user) =>
          buildSearchUserResult(user as Record<string, unknown>, followRelationships)
        );
      }
    } catch {
      // Try the next endpoint candidate.
    }
  }

  return [];
};

export const searchUsers = async (query: string): Promise<SearchUserResult[]> => {
  const normalizedQuery = query.trim();
  if (!normalizedQuery) return [];

  const followRelationships = getStoredFollowRelationships();

  try {
    const response = await api.get('/users/search', {
      params: { q: normalizedQuery },
    });

    const source = response?.data?.data?.users ?? response?.data?.users ?? [];
    if (!Array.isArray(source)) return [];

    return source.map((user: Record<string, unknown>) =>
      buildSearchUserResult(user, followRelationships)
    );
  } catch {
    const storedAccounts = getStoredAccounts();
    const lowerQuery = normalizedQuery.toLowerCase();

    return storedAccounts
      .filter((account) => {
        const haystack = `${account.name} ${account.username} ${account.email}`.toLowerCase();
        return haystack.includes(lowerQuery);
      })
      .map((account) => ({
        id: account.email.length,
        name: account.name,
        username: account.username,
        avatarUrl: account.avatarUrl ?? null,
        isFollowedByMe: followRelationships[account.username]?.isFollowing ?? false,
        bio: account.bio ?? null,
        followersCount: account.followersCount ?? 0,
        followingCount: account.followingCount ?? 0,
        postsCount: account.postsCount ?? 0,
        likesCount: account.likesCount ?? 0,
      }));
  }
};

export const getUserProfileByUsername = async (
  username: string
): Promise<SearchUserResult | null> => {
  const normalizedUsername = username.trim();
  if (!normalizedUsername) return null;

  const followRelationships = getStoredFollowRelationships();
  const endpointCandidates = [
    `/users/${encodeURIComponent(normalizedUsername)}`,
    `/users/profile/${encodeURIComponent(normalizedUsername)}`,
    `/profiles/${encodeURIComponent(normalizedUsername)}`,
  ];

  for (const endpoint of endpointCandidates) {
    try {
      const response = await api.get(endpoint);
      const payload = response?.data;
      const profileNode = extractProfileUser(payload);
      const profileRecord = (profileNode as Record<string, unknown>) ?? {};
      if (profileRecord.username || profileRecord.name || profileRecord.id) {
        return buildSearchUserResult(profileRecord as Record<string, unknown>, followRelationships);
      }
    } catch {
      // Try the next candidate.
    }
  }

  try {
    const matches = await searchUsers(normalizedUsername);
    return matches.find((user) => user.username === normalizedUsername) ?? null;
  } catch {
    return null;
  }
};

export const registerAccount = async (
  payload: Omit<SocialAccount, 'name' | 'createdAt'> & { name?: string }
) => {
  const normalizedEmail = payload.email.trim().toLowerCase();
  const username = payload.username.trim();

  try {
    const loginResponse = await api.post('/auth/login', {
      email: normalizedEmail,
      password: payload.password,
    });

    const body = loginResponse.data;
    const user = body?.data?.user || body?.user || body?.data || body;
    const token = body?.token || body?.accessToken || body?.data?.token || body?.data?.accessToken;

    const account = normalizeAccount(
      {
        email: normalizedEmail,
        username,
        phoneNumber: payload.phoneNumber || '',
        password: payload.password,
        name: user?.name || payload.name?.trim() || username,
        createdAt: new Date().toISOString(),
      },
      getCurrentUser()
    );

    saveAccount(account);
    saveSession(account, token);
    await syncCurrentUserFromServer();

    return {
      success: true,
      message: body?.message || 'Account already exists. Logged in successfully.',
      data: account,
    };
  } catch {
    try {
      const response = await api.post('/auth/register', {
        name: payload.name?.trim() || username,
        username,
        email: normalizedEmail,
        password: payload.password,
      });

      const body = response.data;
      const user = body?.data?.user || body?.user || body?.data || body;
      const token =
        body?.token || body?.accessToken || body?.data?.token || body?.data?.accessToken;

      const account = normalizeAccount(
        {
          email: normalizedEmail,
          username,
          phoneNumber: payload.phoneNumber || '',
          password: payload.password,
          name: user?.name || payload.name?.trim() || username,
          createdAt: new Date().toISOString(),
        },
        getCurrentUser()
      );

      saveAccount(account);
      saveSession(account, token);
      await syncCurrentUserFromServer();

      return {
        success: true,
        message: body?.message || 'Account created successfully.',
        data: account,
      };
    } catch (error: unknown) {
      const axiosError = error as { response?: { data?: { message?: string } }; message?: string };
      const message =
        axiosError?.response?.data?.message || axiosError?.message || 'Register failed.';
      return {
        success: false,
        message,
        data: null,
      };
    }
  }
};

export const loginAccount = async (email: string, password: string) => {
  const normalizedEmail = email.trim().toLowerCase();

  try {
    const response = await api.post('/auth/login', {
      email: normalizedEmail,
      password,
    });

    const body = response.data;
    const user = body?.data?.user || body?.user || body?.data || body;
    const token = body?.token || body?.accessToken || body?.data?.token || body?.data?.accessToken;

    const account = normalizeAccount(
      {
        email: normalizedEmail,
        username: user?.username || user?.email || normalizedEmail,
        phoneNumber: user?.phoneNumber || '',
        password,
        name: user?.name || user?.username || 'John Doe',
        createdAt: user?.createdAt || new Date().toISOString(),
      },
      getCurrentUser()
    );

    saveAccount(account);
    saveSession(account, token);
    await syncCurrentUserFromServer();

    return {
      success: true,
      message: body?.message || 'Login successful.',
      data: account,
    };
  } catch (error: unknown) {
    const axiosError = error as { response?: { data?: { message?: string } }; message?: string };
    const message =
      axiosError?.response?.data?.message ||
      axiosError?.message ||
      'Incorrect username or password.';
    return {
      success: false,
      message,
      data: null,
    };
  }
};

const transformTimelinePost = (
  post: Record<string, unknown>,
  fallbackIndex: number
): TimelinePost => {
  const resolvedPost =
    post.post && typeof post.post === 'object' ? (post.post as Record<string, unknown>) : post;

  const author =
    (resolvedPost.author as Record<string, unknown> | undefined) ??
    (resolvedPost.user as Record<string, unknown> | undefined) ??
    {};

  const stats =
    (resolvedPost.stats && typeof resolvedPost.stats === 'object'
      ? (resolvedPost.stats as Record<string, unknown>)
      : undefined) ??
    (resolvedPost.counts && typeof resolvedPost.counts === 'object'
      ? (resolvedPost.counts as Record<string, unknown>)
      : undefined);

  const imageUrl =
    (typeof resolvedPost.imageUrl === 'string' && resolvedPost.imageUrl) ||
    (typeof resolvedPost.mediaUrl === 'string' && resolvedPost.mediaUrl) ||
    (typeof resolvedPost.image === 'string' && resolvedPost.image) ||
    null;
  const authorAvatarUrl =
    (typeof author.avatarUrl === 'string' && author.avatarUrl) ||
    (typeof resolvedPost.avatarUrl === 'string' && resolvedPost.avatarUrl) ||
    null;
  const caption =
    (typeof resolvedPost.content === 'string' && resolvedPost.content) ||
    (typeof resolvedPost.caption === 'string' && resolvedPost.caption) ||
    (typeof resolvedPost.body === 'string' && resolvedPost.body) ||
    'Shared a new update.';
  const createdAt = resolvedPost.createdAt ?? resolvedPost.created_at ?? resolvedPost.timestamp;

  const extractCount = (keys: string[]) =>
    normalizeCount(
      getNestedCountValue(resolvedPost, keys) ?? getNestedCountValue(stats, keys) ?? 0
    );

  return {
    id: Number(resolvedPost.id ?? fallbackIndex + 1),
    authorName: String(author.name ?? resolvedPost.authorName ?? resolvedPost.name ?? 'John Doe'),
    username: String(
      author.username ?? resolvedPost.username ?? resolvedPost.userName ?? 'johndoe'
    ),
    timestamp: formatRelativeTime(createdAt ? String(createdAt) : Date.now()),
    caption: String(caption),
    imageClass: imageUrl
      ? 'from-[#6936F2] via-[#7F51F9] to-[#B41759]'
      : 'from-[#0F172A] via-[#111827] to-[#1d4ed8]',
    imageUrl,
    authorAvatarUrl,
    likeCount: extractCount(['likeCount', 'likes', 'likedCount', 'like_count', 'likes_count']),
    commentCount: extractCount([
      'commentCount',
      'comments',
      'comment',
      'commentsCount',
      'comment_count',
      'comments_count',
    ]),
    shareCount: extractCount([
      'shareCount',
      'shares',
      'share',
      'sharesCount',
      'share_count',
      'shares_count',
    ]),
    savedCount: Number(
      getNestedCountValue(resolvedPost, [
        'savedCount',
        'saves',
        'bookmarkCount',
        'bookmarks',
        'savedByCount',
        'saved_by_count',
      ]) ??
        getNestedCountValue(stats, [
          'savedCount',
          'saves',
          'bookmarkCount',
          'bookmarks',
          'savedByCount',
          'saved_by_count',
        ]) ??
        0
    ),
    saved: (() => {
      const raw =
        getNestedCountValue(resolvedPost, [
          'saved',
          'isSaved',
          'bookmarked',
          'isBookmarked',
          'savedByMe',
        ]) ??
        getNestedCountValue(stats, ['saved', 'isSaved', 'bookmarked', 'isBookmarked', 'savedByMe']);
      return typeof raw === 'undefined' ? undefined : Boolean(raw);
    })(),
    likedByMe: (() => {
      const raw =
        getNestedCountValue(resolvedPost, [
          'likedByMe',
          'isLiked',
          'liked',
          'isLikedByMe',
          'liked_by_me',
        ]) ??
        getNestedCountValue(stats, ['likedByMe', 'isLiked', 'liked', 'isLikedByMe', 'liked_by_me']);
      return typeof raw === 'undefined' ? undefined : Boolean(raw);
    })(),
  };
};

const extractPostsSource = (payload: unknown): unknown[] => {
  const root = payload && typeof payload === 'object' ? (payload as Record<string, unknown>) : {};
  const dataNode = root.data;

  if (Array.isArray(dataNode)) return dataNode;

  if (dataNode && typeof dataNode === 'object') {
    const nested = dataNode as Record<string, unknown>;
    if (Array.isArray(nested.posts)) return nested.posts;
    if (Array.isArray(nested.feed)) return nested.feed;
    if (Array.isArray(nested.likes)) return nested.likes;
    if (Array.isArray(nested.items)) return nested.items;
  }

  if (Array.isArray(root.posts)) return root.posts;
  if (Array.isArray(root.feed)) return root.feed;
  if (Array.isArray(root.likes)) return root.likes;
  if (Array.isArray(root.items)) return root.items;
  if (Array.isArray(root.data)) return root.data;

  return [];
};

const mergeMetadataIntoPost = (
  base: Record<string, unknown>,
  metadata: Record<string, unknown>
): Record<string, unknown> => {
  const merged = { ...base };
  const wrapperFallbackKeys = new Set([
    'likedByMe',
    'isLiked',
    'isLikedByMe',
    'liked_by_me',
    'is_liked',
    'likedByUser',
    'liked_by_user',
    'saved',
    'isSaved',
    'bookmarked',
    'isBookmarked',
    'savedByMe',
    'isSavedByMe',
    'saved_by_me',
    'is_saved',
  ]);

  for (const key of Object.keys(metadata)) {
    if (key === 'post' || key === 'data') continue;
    const value = metadata[key];
    if (value === undefined || value === null) continue;

    if (wrapperFallbackKeys.has(key)) {
      if (merged[key] === undefined || merged[key] === null) {
        merged[key] = value;
      }
      continue;
    }

    // Preserve nested post values first, only fill missing fields from wrapper metadata.
    if (merged[key] !== undefined && merged[key] !== null) continue;
    merged[key] = value;
  }

  return merged;
};

const extractPostSource = (payload: unknown): unknown => {
  if (!payload || typeof payload !== 'object') return null;

  const root = payload as Record<string, unknown>;
  const dataNode = root.data;
  if (dataNode && typeof dataNode === 'object') {
    const dataRecord = dataNode as Record<string, unknown>;
    if (dataRecord.post && typeof dataRecord.post === 'object') {
      return mergeMetadataIntoPost(
        mergeMetadataIntoPost(dataRecord.post as Record<string, unknown>, dataRecord),
        root
      );
    }
    if (dataRecord.data && typeof dataRecord.data === 'object') {
      return mergeMetadataIntoPost(
        mergeMetadataIntoPost(dataRecord.data as Record<string, unknown>, dataRecord),
        root
      );
    }
    return mergeMetadataIntoPost(dataRecord, root);
  }

  if (root.post && typeof root.post === 'object') {
    return mergeMetadataIntoPost(root.post as Record<string, unknown>, root);
  }
  if (root.data && typeof root.data === 'object') {
    return mergeMetadataIntoPost(root.data as Record<string, unknown>, root);
  }

  return root;
};

const extractCommentsSource = (payload: unknown): unknown[] => {
  if (Array.isArray(payload)) return payload;
  if (!payload || typeof payload !== 'object') return [];

  const root = payload as Record<string, unknown>;
  const dataNode = root.data;

  if (Array.isArray(dataNode)) return dataNode;

  if (dataNode && typeof dataNode === 'object') {
    const nested = dataNode as Record<string, unknown>;
    if (Array.isArray(nested.comments)) return nested.comments;
    if (Array.isArray(nested.items)) return nested.items;
    if (Array.isArray(nested.comment)) return nested.comment;
    if (Array.isArray(nested.result)) return nested.result;
    if (nested.comment && typeof nested.comment === 'object') return [nested.comment];
    if (nested.result && typeof nested.result === 'object') return [nested.result];
  }

  if (Array.isArray(root.comments)) return root.comments;
  if (Array.isArray(root.items)) return root.items;
  if (Array.isArray(root.comment)) return root.comment;
  if (Array.isArray(root.result)) return root.result;
  if (root.comment && typeof root.comment === 'object') return [root.comment];
  if (root.result && typeof root.result === 'object') return [root.result];

  return [];
};

const transformComment = (comment: Record<string, unknown>, fallbackIndex: number): PostComment => {
  const author = (comment.author as Record<string, unknown> | undefined) ?? {};
  const rawText =
    (typeof comment.text === 'string' && comment.text) ||
    (typeof comment.content === 'string' && comment.content) ||
    (typeof comment.body === 'string' && comment.body) ||
    '';
  const createdAt = comment.createdAt ?? comment.created_at ?? comment.timestamp ?? null;

  return {
    id: Number(comment.id ?? fallbackIndex + 1),
    authorName: String(
      author.name ?? comment.authorName ?? comment.name ?? comment.userName ?? 'User'
    ),
    authorUsername:
      String(
        author.username ?? comment.username ?? comment.userName ?? comment.userName ?? ''
      ).trim() || undefined,
    authorAvatarUrl:
      (typeof author.avatarUrl === 'string' && author.avatarUrl) ||
      (typeof comment.avatarUrl === 'string' && comment.avatarUrl) ||
      (typeof comment.authorAvatarUrl === 'string' && comment.authorAvatarUrl) ||
      null,
    text: String(rawText),
    timestamp: formatRelativeTime(createdAt ? String(createdAt) : Date.now()),
    createdAt: createdAt ? String(createdAt) : null,
  };
};

export const fetchPostDetails = async (
  postId: number | string,
  fallbackPost?: Partial<TimelinePost>
): Promise<TimelinePost | null> => {
  const normalizedId = String(postId).trim();
  if (!normalizedId) return null;

  const endpointCandidates = [
    `/posts/${encodeURIComponent(normalizedId)}`,
    `/post/${encodeURIComponent(normalizedId)}`,
    `/posts/${encodeURIComponent(normalizedId)}/detail`,
    `/posts/${encodeURIComponent(normalizedId)}/info`,
    `/posts/${encodeURIComponent(normalizedId)}/status`,
  ];

  const likedAliases = [
    'likedByMe',
    'isLiked',
    'isLikedByMe',
    'liked_by_me',
    'is_liked',
    'likedByUser',
    'liked_by_user',
  ];
  const savedAliases = [
    'saved',
    'isSaved',
    'bookmarked',
    'isBookmarked',
    'savedByMe',
    'isSavedByMe',
    'saved_by_me',
    'is_saved',
  ];

  for (const endpoint of endpointCandidates) {
    try {
      const response = await api.get(endpoint);
      const source = extractPostSource(response?.data);
      if (source && typeof source === 'object') {
        const nextPost = transformTimelinePost(
          source as Record<string, unknown>,
          Number(normalizedId)
        );
        const hasLikeField = hasNestedField(source as Record<string, unknown>, likedAliases);
        const hasSavedField = hasNestedField(source as Record<string, unknown>, savedAliases);

        if (fallbackPost) {
          if (!hasLikeField && typeof fallbackPost.likedByMe === 'boolean') {
            nextPost.likedByMe = fallbackPost.likedByMe;
          }
          if (!hasSavedField && typeof fallbackPost.saved === 'boolean') {
            nextPost.saved = fallbackPost.saved;
          }

          const hasSavedCountField = hasNestedField(source as Record<string, unknown>, [
            'savedCount',
            'saves',
            'bookmarkCount',
            'bookmarks',
            'savedByCount',
            'saved_by_count',
          ]);

          if (!hasSavedCountField && typeof fallbackPost.savedCount === 'number') {
            nextPost.savedCount = fallbackPost.savedCount;
          }
        }

        return nextPost;
      }
    } catch {
      // Try the next endpoint candidate when one fails.
    }
  }

  return null;
};

export const fetchPostComments = async (postId: number | string): Promise<PostComment[]> => {
  const normalizedId = String(postId).trim();
  if (!normalizedId) return [];

  const endpointCandidates = [
    `/posts/${encodeURIComponent(normalizedId)}/comments`,
    `/posts/${encodeURIComponent(normalizedId)}/comment`,
    `/post/${encodeURIComponent(normalizedId)}/comments`,
    `/comments?postId=${encodeURIComponent(normalizedId)}`,
    `/comments/${encodeURIComponent(normalizedId)}`,
    `/posts/${encodeURIComponent(normalizedId)}/comments?postId=${encodeURIComponent(normalizedId)}`,
    `/posts/${encodeURIComponent(normalizedId)}/comments?page=1&limit=50`,
  ];

  for (const endpoint of endpointCandidates) {
    try {
      const response = await api.get(endpoint);
      const source = extractCommentsSource(response?.data);

      if (Array.isArray(source) && source.length > 0) {
        return source.map((comment, index) => {
          if (comment && typeof comment === 'object') {
            return transformComment(comment as Record<string, unknown>, index);
          }

          return transformComment({}, index);
        });
      }

      if (source && typeof source === 'object' && !Array.isArray(source)) {
        return [transformComment(source as Record<string, unknown>, 0)];
      }

      if (response?.data && typeof response.data === 'object') {
        const dataNode = response.data as Record<string, unknown>;
        const nested =
          (dataNode.data as unknown) ??
          (dataNode.comments as unknown) ??
          (dataNode.items as unknown) ??
          (dataNode.result as unknown);

        const fallbackComments = extractCommentsSource(nested);
        if (Array.isArray(fallbackComments) && fallbackComments.length > 0) {
          return fallbackComments.map((comment, index) =>
            comment && typeof comment === 'object'
              ? transformComment(comment as Record<string, unknown>, index)
              : transformComment({}, index)
          );
        }
      }
    } catch {
      // Try the next endpoint candidate when one fails.
    }
  }

  return [];
};

export const fetchPostLikes = async (postId: number | string): Promise<SearchUserResult[]> => {
  const normalizedId = String(postId).trim();
  if (!normalizedId) return [];

  const endpointCandidates = [
    `/posts/${encodeURIComponent(normalizedId)}/likes`,
    `/posts/${encodeURIComponent(normalizedId)}/liked`,
    `/post/${encodeURIComponent(normalizedId)}/likes`,
    `/likes?postId=${encodeURIComponent(normalizedId)}`,
    `/users/likes?postId=${encodeURIComponent(normalizedId)}`,
    `/likes/${encodeURIComponent(normalizedId)}`,
  ];

  const followRelationships = getStoredFollowRelationships();

  for (const endpoint of endpointCandidates) {
    try {
      const response = await api.get(endpoint);
      const source = extractCollection(response?.data);

      if (Array.isArray(source) && source.length > 0) {
        return source.map((user) =>
          buildSearchUserResult(user as Record<string, unknown>, followRelationships)
        );
      }

      if (response?.data && typeof response.data === 'object') {
        const dataNode = response.data as Record<string, unknown>;
        const nested =
          (dataNode.data as unknown) ??
          (dataNode.users as unknown) ??
          (dataNode.likes as unknown) ??
          (dataNode.result as unknown);
        const fallbackSource = extractCollection(nested);

        if (Array.isArray(fallbackSource) && fallbackSource.length > 0) {
          return fallbackSource.map((user) =>
            buildSearchUserResult(user as Record<string, unknown>, followRelationships)
          );
        }
      }
    } catch {
      // Try the next endpoint candidate when one fails.
    }
  }

  return [];
};

export const createPostComment = async (
  postId: number | string,
  text: string
): Promise<PostComment | null> => {
  const normalizedId = String(postId).trim();
  const normalizedText = text.trim();
  if (!normalizedId || !normalizedText) return null;

  const endpointCandidates = [
    `/posts/${encodeURIComponent(normalizedId)}/comments`,
    `/posts/${encodeURIComponent(normalizedId)}/comment`,
    `/post/${encodeURIComponent(normalizedId)}/comments`,
    `/comments`,
    `/comment`,
    `/comments?postId=${encodeURIComponent(normalizedId)}`,
  ];

  const payloadCandidates = [
    { text: normalizedText },
    { content: normalizedText },
    { comment: normalizedText },
    { body: normalizedText },
    { message: normalizedText },
    { postId: normalizedId, text: normalizedText },
    { postId: normalizedId, comment: normalizedText },
    { postId: normalizedId, body: normalizedText },
  ];

  for (const endpoint of endpointCandidates) {
    for (const payload of payloadCandidates) {
      try {
        const response = await api.post(endpoint, payload);
        const source = extractCommentsSource(response?.data);

        if (Array.isArray(source) && source.length > 0) {
          const first = source[0];
          if (first && typeof first === 'object') {
            return transformComment(first as Record<string, unknown>, 0);
          }
        }

        if (source && typeof source === 'object' && !Array.isArray(source)) {
          return transformComment(source as Record<string, unknown>, 0);
        }

        if (response?.data && typeof response?.data === 'object') {
          const dataNode = response.data as Record<string, unknown>;
          const nestedComment =
            (dataNode.comment as Record<string, unknown> | undefined) ??
            (dataNode.data as Record<string, unknown> | undefined) ??
            (dataNode.result as Record<string, unknown> | undefined) ??
            null;

          if (nestedComment && typeof nestedComment === 'object') {
            return transformComment(nestedComment, 0);
          }

          if (
            typeof dataNode.text === 'string' ||
            typeof dataNode.content === 'string' ||
            typeof dataNode.body === 'string'
          ) {
            return transformComment(dataNode, 0);
          }
        }
      } catch {
        // Try the next endpoint candidate when one fails.
      }
    }
  }

  return null;
};

export const deletePostComment = async (
  postId: number | string,
  commentId: number | string
): Promise<boolean> => {
  const normalizedPostId = String(postId).trim();
  const normalizedCommentId = String(commentId).trim();
  if (!normalizedPostId || !normalizedCommentId) return false;

  const endpointCandidates = [
    `/posts/${encodeURIComponent(normalizedPostId)}/comments/${encodeURIComponent(
      normalizedCommentId
    )}`,
    `/posts/${encodeURIComponent(normalizedPostId)}/comment/${encodeURIComponent(
      normalizedCommentId
    )}`,
    `/comments/${encodeURIComponent(normalizedCommentId)}`,
  ];

  for (const endpoint of endpointCandidates) {
    try {
      const response = await api.delete(endpoint);
      if (response && response.status >= 200 && response.status < 300) {
        return true;
      }
    } catch {
      // Try the next endpoint candidate when one fails.
    }
  }

  return false;
};

export const fetchMyPosts = async (): Promise<TimelinePost[]> => {
  const endpointCandidates = ['/me/posts', '/posts/me', '/me/posts?page=1&limit=20'];

  for (const endpoint of endpointCandidates) {
    try {
      const response = await api.get(endpoint);
      const source = extractPostsSource(response?.data);

      if (Array.isArray(source) && source.length > 0) {
        return source.map((post: unknown, index: number) => {
          if (post && typeof post === 'object') {
            return transformTimelinePost(post as Record<string, unknown>, index);
          }

          return transformTimelinePost({}, index);
        });
      }
    } catch {
      // Try the next endpoint candidate when one fails.
    }
  }

  return [];
};

const filterTimelinePostsForCurrentUser = (
  posts: TimelinePost[],
  currentUserOverride?: { username?: string | null } | null
): TimelinePost[] => {
  if (typeof window === 'undefined') return posts;

  const currentUser = currentUserOverride ?? getCurrentUser();
  if (!currentUser) return posts;

  const currentUsername = currentUser.username?.trim().toLowerCase();
  const followedUsernames = new Set(
    Object.values(getStoredFollowRelationships())
      .filter((relationship) => relationship.isFollowing)
      .map((relationship) => relationship.username?.trim().toLowerCase())
      .filter((value): value is string => Boolean(value))
  );

  return posts.filter((post) => {
    const username = post.username?.trim().toLowerCase();
    if (!username) return false;
    if (currentUsername && username === currentUsername) return true;
    return followedUsernames.has(username);
  });
};

export const fetchTimelinePosts = async (): Promise<TimelinePost[]> => {
  const endpointCandidates = ['/feed?page=1&limit=20', '/feed', '/posts?page=1&limit=20', '/posts'];

  for (const endpoint of endpointCandidates) {
    try {
      const response = await api.get(endpoint);
      const source = extractPostsSource(response?.data);

      if (Array.isArray(source) && source.length > 0) {
        const transformedPosts = source.map((post: unknown, index: number) => {
          if (post && typeof post === 'object') {
            return transformTimelinePost(post as Record<string, unknown>, index);
          }

          return transformTimelinePost({}, index);
        });

        const currentUser = getCurrentUser();
        if (!currentUser) {
          return transformedPosts;
        }

        return filterTimelinePostsForCurrentUser(transformedPosts, currentUser);
      }
    } catch {
      // Try the next endpoint candidate when one fails.
    }
  }

  return [];
};

export const fetchProfilePostsByUsername = async (username: string): Promise<TimelinePost[]> => {
  const normalizedUsername = username.trim();
  if (!normalizedUsername) return [];

  const endpointCandidates = [
    `/users/${encodeURIComponent(normalizedUsername)}/posts`,
    `/profiles/${encodeURIComponent(normalizedUsername)}/posts`,
  ];

  for (const endpoint of endpointCandidates) {
    try {
      const response = await api.get(endpoint);
      const source = extractPostsSource(response?.data);

      if (Array.isArray(source) && source.length > 0) {
        return source.map((post: unknown, index: number) => {
          if (post && typeof post === 'object') {
            return transformTimelinePost(post as Record<string, unknown>, index);
          }

          return transformTimelinePost({}, index);
        });
      }
    } catch {
      // Try the next candidate.
    }
  }

  return [];
};

export const fetchMySavedPosts = async (): Promise<TimelinePost[]> => {
  const endpointCandidates = ['/me/saved', '/me/saves', '/me/saved?page=1&limit=20'];

  for (const endpoint of endpointCandidates) {
    try {
      const response = await api.get(endpoint);
      const source = extractPostsSource(response?.data);

      if (Array.isArray(source) && source.length > 0) {
        return source.map((post: unknown, index: number) => {
          if (post && typeof post === 'object') {
            return {
              ...transformTimelinePost(post as Record<string, unknown>, index),
              saved: true,
            };
          }

          return { ...transformTimelinePost({}, index), saved: true };
        });
      }
    } catch {
      // Try the next endpoint candidate when one fails.
    }
  }

  return [];
};

export const savePost = async (postId: number | string): Promise<boolean> => {
  const normalizedId = String(postId).trim();
  if (!normalizedId) return false;

  const endpointCandidates = [
    `/posts/${encodeURIComponent(normalizedId)}/save`,
    `/posts/${encodeURIComponent(normalizedId)}/saved`,
    `/posts/${encodeURIComponent(normalizedId)}/bookmark`,
    `/posts/${encodeURIComponent(normalizedId)}/saves`,
    `/me/saved/${encodeURIComponent(normalizedId)}`,
    `/me/saves/${encodeURIComponent(normalizedId)}`,
  ];

  for (const endpoint of endpointCandidates) {
    try {
      const response = await api.post(endpoint);
      if (response && response.status >= 200 && response.status < 300) {
        return true;
      }
    } catch {
      // Try the next endpoint candidate when one fails.
    }
  }

  return false;
};

export const unsavePost = async (postId: number | string): Promise<boolean> => {
  const normalizedId = String(postId).trim();
  if (!normalizedId) return false;

  const deleteEndpointCandidates = [
    `/posts/${encodeURIComponent(normalizedId)}/saved`,
    `/posts/${encodeURIComponent(normalizedId)}/save`,
    `/posts/${encodeURIComponent(normalizedId)}/bookmark`,
    `/posts/${encodeURIComponent(normalizedId)}/saves`,
    `/me/saved/${encodeURIComponent(normalizedId)}`,
    `/me/saves/${encodeURIComponent(normalizedId)}`,
  ];

  for (const endpoint of deleteEndpointCandidates) {
    try {
      const response = await api.delete(endpoint);
      if (response && response.status >= 200 && response.status < 300) {
        return true;
      }
    } catch {
      // Try the next endpoint candidate when one fails.
    }
  }

  const postEndpointCandidates = [
    `/posts/${encodeURIComponent(normalizedId)}/unsave`,
    `/posts/${encodeURIComponent(normalizedId)}/unbookmark`,
    `/posts/${encodeURIComponent(normalizedId)}/unsaves`,
  ];

  for (const endpoint of postEndpointCandidates) {
    try {
      const response = await api.post(endpoint);
      if (response && response.status >= 200 && response.status < 300) {
        return true;
      }
    } catch {
      // Try the next endpoint candidate when one fails.
    }
  }

  return false;
};

export const likePost = async (postId: number | string): Promise<boolean> => {
  const normalizedId = String(postId).trim();
  if (!normalizedId) return false;

  const endpointCandidates = [
    `/posts/${encodeURIComponent(normalizedId)}/like`,
    `/posts/${encodeURIComponent(normalizedId)}/likes`,
    `/posts/${encodeURIComponent(normalizedId)}/liked`,
  ];

  for (const endpoint of endpointCandidates) {
    try {
      const response = await api.post(endpoint);
      if (response && response.status >= 200 && response.status < 300) {
        return true;
      }
    } catch {
      // Try the next endpoint candidate when one fails.
    }
  }

  return false;
};

export const deletePost = async (postId: number | string): Promise<boolean> => {
  const normalizedId = String(postId).trim();
  if (!normalizedId) return false;

  const endpointCandidates = [
    `/posts/${encodeURIComponent(normalizedId)}`,
    `/posts/${encodeURIComponent(normalizedId)}/delete`,
    `/posts/${encodeURIComponent(normalizedId)}/remove`,
    `/post/${encodeURIComponent(normalizedId)}`,
    `/post/${encodeURIComponent(normalizedId)}/delete`,
  ];

  for (const endpoint of endpointCandidates) {
    try {
      const response = await api.delete(endpoint);
      if (response && response.status >= 200 && response.status < 300) {
        return true;
      }
    } catch {
      // Try the next endpoint candidate when one fails.
    }
  }

  return false;
};

export const unlikePost = async (postId: number | string): Promise<boolean> => {
  const normalizedId = String(postId).trim();
  if (!normalizedId) return false;

  const deleteEndpointCandidates = [
    `/posts/${encodeURIComponent(normalizedId)}/like`,
    `/posts/${encodeURIComponent(normalizedId)}/likes`,
    `/posts/${encodeURIComponent(normalizedId)}/liked`,
  ];

  for (const endpoint of deleteEndpointCandidates) {
    try {
      const response = await api.delete(endpoint);
      if (response && response.status >= 200 && response.status < 300) {
        return true;
      }
    } catch {
      // Try the next endpoint candidate when one fails.
    }
  }

  const postEndpointCandidates = [
    `/posts/${encodeURIComponent(normalizedId)}/unlike`,
    `/posts/${encodeURIComponent(normalizedId)}/unliked`,
  ];

  for (const endpoint of postEndpointCandidates) {
    try {
      const response = await api.post(endpoint);
      if (response && response.status >= 200 && response.status < 300) {
        return true;
      }
    } catch {
      // Try the next endpoint candidate when one fails.
    }
  }

  return false;
};

export const fetchProfileLikedPostsByUsername = async (
  username: string
): Promise<TimelinePost[]> => {
  const normalizedUsername = username.trim();
  if (!normalizedUsername) return [];

  const endpointCandidates = [
    `/users/${encodeURIComponent(normalizedUsername)}/likes`,
    `/profiles/${encodeURIComponent(normalizedUsername)}/likes`,
    `/users/${encodeURIComponent(normalizedUsername)}/liked-posts`,
  ];

  for (const endpoint of endpointCandidates) {
    try {
      const response = await api.get(endpoint);
      const source = extractPostsSource(response?.data);

      if (Array.isArray(source) && source.length > 0) {
        return source.map((post: unknown, index: number) => {
          if (post && typeof post === 'object') {
            return transformTimelinePost(post as Record<string, unknown>, index);
          }

          return transformTimelinePost({}, index);
        });
      }
    } catch {
      // Try the next candidate.
    }
  }

  return [];
};
