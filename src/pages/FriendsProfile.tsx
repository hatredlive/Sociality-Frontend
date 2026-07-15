import { useEffect, useMemo, useRef, useState, type MouseEvent as ReactMouseEvent } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Search } from 'lucide-react';
import LogoSocialityDesktop from '../assets/Design System/LogoSociality-Desktop.png';
import SearchMobile from '../assets/Design System/SearchMobile.png';
import CloseIcon from '../assets/Design System/CloseIcon.png';
import JohnDoe3Avatar from '../assets/Design System/JohnDoe3.jpg';
import HomeIcon from '../assets/Design System/HomeIcon.png';
import HomeIconActive from '../assets/Design System/HomeIcon_Active.png';
import ProfileIcon from '../assets/Design System/ProfileIcon.png';
import ProfileIconActive from '../assets/Design System/ProfileIcon_Active.png';
import GalleryIcon from '../assets/Design System/GalleryIcon.png';
import GalleryIconActive from '../assets/Design System/GalleryIcon_Active.png';
import LikedIcon from '../assets/Design System/LikedIcon.png';
import LikedIconActive from '../assets/Design System/LikedIcon_Active.png';
import FollowingIcon from '../assets/Design System/FollowingIcon.png';
import ShareIcon from '../assets/Design System/ShareIcon.png';
import {
  clearSession,
  fetchProfileLikedPostsByUsername,
  fetchProfilePostsByUsername,
  fetchMySavedPosts,
  fetchPostDetails,
  followUser,
  getCurrentUser,
  getFollowRelationship,
  getUserProfileByUsername,
  savePost,
  searchUsers,
  syncFollowStateFromServer,
  type SearchUserResult,
  type TimelinePost,
  unsavePost,
} from '../services/socialApi';
import PostDetailModal from '../components/PostDetailModal';

type FriendProfileLocationState = {
  profileUser?: SearchUserResult;
};

type TabKey = 'posts' | 'liked';

const FriendsProfile = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { username } = useParams();
  const locationState = location.state as FriendProfileLocationState | undefined;
  const currentUser = getCurrentUser();
  const isLoggedIn = Boolean(currentUser);

  const [loadedProfileUser, setLoadedProfileUser] = useState<SearchUserResult | null>(
    locationState?.profileUser ?? null
  );
  const [followOverrides, setFollowOverrides] = useState<Record<string, boolean>>({});
  const profileUser = loadedProfileUser ?? locationState?.profileUser ?? null;
  const profileKey = profileUser?.username ?? '';
  const persistedFollowState = getFollowRelationship(profileKey);
  const isFollowing =
    followOverrides[profileKey] ??
    profileUser?.isFollowedByMe ??
    persistedFollowState?.isFollowing ??
    false;
  const [activeTab, setActiveTab] = useState<TabKey>('posts');
  const [loading, setLoading] = useState(Boolean(username) && !locationState?.profileUser);
  const [profilePosts, setProfilePosts] = useState<TimelinePost[]>([]);
  const [likedPosts, setLikedPosts] = useState<TimelinePost[]>([]);
  const [savedIds, setSavedIds] = useState<Set<number>>(new Set());
  const [postsLoading, setPostsLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [isMobileSearchOpen, setIsMobileSearchOpen] = useState(false);
  const [animatedStat, setAnimatedStat] = useState<'followers' | null>(null);
  const [displayFollowers, setDisplayFollowers] = useState(
    locationState?.profileUser?.followersCount ?? 0
  );
  const activeProfileUsername = profileUser?.username || username || '';
  const currentUserName = profileUser?.name || 'Friend';
  const currentUsername = profileUser?.username || username || 'friend';
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
  const [searchResults, setSearchResults] = useState<SearchUserResult[]>([]);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isSearching, setIsSearching] = useState(false);
  const [activePost, setActivePost] = useState<TimelinePost | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [isBottomNavVisible, setIsBottomNavVisible] = useState(true);
  const [isSharePopoverOpen, setIsSharePopoverOpen] = useState(false);
  const [shareFeedback, setShareFeedback] = useState<string | null>(null);
  const lastScrollYRef = useRef(0);
  const pendingSaveRequestsRef = useRef<Record<number, boolean>>({});
  const shareButtonRef = useRef<HTMLButtonElement | null>(null);
  const sharePopoverRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!currentUser) {
      navigate('/timeline');
      return;
    }
  }, [currentUser, navigate]);

  useEffect(() => {
    const handleScroll = () => {
      const currentScrollY = window.scrollY;
      const isScrollingDown = currentScrollY > lastScrollYRef.current;
      const shouldShow = !isScrollingDown || currentScrollY <= 24;

      if (shouldShow !== isBottomNavVisible) {
        setIsBottomNavVisible(shouldShow);
      }

      lastScrollYRef.current = currentScrollY;
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [isBottomNavVisible]);

  const getShareUrl = () => {
    if (typeof window === 'undefined') {
      return '';
    }

    return window.location.href;
  };

  const copyTextToClipboard = async (text: string) => {
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      try {
        await navigator.clipboard.writeText(text);
        return true;
      } catch {
        // fall back below
      }
    }

    if (typeof document !== 'undefined') {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.setAttribute('readonly', '');
      textarea.style.position = 'fixed';
      textarea.style.left = '-9999px';
      document.body.appendChild(textarea);
      textarea.select();

      try {
        const didCopy = document.execCommand('copy');
        return Boolean(didCopy);
      } catch {
        return false;
      } finally {
        document.body.removeChild(textarea);
      }
    }

    return false;
  };

  const handleCopyProfileLink = async (event?: ReactMouseEvent<HTMLButtonElement>) => {
    event?.stopPropagation();

    const shareUrl = getShareUrl();

    if (!shareUrl) {
      return;
    }

    const didCopy = await copyTextToClipboard(shareUrl);
    setShareFeedback(didCopy ? 'Link copied' : 'Copy failed');
  };

  const handleShareProfile = async (event?: ReactMouseEvent<HTMLButtonElement>) => {
    event?.stopPropagation();

    const shareUrl = getShareUrl();

    if (!shareUrl) {
      return;
    }

    if (typeof navigator !== 'undefined' && 'share' in navigator) {
      try {
        await navigator.share({
          title: 'NexConnect',
          text: currentUserName
            ? `Check ${currentUserName} on NexConnect`
            : 'Check this profile on NexConnect',
          url: shareUrl,
        });
        setShareFeedback('Shared');
      } catch {
        const didCopy = await copyTextToClipboard(shareUrl);
        setShareFeedback(didCopy ? 'Link copied' : 'Copy failed');
      }
    } else {
      const didCopy = await copyTextToClipboard(shareUrl);
      setShareFeedback(didCopy ? 'Link copied' : 'Copy failed');
    }
  };

  const toggleSharePopover = () => {
    setIsSharePopoverOpen((current) => !current);
    setShareFeedback(null);
  };

  useEffect(() => {
    if (!isSharePopoverOpen) {
      return;
    }

    const handleOutsideClick = (event: MouseEvent) => {
      const target = event.target as Node;
      if (sharePopoverRef.current?.contains(target) || shareButtonRef.current?.contains(target)) {
        return;
      }

      setIsSharePopoverOpen(false);
      setShareFeedback(null);
    };

    document.addEventListener('mousedown', handleOutsideClick);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
    };
  }, [isSharePopoverOpen]);

  useEffect(() => {
    if (!shareFeedback) {
      return;
    }

    const timeoutId = window.setTimeout(() => setShareFeedback(null), 1800);
    return () => window.clearTimeout(timeoutId);
  }, [shareFeedback]);

  useEffect(() => {
    if (!username) {
      return;
    }

    let isActive = true;

    const loadProfileUser = async () => {
      setLoading(true);
      try {
        const matchedUser = await getUserProfileByUsername(username);
        if (isActive && matchedUser) {
          setLoadedProfileUser(matchedUser);
          setDisplayFollowers(matchedUser.followersCount ?? 0);
        }

        if (isActive) {
          const syncedProfile = await syncFollowStateFromServer(username, matchedUser ?? undefined);
          if (isActive && syncedProfile) {
            setLoadedProfileUser((previous) => previous ?? syncedProfile);
            setDisplayFollowers(syncedProfile.followersCount ?? 0);
          }
        }
      } finally {
        if (isActive) {
          setLoading(false);
        }
      }
    };

    void loadProfileUser();

    return () => {
      isActive = false;
    };
  }, [username]);

  useEffect(() => {
    const loadProfileContent = async () => {
      if (!activeProfileUsername) {
        setProfilePosts([]);
        setLikedPosts([]);
        return;
      }
      setPostsLoading(true);
      try {
        const [posts, liked] = await Promise.all([
          fetchProfilePostsByUsername(activeProfileUsername),
          fetchProfileLikedPostsByUsername(activeProfileUsername),
        ]);

        setProfilePosts(posts);
        setLikedPosts(liked);
        try {
          const mySaved = await fetchMySavedPosts();
          setSavedIds(new Set(mySaved.map((p: TimelinePost) => p.id)));
        } catch {
          // ignore
        }
      } finally {
        setPostsLoading(false);
      }
    };

    void loadProfileContent();

    const handlePostSavedEvent = (event: Event) => {
      try {
        const detail = (event as CustomEvent).detail as {
          postId?: number;
          saved?: boolean;
          post?: TimelinePost;
        };
        if (!detail || typeof detail.postId === 'undefined') return;

        const nextSaved = Boolean(detail.saved);
        setProfilePosts((previous) =>
          previous.map((post) => (post.id === detail.postId ? { ...post, saved: nextSaved } : post))
        );
        setLikedPosts((previous) =>
          previous.map((post) => (post.id === detail.postId ? { ...post, saved: nextSaved } : post))
        );
        setSavedIds((previous) => {
          const next = new Set(previous);
          if (nextSaved) next.add(detail.postId as number);
          else next.delete(detail.postId as number);
          return next;
        });
        setActivePost((previous) =>
          previous && previous.id === detail.postId ? { ...previous, saved: nextSaved } : previous
        );
      } catch {
        // ignore
      }
    };

    const handlePostLikedEvent = (event: Event) => {
      try {
        const detail = (event as CustomEvent).detail as {
          postId?: number;
          likedByMe?: boolean;
          likeCount?: number;
        };
        if (!detail || typeof detail.postId === 'undefined') return;

        setProfilePosts((previous) =>
          previous.map((post) =>
            post.id === detail.postId
              ? {
                  ...post,
                  likedByMe: Boolean(detail.likedByMe),
                  likeCount:
                    typeof detail.likeCount === 'number' ? detail.likeCount : post.likeCount,
                }
              : post
          )
        );
        setLikedPosts((previous) =>
          previous.map((post) =>
            post.id === detail.postId
              ? {
                  ...post,
                  likedByMe: Boolean(detail.likedByMe),
                  likeCount:
                    typeof detail.likeCount === 'number' ? detail.likeCount : post.likeCount,
                }
              : post
          )
        );
        setActivePost((previous) =>
          previous && previous.id === detail.postId
            ? {
                ...previous,
                likedByMe: Boolean(detail.likedByMe),
                likeCount:
                  typeof detail.likeCount === 'number' ? detail.likeCount : previous.likeCount,
              }
            : previous
        );
      } catch {
        // ignore
      }
    };

    const handlePostDeletedEvent = (event: Event) => {
      try {
        const detail = (event as CustomEvent).detail as { postId?: number };
        if (typeof detail?.postId !== 'number') return;

        setProfilePosts((previous) => previous.filter((post) => post.id !== detail.postId));
        setLikedPosts((previous) => previous.filter((post) => post.id !== detail.postId));
        setActivePost((previous) => (previous && previous.id === detail.postId ? null : previous));
      } catch {
        // ignore
      }
    };

    const handleGlobalToast = (event: Event) => {
      try {
        const detail = (event as CustomEvent).detail as { message?: string };
        if (detail?.message) {
          setToastMessage(detail.message);
        }
      } catch {
        // ignore
      }
    };

    window.addEventListener('sociality-post-saved', handlePostSavedEvent as EventListener);
    window.addEventListener('sociality-post-liked', handlePostLikedEvent as EventListener);
    window.addEventListener('sociality-post-deleted', handlePostDeletedEvent as EventListener);
    window.addEventListener('sociality-toast', handleGlobalToast as EventListener);

    return () => {
      window.removeEventListener('sociality-post-saved', handlePostSavedEvent as EventListener);
      window.removeEventListener('sociality-post-liked', handlePostLikedEvent as EventListener);
      window.removeEventListener('sociality-post-deleted', handlePostDeletedEvent as EventListener);
      window.removeEventListener('sociality-toast', handleGlobalToast as EventListener);
    };
  }, [activeProfileUsername]);

  useEffect(() => {
    if (!toastMessage) return;

    const timeoutId = window.setTimeout(() => setToastMessage(null), 2200);
    return () => window.clearTimeout(timeoutId);
  }, [toastMessage]);

  useEffect(() => {
    if (!searchQuery.trim()) {
      const timeoutId = window.setTimeout(() => {
        setSearchResults([]);
        setIsSearchOpen(false);
      }, 0);
      return () => window.clearTimeout(timeoutId);
    }

    const timeoutId = window.setTimeout(async () => {
      setIsSearching(true);
      try {
        const users = await searchUsers(searchQuery);
        setSearchResults(users.slice(0, 5));
        setIsSearchOpen(true);
      } finally {
        setIsSearching(false);
      }
    }, 250);

    return () => window.clearTimeout(timeoutId);
  }, [searchQuery]);

  const profileNavActive = location.pathname === '/profile';

  const openPostModal = (post: TimelinePost) => {
    const profilePost = profilePosts.find((p) => p.id === post.id);
    const likedPost = likedPosts.find((p) => p.id === post.id);
    const sourcePost = {
      ...post,
      ...(profilePost ?? {}),
      ...(likedPost ?? {}),
    };

    const mergedLikedByMe = (() => {
      try {
        const raw = localStorage.getItem('sociality_likes');
        const map = raw ? JSON.parse(raw) : {};
        if (map && map[post.id]) return true;
      } catch {
        // ignore
      }

      return Boolean(post.likedByMe || profilePost?.likedByMe || likedPost?.likedByMe);
    })();
    const mergedSaved = Boolean(
      post.saved || profilePost?.saved || likedPost?.saved || savedIds.has(post.id)
    );
    const mergedLikeCount = Math.max(
      post.likeCount,
      profilePost?.likeCount ?? 0,
      likedPost?.likeCount ?? 0
    );
    const mergedCommentCount = Math.max(
      post.commentCount,
      profilePost?.commentCount ?? 0,
      likedPost?.commentCount ?? 0
    );
    const mergedShareCount = Math.max(
      post.shareCount,
      profilePost?.shareCount ?? 0,
      likedPost?.shareCount ?? 0
    );
    const mergedSavedCount = Math.max(
      post.savedCount,
      profilePost?.savedCount ?? 0,
      likedPost?.savedCount ?? 0
    );

    setActivePost({
      ...sourcePost,
      saved: mergedSaved,
      likedByMe: mergedLikedByMe,
      likeCount: mergedLikeCount,
      commentCount: mergedCommentCount,
      shareCount: mergedShareCount,
      savedCount: mergedSavedCount,
    });
    setIsModalOpen(true);

    // Background refresh: if merged liked state is false but saved/liked data may be incomplete,
    // fetch details and update modal if authoritative response shows likedByMe or saved.
    (async () => {
      try {
        if (!mergedLikedByMe || !mergedSaved) {
          const fetched = await fetchPostDetails(post.id, profilePost ?? likedPost ?? undefined);
          if (fetched) {
            const next = { ...sourcePost, ...fetched } as TimelinePost;
            setActivePost(next);
            setProfilePosts((previous) =>
              previous.map((p) => (p.id === next.id ? { ...p, ...next } : p))
            );
            setLikedPosts((previous) =>
              previous.map((p) => (p.id === next.id ? { ...p, ...next } : p))
            );
            if (next.saved) {
              setSavedIds((previous) => new Set(previous).add(next.id));
            }
          }
        }
      } catch {
        // ignore
      }
    })();
  };

  const closePostModal = () => {
    setIsModalOpen(false);
    setActivePost(null);
  };

  const handleUpdatePost = (updatedPost: TimelinePost) => {
    setActivePost(updatedPost);
    setProfilePosts((previous) =>
      previous.map((existing) => (existing.id === updatedPost.id ? updatedPost : existing))
    );
    setLikedPosts((previous) =>
      previous.map((existing) => (existing.id === updatedPost.id ? updatedPost : existing))
    );
  };

  const handleToggleSave = async (postId: number, postData?: TimelinePost) => {
    const currentPost =
      activePost ||
      profilePosts.find((post) => post.id === postId) ||
      likedPosts.find((post) => post.id === postId) ||
      postData;

    if (!currentPost) return;

    const nextSaved = !currentPost.saved;
    const previousProfilePosts = profilePosts;
    const previousLikedPosts = likedPosts;
    const previousActivePost = activePost;

    setProfilePosts((previous) =>
      previous.map((post) => (post.id !== postId ? post : { ...post, saved: nextSaved }))
    );
    setLikedPosts((previous) =>
      previous.map((post) => (post.id !== postId ? post : { ...post, saved: nextSaved }))
    );
    setActivePost((previous) =>
      previous && previous.id === postId ? { ...previous, saved: nextSaved } : previous
    );

    pendingSaveRequestsRef.current[postId] = nextSaved;

    const rollback = () => {
      setProfilePosts(previousProfilePosts);
      setLikedPosts(previousLikedPosts);
      setActivePost(previousActivePost);
    };

    try {
      const success = nextSaved ? await savePost(postId) : await unsavePost(postId);
      const last = pendingSaveRequestsRef.current[postId];
      if (last !== nextSaved) return;
      delete pendingSaveRequestsRef.current[postId];
      if (!success) {
        rollback();
      }
    } catch {
      const last = pendingSaveRequestsRef.current[postId];
      if (last !== nextSaved) return;
      delete pendingSaveRequestsRef.current[postId];
      rollback();
    }
  };

  const handleUserMenuAction = (action: 'profile' | 'logout') => {
    setIsUserMenuOpen(false);

    if (action === 'logout') {
      clearSession();
      navigate('/login');
      return;
    }

    navigate('/profile');
  };

  const profileStats = useMemo(
    () => ({
      postsCount: profileUser?.postsCount ?? 0,
      followersCount: displayFollowers,
      followingCount: profileUser?.followingCount ?? 0,
      likesCount: profileUser?.likesCount ?? 0,
    }),
    [
      displayFollowers,
      profileUser?.postsCount,
      profileUser?.followingCount,
      profileUser?.likesCount,
    ]
  );
  const visiblePosts = activeTab === 'posts' ? profilePosts : likedPosts;

  const handleOpenProfile = (user: SearchUserResult) => {
    setSearchQuery(user.username);
    setIsSearchOpen(false);
    navigate(`/profile/${user.username}`, { state: { profileUser: user } });
  };

  const handleFollowToggle = async () => {
    if (!profileUser) return;

    const nextState = !isFollowing;
    setFollowOverrides((previous) => ({ ...previous, [profileUser.username]: nextState }));
    setAnimatedStat('followers');
    window.setTimeout(() => setAnimatedStat(null), 420);

    const nextFollowers = Math.max(0, profileStats.followersCount + (nextState ? 1 : -1));

    const startValue = displayFollowers;
    const endValue = nextFollowers;
    let frame = 0;
    const totalFrames = 10;

    const animate = () => {
      frame += 1;
      const progress = frame / totalFrames;
      const currentValue = Math.round(startValue + (endValue - startValue) * progress);
      setDisplayFollowers(currentValue);

      if (frame < totalFrames) {
        window.requestAnimationFrame(animate);
      }
    };

    window.requestAnimationFrame(animate);

    setLoadedProfileUser((previous) => {
      if (!previous && !profileUser) return previous;
      const sourceProfile = previous ?? profileUser;
      return {
        ...sourceProfile,
        isFollowedByMe: nextState,
        followersCount: Math.max(0, (sourceProfile.followersCount ?? 0) + (nextState ? 1 : -1)),
      };
    });

    await followUser(profileUser, nextState);
    const syncedProfile = await syncFollowStateFromServer(profileUser.username, profileUser);
    if (syncedProfile) {
      setLoadedProfileUser(syncedProfile);
    }
  };

  return (
    <div className="min-h-screen bg-black text-white">
      <style>{`
        @keyframes profileStatPulse {
          0% { transform: translateY(6px); opacity: 0.3; }
          50% { transform: translateY(-2px); opacity: 1; }
          100% { transform: translateY(0); opacity: 1; }
        }
      `}</style>
      <header className="sticky top-0 z-20 border-b border-[#181D27] bg-black/95 backdrop-blur">
        <div className="mx-auto flex h-[64px] w-full max-w-[1440px] items-center justify-between gap-[24px] px-4 sm:h-[80px] sm:gap-[124px] sm:px-[120px]">
          <div className="hidden sm:flex items-center gap-[11px]">
            <img
              src={LogoSocialityDesktop}
              alt="Sociality logo"
              className="h-[36px] w-[137px] object-contain"
            />
          </div>

          <div className="relative flex w-full items-center justify-between gap-[12px] sm:hidden">
            {!isMobileSearchOpen ? (
              <>
                <button
                  type="button"
                  onClick={() => navigate('/timeline')}
                  className="flex items-center gap-[12px] text-[#FDFDFD] transition hover:text-[#7F51F9]"
                  style={{
                    fontFamily: 'SF Pro, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
                    fontStyle: 'normal',
                    fontWeight: 700,
                    fontSize: '20px',
                    lineHeight: '30px',
                    letterSpacing: '-0.02em',
                  }}
                >
                  <ArrowLeft className="h-[24px] w-[24px]" strokeWidth={2.2} />
                  {activeProfileUsername || 'Profile'}
                </button>
                <img
                  src={currentUser?.avatarUrl || JohnDoe3Avatar}
                  alt={currentUser?.name || 'John Doe'}
                  className="h-[40px] w-[40px] rounded-full object-cover"
                />
              </>
            ) : (
              <div className="flex w-full items-center gap-3">
                <div className="flex min-w-0 flex-1 items-center rounded-full bg-[#0A0D12] px-[12px] py-[10px]">
                  <img src={SearchMobile} alt="Search" className="h-[20px] w-[20px]" />
                  <input
                    value={searchQuery}
                    onChange={(event) => setSearchQuery(event.target.value)}
                    onFocus={() => setIsSearchOpen(Boolean(searchQuery.trim()))}
                    onBlur={() => window.setTimeout(() => setIsSearchOpen(false), 120)}
                    placeholder="Search"
                    className="ml-3 min-w-0 flex-1 bg-transparent text-[14px] text-[#FDFDFD] outline-none placeholder:text-[#535862]"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setIsMobileSearchOpen(false);
                    setIsSearchOpen(false);
                  }}
                  className="flex h-[40px] w-[40px] items-center justify-center rounded-full"
                  aria-label="Close search"
                >
                  <img src={CloseIcon} alt="Close" className="h-[20px] w-[20px]" />
                </button>
              </div>
            )}
          </div>

          <div className="relative hidden sm:block w-full max-w-[491px] min-w-0">
            <div className="flex h-[40px] min-w-0 items-center rounded-full border border-[#181D27] bg-[#0A0D12] px-[12px] py-[8px] sm:h-[48px] sm:px-[16px]">
              <Search className="mr-[6px] h-[20px] w-[20px] text-[#717680]" />
              <input
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                onFocus={() => setIsSearchOpen(Boolean(searchQuery.trim()))}
                onBlur={() => window.setTimeout(() => setIsSearchOpen(false), 120)}
                placeholder="Search"
                className="w-full min-w-0 bg-transparent text-[14px] leading-[28px] tracking-[-0.02em] text-[#FDFDFD] outline-none placeholder:text-[#535862]"
              />
            </div>

            {isSearchOpen && (
              <div className="absolute left-0 top-[56px] z-30 box-border flex min-h-[195px] w-full flex-col items-start rounded-[20px] border border-[#181D27] bg-[#0A0D12] p-[20px] shadow-[0_20px_60px_rgba(0,0,0,0.45)] sm:w-[491px]">
                <div className="flex w-full flex-col items-start justify-center gap-[4px]">
                  {isSearching ? (
                    <div className="flex min-h-[155px] w-full flex-col items-center justify-center text-center">
                      <p className="text-[16px] font-[700] leading-[30px] tracking-[-0.02em] text-[#FDFDFD]">
                        Searching...
                      </p>
                      <p className="text-[14px] leading-[28px] tracking-[-0.02em] text-[#A4A7AE]">
                        Please wait a moment.
                      </p>
                    </div>
                  ) : searchResults.length > 0 ? (
                    <div className="flex w-full flex-col gap-[8px]">
                      {searchResults.map((result) => (
                        <button
                          key={result.id}
                          type="button"
                          className="flex w-full items-center gap-3 rounded-[12px] px-2 py-2 text-left transition hover:bg-[#111827]"
                          onMouseDown={(event) => event.preventDefault()}
                          onClick={() => handleOpenProfile(result)}
                        >
                          <div className="flex h-[48px] w-[48px] items-center justify-center rounded-full bg-gradient-to-br from-[#6936F2] to-[#B41759] text-sm font-semibold text-white">
                            {result.avatarUrl ? (
                              <img
                                src={result.avatarUrl}
                                alt={result.name}
                                className="h-[48px] w-[48px] rounded-full object-cover"
                              />
                            ) : (
                              result.name.charAt(0).toUpperCase()
                            )}
                          </div>
                          <div className="flex min-w-0 flex-col">
                            <span className="text-[14px] font-[700] leading-[28px] tracking-[-0.01em] text-[#FDFDFD]">
                              {result.name}
                            </span>
                            <span className="text-[14px] leading-[28px] tracking-[-0.02em] text-[#A4A7AE]">
                              @{result.username}
                            </span>
                          </div>
                        </button>
                      ))}
                    </div>
                  ) : (
                    <div className="flex min-h-[155px] w-full flex-col items-center justify-center text-center">
                      <p className="text-[16px] font-[700] leading-[30px] tracking-[-0.02em] text-[#FDFDFD]">
                        No results found
                      </p>
                      <p className="text-[14px] leading-[28px] tracking-[-0.02em] text-[#A4A7AE]">
                        Change your keyword
                      </p>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          {isLoggedIn ? (
            <div
              className="relative hidden sm:block"
              onBlur={() => window.setTimeout(() => setIsUserMenuOpen(false), 120)}
            >
              <button
                type="button"
                onClick={() => setIsUserMenuOpen((value) => !value)}
                className="flex items-center gap-[13px] rounded-full px-2 py-1 transition hover:bg-[#0A0D12]"
              >
                <img
                  src={currentUser?.avatarUrl || JohnDoe3Avatar}
                  alt={currentUser?.name || 'John Doe'}
                  className="h-[48px] w-[48px] rounded-full object-cover"
                />
                <span className="hidden sm:block max-w-[140px] whitespace-nowrap text-left text-[16px] font-[700] leading-[30px] tracking-[-0.02em] text-[#FDFDFD]">
                  {currentUser?.name || 'John Doe'}
                </span>
              </button>

              <div
                className={`absolute right-0 top-[60px] z-40 min-w-[180px] rounded-[16px] border border-[#181D27] bg-[#0A0D12] p-[8px] shadow-[0_20px_60px_rgba(0,0,0,0.45)] transition-all duration-200 ${
                  isUserMenuOpen
                    ? 'pointer-events-auto translate-y-0 opacity-100'
                    : 'pointer-events-none -translate-y-2 opacity-0'
                }`}
              >
                <button
                  type="button"
                  onClick={() => handleUserMenuAction('profile')}
                  className="flex w-full items-center rounded-[12px] px-[12px] py-[10px] text-left text-[14px] font-[600] text-[#FDFDFD] transition hover:bg-[#111827]"
                >
                  Edit Profile
                </button>
                <button
                  type="button"
                  onClick={() => handleUserMenuAction('logout')}
                  className="mt-[4px] flex w-full items-center rounded-[12px] px-[12px] py-[10px] text-left text-[14px] font-[600] text-[#B41759] transition hover:bg-[#111827]"
                >
                  Logout
                </button>
              </div>
            </div>
          ) : (
            <div className="flex items-center gap-[12px]">
              <button
                type="button"
                onClick={() => navigate('/login')}
                className="flex h-[44px] items-center justify-center rounded-full border border-[#181D27] bg-transparent px-[16px] text-[16px] font-[700] leading-[30px] tracking-[-0.02em] text-[#FDFDFD] transition hover:bg-[#0A0D12]"
              >
                Log in
              </button>
              <button
                type="button"
                onClick={() => navigate('/register')}
                className="flex h-[44px] items-center justify-center rounded-full bg-[#6936F2] px-[16px] text-[16px] font-[700] leading-[30px] tracking-[-0.02em] text-[#FDFDFD] transition hover:bg-[#7F51F9]"
              >
                Sign up
              </button>
            </div>
          )}
        </div>

        {toastMessage && (
          <div
            className="absolute left-1/2 top-[calc(100%+12px)] z-50 flex h-[40px] w-[353px] max-w-[calc(100%-24px)] -translate-x-1/2 items-center justify-center gap-[8px] rounded-[8px] bg-[#079455] px-[12px] py-[8px] text-white shadow-[0_12px_30px_rgba(0,0,0,0.35)] sm:hidden"
            style={{ animation: 'profileToastIn 0.25s ease-out' }}
          >
            <span className="ml-[8px] h-[28px] flex-1 text-left text-[14px] font-[590] leading-[28px] tracking-[-0.02em] text-white">
              {toastMessage}
            </span>
            <button
              type="button"
              onClick={() => setToastMessage(null)}
              className="flex h-[20px] w-[20px] shrink-0 items-center justify-center text-[16px] leading-none text-white"
              aria-label="Close notification"
            >
              ×
            </button>
          </div>
        )}
      </header>

      <main className="mx-auto flex min-h-[calc(100vh-80px)] max-w-[1440px] flex-col items-center justify-start px-6 pb-[140px] pt-[40px] lg:px-10">
        <section className="flex w-full max-w-[812px] flex-col items-start gap-[24px]">
          <div className="flex w-full flex-col gap-[12px] bg-black px-[4px] py-[8px] sm:flex-row sm:items-center sm:justify-between sm:gap-[20px]">
            <div className="flex items-center gap-[20px]">
              <div className="flex h-[64px] w-[64px] shrink-0 items-center justify-center overflow-hidden rounded-full bg-gradient-to-br from-[#6936F2] to-[#B41759] text-[20px] font-[700] text-[#FDFDFD]">
                {profileUser?.avatarUrl ? (
                  <img
                    src={profileUser.avatarUrl}
                    alt={profileUser.name}
                    className="h-[64px] w-[64px] rounded-full object-cover"
                  />
                ) : (
                  <img
                    src={JohnDoe3Avatar}
                    alt="John Doe"
                    className="h-[64px] w-[64px] rounded-full object-cover"
                  />
                )}
              </div>
              <div className="flex min-w-0 max-w-[420px] flex-col items-start justify-center gap-[2px]">
                <h2 className="text-[16px] font-[700] leading-[30px] tracking-[-0.02em] text-[#FDFDFD]">
                  {loading ? 'Loading profile...' : currentUserName}
                </h2>
                <p className="text-[16px] font-[400] leading-[30px] tracking-[-0.02em] text-[#FDFDFD]">
                  @{currentUsername}
                </p>
                {profileUser?.bio ? (
                  <p className="max-w-[420px] text-[14px] font-[400] leading-[22px] tracking-[-0.02em] text-[#A4A7AE]">
                    {profileUser.bio}
                  </p>
                ) : null}
              </div>
            </div>

            <div className="flex w-full items-center gap-[12px] sm:w-auto">
              <button
                type="button"
                onClick={handleFollowToggle}
                className={`flex h-[48px] flex-1 items-center justify-center gap-[8px] rounded-full border border-[#181D27] px-[16px] text-[16px] font-[700] leading-[30px] tracking-[-0.02em] transition sm:min-w-[135px] sm:flex-none ${
                  isFollowing
                    ? 'bg-transparent text-[#FDFDFD] hover:bg-[#0A0D12]'
                    : 'bg-[#6936F2] text-[#FDFDFD] hover:bg-[#7F51F9]'
                }`}
              >
                {isFollowing ? (
                  <>
                    <img src={FollowingIcon} alt="Following" className="h-[20px] w-[20px]" />
                    <span>Following</span>
                  </>
                ) : (
                  <span>Follow</span>
                )}
              </button>

              <div className="relative overflow-visible" data-share-popover>
                <button
                  ref={shareButtonRef}
                  type="button"
                  onClick={toggleSharePopover}
                  aria-expanded={isSharePopoverOpen}
                  className="group/share flex h-[48px] w-[48px] shrink-0 items-center justify-center rounded-full border border-[#181D27] bg-transparent transition hover:bg-[#0A0D12]"
                >
                  <img
                    src={ShareIcon}
                    alt="Share"
                    className="h-[20px] w-[20px] transition-all duration-200 group-hover/share:scale-[1.06] group-hover/share:drop-shadow-[0_0_14px_rgba(125,211,252,0.7)]"
                  />
                </button>

                {isSharePopoverOpen ? (
                  <div className="absolute bottom-full left-[-96px] z-[80] min-w-[160px] rounded-[16px] border border-[#181D27] bg-[#0A0D12] p-[8px] shadow-[0_20px_50px_rgba(0,0,0,0.45)] sm:bottom-auto sm:left-0 sm:top-[calc(100%+8px)]">
                    <button
                      type="button"
                      onClick={(event) => {
                        void handleCopyProfileLink(event);
                      }}
                      className="flex w-full items-center rounded-[10px] px-[10px] py-[8px] text-left text-[14px] font-[500] leading-[20px] text-[#FDFDFD] transition hover:text-[#7F51F9]"
                    >
                      Copy link
                    </button>
                    <button
                      type="button"
                      onClick={(event) => {
                        void handleShareProfile(event);
                      }}
                      className="mt-[4px] flex w-full items-center rounded-[10px] px-[10px] py-[8px] text-left text-[14px] font-[500] leading-[20px] text-[#FDFDFD] transition hover:text-[#7F51F9]"
                    >
                      Share
                    </button>
                    {shareFeedback ? (
                      <p className="mt-[6px] px-[10px] text-[12px] font-[500] text-[#7DD3FC]">
                        {shareFeedback}
                      </p>
                    ) : null}
                  </div>
                ) : null}
              </div>
            </div>
          </div>

          {toastMessage && (
            <div className="relative z-50 mx-[12px] mb-[12px] flex h-[40px] w-auto items-center justify-center gap-[8px] rounded-[8px] bg-[#079455] px-[12px] py-[8px] sm:hidden">
              <span className="h-[28px] flex-1 text-center text-[14px] font-[590] leading-[28px] tracking-[-0.02em] text-white">
                {toastMessage}
              </span>
              <button
                type="button"
                onClick={() => setToastMessage(null)}
                className="flex h-[16px] w-[16px] shrink-0 items-center justify-center border-[1.333px] border-white text-[12px] leading-none text-white"
                aria-label="Close notification"
              >
                ×
              </button>
            </div>
          )}

          <div className="flex w-full flex-col bg-black px-[4px] py-[8px]">
            <div className="mb-[16px] flex items-center justify-between gap-[12px] bg-transparent px-[4px] py-[4px]">
              <div className="flex flex-1 flex-col items-center">
                <span className="text-[20px] font-[700] leading-[34px] tracking-[-0.02em] text-[#FDFDFD]">
                  {profileStats.postsCount}
                </span>
                <span className="text-[14px] font-[400] leading-[24px] tracking-[-0.02em] text-[#A4A7AE]">
                  Post
                </span>
              </div>
              <div className="flex flex-1 flex-col items-center">
                <span
                  className="text-[20px] font-[700] leading-[34px] tracking-[-0.02em] text-[#FDFDFD]"
                  style={
                    animatedStat === 'followers'
                      ? { animation: 'profileStatPulse 0.42s ease-out' }
                      : undefined
                  }
                >
                  {displayFollowers}
                </span>
                <span className="text-[14px] font-[400] leading-[24px] tracking-[-0.02em] text-[#A4A7AE]">
                  Followers
                </span>
              </div>
              <div className="flex flex-1 flex-col items-center">
                <span className="text-[20px] font-[700] leading-[34px] tracking-[-0.02em] text-[#FDFDFD]">
                  {profileStats.followingCount}
                </span>
                <span className="text-[14px] font-[400] leading-[24px] tracking-[-0.02em] text-[#A4A7AE]">
                  Following
                </span>
              </div>
              <div className="flex flex-1 flex-col items-center">
                <span className="text-[20px] font-[700] leading-[34px] tracking-[-0.02em] text-[#FDFDFD]">
                  {profileStats.likesCount}
                </span>
                <span className="text-[14px] font-[400] leading-[24px] tracking-[-0.02em] text-[#A4A7AE]">
                  Likes
                </span>
              </div>
            </div>

            <div className="flex w-full items-center border-b border-[#181D27]">
              <button
                type="button"
                onClick={() => setActiveTab('posts')}
                className={`flex flex-1 items-center justify-center gap-[12px] px-[24px] py-[12px] transition ${
                  activeTab === 'posts'
                    ? 'border-b-[2px] border-[#FDFDFD] text-[#FDFDFD]'
                    : 'border-b border-[#181D27] text-[#A4A7AE]'
                }`}
              >
                <img
                  src={activeTab === 'posts' ? GalleryIconActive : GalleryIcon}
                  alt="Posts"
                  className="h-[20px] w-[20px]"
                />
                <span
                  className={`text-[16px] leading-[30px] tracking-[-0.02em] ${activeTab === 'posts' ? 'font-[700]' : 'font-[510]'}`}
                >
                  Gallery
                </span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('liked')}
                className={`flex flex-1 items-center justify-center gap-[12px] px-[24px] py-[12px] transition ${
                  activeTab === 'liked'
                    ? 'border-b-[2px] border-[#FDFDFD] text-[#FDFDFD]'
                    : 'border-b border-[#181D27] text-[#A4A7AE]'
                }`}
              >
                <img
                  src={activeTab === 'liked' ? LikedIconActive : LikedIcon}
                  alt="Liked"
                  className="h-[20px] w-[20px]"
                />
                <span
                  className={`text-[16px] leading-[30px] tracking-[-0.02em] ${activeTab === 'liked' ? 'font-[700]' : 'font-[510]'}`}
                >
                  Liked
                </span>
              </button>
            </div>

            {postsLoading ? (
              <div className="grid w-full grid-cols-3 gap-[4px] py-[8px]">
                {Array.from({ length: 6 }).map((_, index) => (
                  <div
                    key={`friend-skeleton-${index}`}
                    className="aspect-square animate-pulse rounded-[6px] border border-[#181D27] bg-[#111827]"
                  />
                ))}
              </div>
            ) : visiblePosts.length > 0 ? (
              <div className="grid w-full grid-cols-3 gap-[4px]">
                {visiblePosts.map((post) => (
                  <button
                    key={post.id}
                    type="button"
                    onClick={() => openPostModal(post)}
                    className="group relative aspect-square overflow-hidden rounded-[6px] border border-[#181D27] bg-[#0A0D12] text-left"
                  >
                    {post.imageUrl ? (
                      <img
                        src={post.imageUrl}
                        alt={post.caption || 'Post image'}
                        className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                      />
                    ) : (
                      <div className="h-full w-full bg-gradient-to-br from-[#6936F2] via-[#7F51F9] to-[#B41759]" />
                    )}
                  </button>
                ))}
              </div>
            ) : (
              <div className="flex w-full flex-col items-center justify-center px-[24px] py-[80px] text-center">
                <div className="flex max-w-[453px] flex-col items-center gap-[4px]">
                  <h3 className="text-[18px] font-[700] leading-[32px] tracking-[-0.03em] text-[#FDFDFD]">
                    {activeTab === 'posts' ? 'No posts yet' : 'No liked posts yet'}
                  </h3>
                  <p className="text-[16px] font-[400] leading-[30px] tracking-[-0.02em] text-[#A4A7AE]">
                    {activeTab === 'posts'
                      ? 'This profile has not shared anything yet. Once they post, their photos will appear here.'
                      : 'No liked content yet. Once this profile likes something, it will appear here.'}
                  </p>
                </div>
              </div>
            )}
          </div>
        </section>
      </main>

      <PostDetailModal
        isOpen={isModalOpen}
        onClose={closePostModal}
        post={activePost}
        onUpdatePost={handleUpdatePost}
        onToggleSave={handleToggleSave}
      />

      <nav
        className={`fixed bottom-[32px] left-1/2 z-40 flex h-[80px] w-[360px] -translate-x-1/2 items-center justify-center gap-[45px] rounded-full border border-[#181D27] bg-[#0A0D12] px-[24px] py-0 shadow-[0_20px_60px_rgba(0,0,0,0.45)] transition-all duration-300 ${isBottomNavVisible ? 'translate-y-0 opacity-100' : 'pointer-events-none translate-y-[120%] opacity-0'}`}
      >
        <button
          type="button"
          onClick={() => navigate('/timeline')}
          className="flex h-[58px] w-[94px] flex-col items-center justify-center gap-[4px] rounded-full text-center transition-all duration-200 hover:scale-105 hover:text-[#7F51F9] active:scale-95"
        >
          <img
            src={location.pathname === '/timeline' ? HomeIconActive : HomeIcon}
            alt="Home"
            className="h-[24px] w-[24px] transition-all duration-300 ease-out"
            style={{
              opacity: location.pathname === '/timeline' ? 1 : 0.8,
              transform: location.pathname === '/timeline' ? 'scale(1)' : 'scale(0.95)',
            }}
          />
          <span
            className={`text-[16px] leading-[30px] tracking-[-0.02em] transition-all duration-200 ${location.pathname === '/timeline' ? 'font-[700] text-[#7F51F9]' : 'font-[400] text-[#FDFDFD]'}`}
          >
            Home
          </span>
        </button>

        <button
          type="button"
          onClick={() => navigate('/add-post')}
          className="flex h-[48px] w-[48px] items-center justify-center rounded-full bg-[#6936F2] transition-all duration-200 hover:scale-110 hover:bg-[#7F51F9] active:scale-95"
        >
          <span className="text-[24px] font-light leading-none text-[#FDFDFD]">+</span>
        </button>

        <button
          type="button"
          onClick={() => {
            if (isLoggedIn) {
              navigate('/profile');
            }
          }}
          disabled={!isLoggedIn}
          className={`flex h-[58px] w-[94px] flex-col items-center justify-center gap-[4px] rounded-full text-center transition-all duration-200 hover:scale-105 hover:text-[#7F51F9] active:scale-95 ${!isLoggedIn ? 'cursor-not-allowed opacity-50' : ''}`}
        >
          <img
            src={profileNavActive ? ProfileIconActive : ProfileIcon}
            alt="Profile"
            className="h-[24px] w-[24px] transition-all duration-300 ease-out"
            style={{
              opacity: profileNavActive ? 1 : 0.8,
              transform: profileNavActive ? 'scale(1)' : 'scale(0.95)',
            }}
          />
          <span
            className={`text-[16px] leading-[30px] tracking-[-0.02em] transition-all duration-200 ${profileNavActive ? 'font-[700] text-[#7F51F9]' : 'font-[400] text-[#A4A7AE]'}`}
          >
            Profile
          </span>
        </button>
      </nav>
    </div>
  );
};

export default FriendsProfile;
