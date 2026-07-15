import { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Menu, Search } from 'lucide-react';
import LogoSocialityDesktop from '../assets/Design System/LogoSociality-Desktop.png';
import SearchMobile from '../assets/Design System/SearchMobile.png';
import CloseIcon from '../assets/Design System/CloseIcon.png';
import JohnDoe3Avatar from '../assets/Design System/JohnDoe3.jpg';
import HomeIcon from '../assets/Design System/HomeIcon.png';
import HomeIconActive from '../assets/Design System/HomeIcon_Active.png';
import ProfileIcon from '../assets/Design System/ProfileIcon.png';
import ProfileIconActive from '../assets/Design System/ProfileIcon_Active.png';
import LikedIcon from '../assets/Design System/LikedIcon.png';
import LikedIconActiveRed from '../assets/Design System/LikedIcon_ActiveRed.png';
import CommentIcon from '../assets/Design System/CommentIcon.png';
import ShareIcon from '../assets/Design System/ShareIcon.png';
import SavedIcon from '../assets/Design System/SavedIcon.png';
import SavedIconActive from '../assets/Design System/SavedIcon_Active.png';
import FollowingIcon from '../assets/Design System/FollowingIcon.png';
import FloatingHeart from '../components/ui/FloatingHeart';
import {
  clearSession,
  fetchTimelinePosts,
  fetchMySavedPosts,
  fetchPostLikes,
  followUser,
  getCurrentUser,
  likePost,
  savePost,
  searchUsers,
  syncCurrentUserFromServer,
  type SearchUserResult,
  type TimelinePost,
  unlikePost,
  unsavePost,
} from '../services/socialApi';
import Skeleton from '../components/Skeleton';
import PostDetailModal from '../components/PostDetailModal';

const Timeline = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [posts, setPosts] = useState<TimelinePost[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<SearchUserResult[]>([]);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isMobileSearchOpen, setIsMobileSearchOpen] = useState(false);
  const [isSearching, setIsSearching] = useState(false);
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
  const [isMobileAuthMenuOpen, setIsMobileAuthMenuOpen] = useState(false);
  const [currentUser, setCurrentUser] = useState(getCurrentUser());
  const [hasInitialLoaded, setHasInitialLoaded] = useState(false);
  const [activePost, setActivePost] = useState<TimelinePost | null>(null);
  const [likesModalPost, setLikesModalPost] = useState<TimelinePost | null>(null);
  const [likesModalUsers, setLikesModalUsers] = useState<SearchUserResult[]>([]);
  const [isLikesModalOpen, setIsLikesModalOpen] = useState(false);
  const [likesModalShouldRender, setLikesModalShouldRender] = useState(false);
  const [likesModalVisible, setLikesModalVisible] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const [isLoadingLikes, setIsLoadingLikes] = useState(false);
  const [likesModalError, setLikesModalError] = useState<string | null>(null);
  const [likeModalFollowOverrides, setLikeModalFollowOverrides] = useState<Record<string, boolean>>(
    {}
  );
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [showFloatingHeartPostId, setShowFloatingHeartPostId] = useState<number | null>(null);
  const [unlikeAnimatingPostId, setUnlikeAnimatingPostId] = useState<number | null>(null);
  const [sharePopoverPostId, setSharePopoverPostId] = useState<number | null>(null);
  const [shareFeedback, setShareFeedback] = useState<string | null>(null);
  const [shareFeedbackPostId, setShareFeedbackPostId] = useState<number | null>(null);
  const [isBottomNavVisible, setIsBottomNavVisible] = useState(true);
  const lastScrollYRef = useRef(0);
  const isInitialLoadRef = useRef(true);
  const pendingSavesRef = useRef<Record<number, boolean>>({});
  const isLoggedIn = Boolean(currentUser);
  const canInteractWithFeed = isLoggedIn;

  const showGuestToast = () => {
    if (!canInteractWithFeed) {
      setToastMessage('Please log in to socialize');
      return true;
    }
    return false;
  };

  const getShareUrl = (post: TimelinePost) => {
    if (typeof window === 'undefined') {
      return '';
    }

    return `${window.location.origin}/post/${post.id}`;
  };

  const handleCopyLink = async (post: TimelinePost) => {
    const shareUrl = getShareUrl(post);

    if (!shareUrl) {
      return;
    }

    try {
      await navigator.clipboard.writeText(shareUrl);
      setShareFeedbackPostId(post.id);
      setShareFeedback('Link copied');
    } catch {
      setShareFeedbackPostId(post.id);
      setShareFeedback('Copy failed');
    }
  };

  const handleSharePost = async (post: TimelinePost) => {
    const shareUrl = getShareUrl(post);

    if (!shareUrl) {
      return;
    }

    if (typeof navigator !== 'undefined' && 'share' in navigator) {
      try {
        await navigator.share({
          title: 'NexConnect',
          text: post.caption || 'Check this post on NexConnect',
          url: shareUrl,
        });
        setShareFeedbackPostId(post.id);
        setShareFeedback('Shared');
      } catch {
        await handleCopyLink(post);
      }
    } else {
      await handleCopyLink(post);
    }
  };

  const toggleSharePopover = (post: TimelinePost) => {
    if (showGuestToast()) return;

    setSharePopoverPostId((current) => (current === post.id ? null : post.id));
    setShareFeedback(null);
    setShareFeedbackPostId(null);
  };

  const getVisibleShareCount = (post: TimelinePost) =>
    Math.max(post.shareCount ?? 0, post.likeCount ?? 0);

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 768px)');
    const update = () => setIsMobile(mq.matches);

    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);

  useEffect(() => {
    if (!sharePopoverPostId) {
      return;
    }

    const handleOutsideClick = (event: MouseEvent) => {
      const target = event.target;
      if (target instanceof Element && target.closest('[data-share-popover]')) {
        return;
      }

      setSharePopoverPostId(null);
      setShareFeedback(null);
      setShareFeedbackPostId(null);
    };

    document.addEventListener('mousedown', handleOutsideClick);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
    };
  }, [sharePopoverPostId]);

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

  const handleToggleLike = async (postId: number) => {
    if (showGuestToast()) return;

    const currentPost = posts.find((post) => post.id === postId) || activePost;
    if (!currentPost) return;

    const nextLiked = !currentPost.likedByMe;
    const previousPosts = posts;
    const previousActivePost = activePost;

    setPosts((previous) =>
      previous.map((post) =>
        post.id !== postId
          ? post
          : {
              ...post,
              likedByMe: nextLiked,
              likeCount: post.likeCount + (post.likedByMe ? -1 : 1),
            }
      )
    );
    setActivePost((previous) =>
      previous && previous.id === postId
        ? {
            ...previous,
            likedByMe: nextLiked,
            likeCount: previous.likeCount + (previous.likedByMe ? -1 : 1),
          }
        : previous
    );

    if (nextLiked) {
      setShowFloatingHeartPostId(postId);
      window.setTimeout(() => {
        setShowFloatingHeartPostId((current) => (current === postId ? null : current));
      }, 500);
    } else {
      setUnlikeAnimatingPostId(postId);
      window.setTimeout(() => {
        setUnlikeAnimatingPostId((current) => (current === postId ? null : current));
      }, 300);
    }

    const nextPost = {
      ...currentPost,
      likedByMe: nextLiked,
      likeCount: currentPost.likeCount + (currentPost.likedByMe ? -1 : 1),
    };

    const broadcastLikeEvent = (postToBroadcast: TimelinePost) => {
      try {
        window.dispatchEvent(
          new CustomEvent('sociality-post-liked', {
            detail: {
              postId: postToBroadcast.id,
              likedByMe: postToBroadcast.likedByMe,
              likeCount: postToBroadcast.likeCount,
              post: postToBroadcast,
            },
          })
        );
        try {
          const raw = localStorage.getItem('sociality_likes');
          const map = raw ? JSON.parse(raw) : {};
          if (postToBroadcast.likedByMe) {
            map[postToBroadcast.id] = true;
          } else {
            delete map[postToBroadcast.id];
          }
          localStorage.setItem('sociality_likes', JSON.stringify(map));
        } catch {
          // ignore localStorage errors
        }
      } catch {
        // ignore
      }
    };

    broadcastLikeEvent(nextPost);

    try {
      const success = nextLiked ? await likePost(postId) : await unlikePost(postId);
      if (!success) {
        throw new Error('Unable to sync like status');
      }
    } catch {
      setPosts(previousPosts);
      setActivePost(previousActivePost);
      if (previousActivePost) {
        broadcastLikeEvent(previousActivePost);
      }
      setToastMessage('Unable to save like status to NexConnect');
    }
  };

  useEffect(() => {
    const syncUser = () => setCurrentUser(getCurrentUser());
    syncUser();
    void syncCurrentUserFromServer();

    const onPostSaved = (e: Event) => {
      try {
        const detail = (e as CustomEvent).detail as { postId?: number; saved?: boolean };
        if (!detail || typeof detail.postId === 'undefined') return;
        setPosts((previous) =>
          previous.map((p) => (p.id === detail.postId ? { ...p, saved: Boolean(detail.saved) } : p))
        );
      } catch {
        // ignore
      }
    };

    const onPostLiked = (e: Event) => {
      try {
        const detail = (e as CustomEvent).detail as {
          postId?: number;
          likedByMe?: boolean;
          likeCount?: number;
        };
        if (!detail || typeof detail.postId === 'undefined') return;
        setPosts((previous) =>
          previous.map((p) =>
            p.id === detail.postId
              ? {
                  ...p,
                  likedByMe: Boolean(detail.likedByMe),
                  likeCount: typeof detail.likeCount === 'number' ? detail.likeCount : p.likeCount,
                }
              : p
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

    const onPostDeleted = (e: Event) => {
      try {
        const detail = (e as CustomEvent).detail as { postId?: number };
        if (typeof detail?.postId !== 'number') return;

        setPosts((previous) => previous.filter((post) => post.id !== detail.postId));
        setActivePost((previous) => (previous && previous.id === detail.postId ? null : previous));
      } catch {
        // ignore
      }
    };

    const onGlobalToast = (e: Event) => {
      try {
        const detail = (e as CustomEvent).detail as { message?: string };
        if (detail?.message) {
          setToastMessage(detail.message);
        }
      } catch {
        // ignore
      }
    };

    window.addEventListener('sociality-post-saved', onPostSaved as EventListener);
    window.addEventListener('sociality-post-liked', onPostLiked as EventListener);
    window.addEventListener('sociality-post-deleted', onPostDeleted as EventListener);
    window.addEventListener('sociality-toast', onGlobalToast as EventListener);
    window.addEventListener('sociality-profile-updated', syncUser);
    window.addEventListener('storage', syncUser);

    return () => {
      window.removeEventListener('sociality-post-saved', onPostSaved as EventListener);
      window.removeEventListener('sociality-post-liked', onPostLiked as EventListener);
      window.removeEventListener('sociality-post-deleted', onPostDeleted as EventListener);
      window.removeEventListener('sociality-toast', onGlobalToast as EventListener);
      window.removeEventListener('sociality-profile-updated', syncUser);
      window.removeEventListener('storage', syncUser);
    };
  }, []);

  useEffect(() => {
    const loadPosts = async () => {
      if (isInitialLoadRef.current) {
        setLoading(true);
      }

      try {
        const data = await fetchTimelinePosts();
        // reconcile with saved posts so UI stays in sync across pages
        try {
          const saved = await fetchMySavedPosts();
          const savedIds = new Set(saved.map((p) => p.id));
          setPosts(data.map((p) => ({ ...p, saved: savedIds.has(p.id) })));
        } catch {
          setPosts(data);
        }
        if (isInitialLoadRef.current) {
          setHasInitialLoaded(true);
          isInitialLoadRef.current = false;
        }
      } finally {
        if (isInitialLoadRef.current) {
          setLoading(false);
        }
      }
    };

    void loadPosts();
  }, [currentUser, navigate]);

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

  useEffect(() => {
    if (!isLikesModalOpen) {
      return;
    }

    const frameId = window.requestAnimationFrame(() => {
      setLikesModalVisible(true);
    });

    return () => {
      window.cancelAnimationFrame(frameId);
    };
  }, [isLikesModalOpen]);

  useEffect(() => {
    if (!isLikesModalOpen || !likesModalPost) {
      return;
    }

    let isActive = true;

    const loadLikes = async () => {
      setIsLoadingLikes(true);
      setLikesModalUsers([]);
      setLikesModalError(null);

      try {
        const users = await fetchPostLikes(likesModalPost.id);
        if (!isActive) return;
        setLikesModalUsers(users);
      } catch {
        if (isActive) {
          setLikesModalError('Unable to load likes list.');
        }
      }
      if (isActive) {
        setIsLoadingLikes(false);
      }
    };

    void loadLikes();

    return () => {
      isActive = false;
    };
  }, [isLikesModalOpen, likesModalPost]);

  const handleUserMenuAction = (action: 'profile' | 'logout') => {
    setIsUserMenuOpen(false);

    if (action === 'logout') {
      clearSession();
      window.location.reload();
      return;
    }

    navigate('/profile');
  };

  const openPostModal = (post: TimelinePost) => {
    if (showGuestToast()) return;

    setActivePost(post);
    setIsModalOpen(true);
  };

  const closePostModal = () => {
    setIsModalOpen(false);
    setActivePost(null);
  };

  const openLikesModal = (post: TimelinePost) => {
    if (showGuestToast()) return;

    setLikesModalPost(post);
    setLikesModalUsers([]);
    setLikesModalError(null);
    setLikeModalFollowOverrides({});
    setLikesModalShouldRender(true);
    setIsLikesModalOpen(true);
  };

  const closeLikesModal = () => {
    setLikesModalVisible(false);
    setIsLikesModalOpen(false);
    window.setTimeout(() => {
      setLikesModalShouldRender(false);
      setLikesModalPost(null);
      setLikesModalUsers([]);
      setLikesModalError(null);
      setLikeModalFollowOverrides({});
    }, 220);
  };

  const isUserFollowing = (username: string, baseFollowState: boolean) =>
    likeModalFollowOverrides[username] ?? baseFollowState;

  const handleToggleFollow = async (user: SearchUserResult) => {
    if (!currentUser || user.username === currentUser.username) return;
    const nextState = !isUserFollowing(user.username, user.isFollowedByMe);
    setLikeModalFollowOverrides((previous) => ({
      ...previous,
      [user.username]: nextState,
    }));
    await followUser(user, nextState);
  };

  const handleToggleSave = async (postId: number, postData?: TimelinePost) => {
    if (showGuestToast()) return;

    const currentPost = posts.find((post) => post.id === postId) || postData;
    if (!currentPost) return;

    const nextSaved = !currentPost.saved;
    const previousPosts = posts;
    const previousActivePost = activePost;

    setPosts((previous) =>
      previous.map((post) => (post.id !== postId ? post : { ...post, saved: nextSaved }))
    );
    setActivePost((previous) =>
      previous && previous.id === postId ? { ...previous, saved: nextSaved } : previous
    );

    // Fire-and-forget network call for snappier UX. Rollback on failure.
    pendingSavesRef.current = pendingSavesRef.current || {};
    pendingSavesRef.current[postId] = nextSaved;

    if (nextSaved) {
      savePost(postId)
        .then((success) => {
          const last = pendingSavesRef.current[postId];
          if (last !== nextSaved) return;
          delete pendingSavesRef.current[postId];
          if (!success) {
            setPosts(previousPosts);
            setActivePost(previousActivePost);
            setToastMessage('Unable to sync saved post with NexConnect');
          }
        })
        .catch(() => {
          const last = pendingSavesRef.current[postId];
          if (last !== nextSaved) return;
          delete pendingSavesRef.current[postId];
          setPosts(previousPosts);
          setActivePost(previousActivePost);
          setToastMessage('Unable to sync saved post with NexConnect');
        });
    } else {
      unsavePost(postId)
        .then((success) => {
          const last = pendingSavesRef.current[postId];
          if (last !== nextSaved) return;
          delete pendingSavesRef.current[postId];
          if (!success) {
            setPosts(previousPosts);
            setActivePost(previousActivePost);
            setToastMessage('Unable to sync saved post with NexConnect');
          }
        })
        .catch(() => {
          const last = pendingSavesRef.current[postId];
          if (last !== nextSaved) return;
          delete pendingSavesRef.current[postId];
          setPosts(previousPosts);
          setActivePost(previousActivePost);
          setToastMessage('Unable to sync saved post with NexConnect');
        });
    }

    setToastMessage(nextSaved ? 'Post saved in profile' : 'Post removed from saved');
    try {
      window.dispatchEvent(
        new CustomEvent('sociality-post-saved', {
          detail: { postId, saved: nextSaved, post: currentPost },
        })
      );
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    if (!toastMessage) return;

    const timeoutId = window.setTimeout(() => setToastMessage(null), 2200);
    return () => window.clearTimeout(timeoutId);
  }, [toastMessage]);

  const handleUpdatePost = (updatedPost: TimelinePost) => {
    setActivePost(updatedPost);
    setPosts((previous) =>
      previous.map((existing) => (existing.id === updatedPost.id ? updatedPost : existing))
    );
  };

  return (
    <div className="min-h-screen bg-black text-white">
      <style>{`
        @keyframes skeleton-shimmer {
          0% {
            background-position: 200% 0;
          }
          100% {
            background-position: -200% 0;
          }
        }

        @keyframes profileToastIn {
          from {
            opacity: 0;
            transform: translateY(-8px) scale(0.98);
          }
          to {
            opacity: 1;
            transform: translateY(0) scale(1);
          }
        }
      `}</style>

      <header className="sticky top-0 relative z-[120] border-b border-[#181D27] bg-black/95 backdrop-blur overflow-visible">
        <div className="mx-auto flex h-[64px] w-full max-w-[1440px] items-center justify-between gap-[24px] px-4 sm:h-[80px] sm:gap-[124px] sm:px-[120px]">
          <div className="hidden sm:flex items-center gap-[11px]">
            <img
              src={LogoSocialityDesktop}
              alt="Sociality logo"
              className="h-[36px] w-[137px] object-contain"
            />
          </div>

          <div className="flex w-full items-center justify-between gap-[12px] sm:hidden">
            {!isMobileSearchOpen ? (
              <>
                <img
                  src={LogoSocialityDesktop}
                  alt="Sociality logo"
                  className="h-[36px] w-[137px] object-contain"
                />
                <div className="flex items-center gap-[12px]">
                  <button
                    type="button"
                    aria-disabled={!canInteractWithFeed}
                    onClick={() => {
                      if (showGuestToast()) return;
                      setIsMobileSearchOpen(true);
                    }}
                    className={`flex h-[40px] w-[40px] items-center justify-center rounded-full ${!canInteractWithFeed ? 'cursor-not-allowed opacity-50' : ''}`}
                    aria-label="Open search"
                  >
                    <img src={SearchMobile} alt="Search" className="h-[20px] w-[20px]" />
                  </button>
                  {isLoggedIn ? (
                    <div
                      className="relative"
                      onBlur={() => window.setTimeout(() => setIsUserMenuOpen(false), 120)}
                    >
                      <button
                        type="button"
                        onClick={() => setIsUserMenuOpen((value) => !value)}
                        className="flex h-[40px] w-[40px] items-center justify-center rounded-full"
                        aria-label="Open user menu"
                      >
                        <img
                          src={currentUser?.avatarUrl || JohnDoe3Avatar}
                          alt="Current profile"
                          className="h-[40px] w-[40px] rounded-full object-cover"
                        />
                      </button>
                      <div
                        className={`absolute right-0 top-[52px] z-40 min-w-[180px] rounded-[16px] border border-[#181D27] bg-[#0A0D12] p-[8px] shadow-[0_20px_60px_rgba(0,0,0,0.45)] transition-all duration-200 ${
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
                    <div
                      className="relative"
                      onBlur={() => window.setTimeout(() => setIsMobileAuthMenuOpen(false), 120)}
                    >
                      <button
                        type="button"
                        onClick={() => setIsMobileAuthMenuOpen((value) => !value)}
                        className="flex h-[40px] w-[40px] items-center justify-center bg-transparent text-[#FDFDFD] transition"
                        aria-label="Open auth menu"
                      >
                        {isMobileAuthMenuOpen ? (
                          <img src={CloseIcon} alt="Close" className="h-[18px] w-[18px]" />
                        ) : (
                          <Menu className="h-[20px] w-[20px]" />
                        )}
                      </button>
                      <div
                        className={`fixed left-1/2 top-[64px] z-[140] flex w-[min(320px,calc(100vw-24px))] -translate-x-1/2 flex-row items-center justify-between gap-[8px] rounded-[20px] border border-[#181D27] bg-[#0A0D12] p-[12px] shadow-[0_20px_60px_rgba(0,0,0,0.45)] transition-all duration-300 ${
                          isMobileAuthMenuOpen
                            ? 'pointer-events-auto translate-y-0 opacity-100'
                            : 'pointer-events-none -translate-y-2 opacity-0'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => {
                            setIsMobileAuthMenuOpen(false);
                            navigate('/login');
                          }}
                          className="flex h-[40px] flex-[1.15] items-center justify-center rounded-full border border-[#181D27] bg-transparent px-[14px] text-[14px] font-[700] leading-[28px] tracking-[-0.01em] text-[#FDFDFD] transition hover:bg-[#111827]"
                        >
                          Login
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setIsMobileAuthMenuOpen(false);
                            navigate('/register');
                          }}
                          className="flex h-[40px] flex-[1.15] items-center justify-center rounded-full bg-[#6936F2] px-[14px] text-[14px] font-[700] leading-[28px] tracking-[-0.01em] text-[#FDFDFD] transition hover:bg-[#7F51F9]"
                        >
                          Register
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </>
            ) : (
              <div className="fixed inset-0 top-0 left-0 z-[130] flex h-screen w-screen flex-col bg-black sm:hidden">
                <div className="flex h-[64px] w-full items-center gap-[12px] border-b border-[#181D27] bg-black px-[16px]">
                  <div className="flex min-w-0 flex-1 items-center gap-[8px] rounded-full border border-[#181D27] bg-[#0A0D12] px-[12px] py-[10px]">
                    <img src={SearchMobile} alt="Search" className="h-[20px] w-[20px]" />
                    <input
                      value={searchQuery}
                      onChange={(event) => setSearchQuery(event.target.value)}
                      onFocus={(event) =>
                        setIsSearchOpen(Boolean(event.currentTarget.value.trim()))
                      }
                      onBlur={() => window.setTimeout(() => setIsSearchOpen(false), 120)}
                      placeholder="Search"
                      className="min-w-0 flex-1 bg-transparent text-[14px] text-[#FDFDFD] outline-none placeholder:text-[#535862]"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setIsMobileSearchOpen(false);
                      setIsSearchOpen(false);
                    }}
                    className="flex h-[24px] w-[24px] shrink-0 items-center justify-center rounded-full"
                    aria-label="Close search"
                  >
                    <img src={CloseIcon} alt="Close" className="h-[16px] w-[16px]" />
                  </button>
                </div>

                <div className="flex-1 overflow-y-auto bg-black px-[16px] py-[16px]">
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
                          className="flex w-full items-center gap-[8px] rounded-[12px] px-[4px] py-[8px] text-left transition hover:bg-[#111827]"
                          onMouseDown={(event) => event.preventDefault()}
                          onClick={() => {
                            setSearchQuery(result.username);
                            setIsSearchOpen(false);
                            navigate(`/profile/${result.username}`, {
                              state: { profileUser: result },
                            });
                          }}
                        >
                          <div className="flex h-[48px] w-[48px] items-center justify-center overflow-hidden rounded-full bg-gradient-to-br from-[#6936F2] to-[#B41759] text-sm font-semibold text-white">
                            {result.avatarUrl ? (
                              <img
                                src={result.avatarUrl}
                                alt={result.name}
                                className="h-[48px] w-[48px] rounded-full object-cover"
                              />
                            ) : (
                              <img
                                src={JohnDoe3Avatar}
                                alt="John Doe"
                                className="h-[48px] w-[48px] rounded-full object-cover"
                              />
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
                    <div className="flex min-h-[calc(100vh-64px)] w-full flex-1 flex-col items-center justify-center px-[16px] text-center">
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

          <div className="relative hidden sm:block w-full max-w-[491px] min-w-0">
            <div
              className={`flex h-[40px] min-w-0 items-center rounded-full border border-[#181D27] bg-[#0A0D12] px-[12px] py-[8px] sm:h-[48px] sm:px-[16px] ${!canInteractWithFeed ? 'cursor-not-allowed opacity-50' : ''}`}
            >
              <Search className="mr-[6px] h-[20px] w-[20px] text-[#717680]" />
              <input
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                onClick={() => {
                  if (showGuestToast()) return;
                }}
                onFocus={() => {
                  if (showGuestToast()) return;
                  setIsSearchOpen(Boolean(searchQuery.trim()));
                }}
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
                          onClick={() => {
                            setSearchQuery(result.username);
                            setIsSearchOpen(false);
                            navigate(`/profile/${result.username}`, {
                              state: { profileUser: result },
                            });
                          }}
                        >
                          <div className="flex h-[48px] w-[48px] items-center justify-center overflow-hidden rounded-full bg-gradient-to-br from-[#6936F2] to-[#B41759] text-sm font-semibold text-white">
                            {result.avatarUrl ? (
                              <img
                                src={result.avatarUrl}
                                alt={result.name}
                                className="h-[48px] w-[48px] rounded-full object-cover"
                              />
                            ) : (
                              <img
                                src={JohnDoe3Avatar}
                                alt="John Doe"
                                className="h-[48px] w-[48px] rounded-full object-cover"
                              />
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
                <span className="max-w-[140px] whitespace-nowrap text-left text-[16px] font-[700] leading-[30px] tracking-[-0.02em] text-[#FDFDFD]">
                  {currentUser?.name || 'John Doe'}
                </span>
              </button>

              {toastMessage && (
                <div
                  className="absolute right-0 top-[100%] z-50 mt-[12px] hidden h-[40px] w-[291px] items-center justify-between rounded-[8px] bg-[#079455] px-[12px] text-[14px] font-[590] leading-[28px] tracking-[-0.02em] text-white shadow-[0_12px_30px_rgba(0,0,0,0.35)] sm:flex"
                  style={{ animation: 'profileToastIn 0.25s ease-out' }}
                >
                  <span className="ml-[4px] min-w-0 truncate">{toastMessage}</span>
                  <button
                    type="button"
                    onClick={() => setToastMessage(null)}
                    className="flex h-[20px] w-[20px] items-center justify-center rounded-full text-[16px] leading-none text-white transition hover:bg-white/10"
                    aria-label="Close notification"
                  >
                    ×
                  </button>
                </div>
              )}

              <div
                className={`absolute right-0 top-[52px] z-40 min-w-[180px] rounded-[16px] border border-[#181D27] bg-[#0A0D12] p-[8px] shadow-[0_20px_60px_rgba(0,0,0,0.45)] transition-all duration-200 ${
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
            <div className="relative hidden sm:flex items-center gap-[12px]">
              <button
                type="button"
                onClick={() => navigate('/login')}
                className="flex h-[44px] w-[130px] items-center justify-center rounded-full border border-[#181D27] bg-transparent px-[16px] text-[16px] font-[700] leading-[30px] tracking-[-0.02em] text-[#FDFDFD] transition hover:bg-[#0A0D12]"
              >
                Log in
              </button>
              <button
                type="button"
                onClick={() => navigate('/register')}
                className="flex h-[44px] w-[130px] items-center justify-center rounded-full bg-[#6936F2] px-[16px] text-[16px] font-[700] leading-[30px] tracking-[-0.02em] text-[#FDFDFD] transition hover:bg-[#7F51F9]"
              >
                Sign up
              </button>

              {toastMessage && (
                <div
                  className="absolute right-0 top-[calc(100%+12px)] z-50 hidden h-[40px] w-[291px] items-center justify-between rounded-[8px] bg-[#079455] px-[12px] text-[14px] font-[590] leading-[28px] tracking-[-0.02em] text-white shadow-[0_12px_30px_rgba(0,0,0,0.35)] sm:flex"
                  style={{ animation: 'profileToastIn 0.25s ease-out' }}
                >
                  <span className="ml-[4px] min-w-0 truncate">{toastMessage}</span>
                  <button
                    type="button"
                    onClick={() => setToastMessage(null)}
                    className="flex h-[20px] w-[20px] items-center justify-center rounded-full text-[16px] leading-none text-white transition hover:bg-white/10"
                    aria-label="Close notification"
                  >
                    ×
                  </button>
                </div>
              )}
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

      <main className="mx-auto flex max-w-[1440px] justify-center px-6 py-8 pb-[140px] lg:px-10 md:pt-8 sm:pt-24">
        <div className="w-full max-w-[600px] space-y-6">
          {loading && !hasInitialLoaded ? (
            <div className="space-y-6">
              {Array.from({ length: 3 }).map((_, index) => (
                <div
                  key={index}
                  className="flex w-full flex-col items-start gap-[12px] rounded-[16px] border border-[#181D27] bg-[#0A0D12] p-4"
                >
                  <div className="flex w-full items-center gap-[12px]">
                    <Skeleton className="h-[64px] w-[64px] rounded-full" />
                    <div className="flex flex-1 flex-col gap-[8px]">
                      <Skeleton className="h-[16px] w-[140px] rounded" />
                      <Skeleton className="h-[14px] w-[100px] rounded" />
                    </div>
                  </div>
                  <Skeleton className="aspect-square w-full rounded-[8px] sm:h-[600px]" />
                  <div className="flex w-full items-center justify-between gap-[16px]">
                    <div className="flex items-center gap-[16px]">
                      <Skeleton className="h-[24px] w-[50px] rounded" />
                      <Skeleton className="h-[24px] w-[50px] rounded" />
                      <Skeleton className="h-[24px] w-[50px] rounded" />
                    </div>
                    <Skeleton className="h-[24px] w-[24px] rounded" />
                  </div>
                  <div className="flex w-full flex-col gap-[8px]">
                    <Skeleton className="h-[16px] w-[120px] rounded" />
                    <Skeleton className="h-[16px] w-full rounded" />
                    <Skeleton className="h-[16px] w-[90px] rounded" />
                  </div>
                </div>
              ))}
            </div>
          ) : (
            posts.map((post) => (
              <article
                key={post.id}
                className="group flex w-full flex-col items-start gap-[12px] bg-transparent"
              >
                <button
                  type="button"
                  aria-disabled={!canInteractWithFeed}
                  onClick={() => {
                    if (showGuestToast()) return;
                    navigate(`/profile/${post.username}`, {
                      state: {
                        profileUser: {
                          id: 0,
                          name: post.authorName,
                          username: post.username,
                          avatarUrl: post.authorAvatarUrl ?? null,
                          isFollowedByMe: false,
                        },
                      },
                    });
                  }}
                  className={`flex w-full items-center gap-[12px] text-left ${!canInteractWithFeed ? 'cursor-not-allowed opacity-70' : ''}`}
                >
                  <div className="flex h-[64px] w-[64px] items-center justify-center overflow-hidden rounded-full bg-gradient-to-br from-[#6936F2] to-[#B41759]">
                    <img
                      src={post.authorAvatarUrl || JohnDoe3Avatar}
                      alt={post.authorName}
                      className="h-[64px] w-[64px] rounded-full object-cover"
                    />
                  </div>
                  <div className="flex flex-col">
                    <p className="text-[16px] font-[700] leading-[30px] tracking-[-0.02em] text-[#FDFDFD]">
                      {post.authorName}
                    </p>
                    <p className="text-[14px] font-[400] leading-[28px] tracking-[-0.02em] text-[#A4A7AE]">
                      {post.timestamp}
                    </p>
                  </div>
                </button>

                <button
                  type="button"
                  aria-disabled={!canInteractWithFeed}
                  onClick={() => {
                    if (showGuestToast()) return;
                    openPostModal(post);
                  }}
                  className={`w-full text-left ${!canInteractWithFeed ? 'cursor-not-allowed' : ''}`}
                >
                  {post.imageUrl ? (
                    <div className="aspect-square w-full overflow-hidden rounded-[8px] transition-all duration-300 sm:aspect-auto sm:h-[600px] group-hover:scale-[1.02] group-hover:shadow-[0_0_32px_rgba(127,81,249,0.18)]">
                      <img
                        src={post.imageUrl}
                        alt={post.caption}
                        className="h-full w-full object-cover transition-all duration-300 group-hover:scale-[1.04]"
                      />
                    </div>
                  ) : (
                    <div className="aspect-square w-full overflow-hidden rounded-[8px] transition-all duration-300 sm:aspect-auto sm:h-[600px] group-hover:scale-[1.02] group-hover:shadow-[0_0_32px_rgba(127,81,249,0.18)]">
                      <div
                        className={`h-full w-full bg-gradient-to-br ${post.imageClass} transition-all duration-300 group-hover:scale-[1.04]`}
                      />
                    </div>
                  )}
                </button>

                <div className="flex w-full items-center justify-between gap-[16px] px-[4px] py-[4px]">
                  <div className="flex items-center gap-[16px]">
                    <div className="flex items-center gap-[12px]">
                      <button
                        type="button"
                        aria-disabled={!canInteractWithFeed}
                        onClick={() => {
                          if (showGuestToast()) return;
                          handleToggleLike(post.id);
                        }}
                        className={`group relative z-10 inline-flex overflow-visible flex items-center gap-[6px] text-[#FDFDFD] transition hover:text-[#B41759] ${!canInteractWithFeed ? 'cursor-not-allowed opacity-60' : ''}`}
                      >
                        <span className="relative inline-flex h-[24px] w-[24px]">
                          <img
                            src={
                              post.likedByMe || unlikeAnimatingPostId === post.id
                                ? LikedIconActiveRed
                                : LikedIcon
                            }
                            alt="Like"
                            className={`h-[24px] w-[24px] transition-all duration-200 ${
                              post.likedByMe
                                ? 'opacity-100'
                                : unlikeAnimatingPostId === post.id
                                  ? 'opacity-80'
                                  : 'opacity-80'
                            }`}
                            style={
                              unlikeAnimatingPostId === post.id
                                ? { filter: 'grayscale(100%) opacity(0.65)' }
                                : undefined
                            }
                          />
                          <FloatingHeart isVisible={showFloatingHeartPostId === post.id} />
                        </span>
                      </button>
                      <button
                        type="button"
                        aria-disabled={!canInteractWithFeed}
                        onClick={() => {
                          if (showGuestToast()) return;
                          openLikesModal(post);
                        }}
                        className={`group relative inline-flex items-center gap-[6px] text-[#FDFDFD] transition duration-200 ease-out ${!canInteractWithFeed ? 'cursor-not-allowed opacity-60' : ''}`}
                      >
                        <span className="inline-flex rounded-full text-[16px] font-[590] leading-[30px] tracking-[-0.02em] text-[#FDFDFD] transition duration-200 ease-out hover:text-[#B41759] hover:shadow-[0_0_18px_rgba(180,23,89,0.65)] hover:scale-[1.02]">
                          {post.likeCount}
                        </span>
                      </button>
                    </div>
                    <button
                      type="button"
                      aria-disabled={!canInteractWithFeed}
                      onClick={() => {
                        if (showGuestToast()) return;
                        openPostModal(post);
                      }}
                      className={`flex items-center gap-[6px] text-[#FDFDFD] transition hover:text-[#7F51F9] ${!canInteractWithFeed ? 'cursor-not-allowed opacity-60' : ''}`}
                    >
                      <img src={CommentIcon} alt="Comment" className="h-[24px] w-[24px]" />
                      <span className="text-[16px] font-[590] leading-[30px] tracking-[-0.02em] text-[#FDFDFD]">
                        {post.commentCount}
                      </span>
                    </button>
                    <div className="relative" data-share-popover>
                      <button
                        type="button"
                        aria-disabled={!canInteractWithFeed}
                        onClick={(event) => {
                          event.stopPropagation();
                          toggleSharePopover(post);
                        }}
                        className={`group/share flex items-center gap-[6px] rounded-full px-1 py-1 text-[#FDFDFD] transition-all duration-200 active:scale-[0.97] ${!canInteractWithFeed ? 'cursor-not-allowed opacity-60' : ''}`}
                      >
                        <img
                          src={ShareIcon}
                          alt="Share"
                          className="h-[24px] w-[24px] transition-all duration-200 group-hover/share:scale-[1.06] group-hover/share:drop-shadow-[0_0_14px_rgba(125,211,252,0.7)]"
                        />
                        <span className="text-[16px] font-[590] leading-[30px] tracking-[-0.02em] text-[#FDFDFD] transition duration-200 group-hover/share:text-[#7DD3FC]">
                          {getVisibleShareCount(post)}
                        </span>
                      </button>

                      {sharePopoverPostId === post.id ? (
                        <div className="absolute bottom-full left-0 z-[80] mb-2 min-w-[160px] rounded-[16px] border border-[#181D27] bg-[#0A0D12] p-[8px] shadow-[0_20px_50px_rgba(0,0,0,0.45)]">
                          <button
                            type="button"
                            onClick={(event) => {
                              event.stopPropagation();
                              void handleCopyLink(post);
                            }}
                            className="flex w-full items-center rounded-[10px] px-[10px] py-[8px] text-left text-[14px] font-[500] leading-[20px] text-[#FDFDFD] transition hover:text-[#7F51F9]"
                          >
                            Copy link
                          </button>
                          <button
                            type="button"
                            onClick={(event) => {
                              event.stopPropagation();
                              void handleSharePost(post);
                            }}
                            className="mt-[4px] flex w-full items-center rounded-[10px] px-[10px] py-[8px] text-left text-[14px] font-[500] leading-[20px] text-[#FDFDFD] transition hover:text-[#7F51F9]"
                          >
                            Share
                          </button>
                          {shareFeedbackPostId === post.id && shareFeedback ? (
                            <p className="mt-[6px] px-[10px] text-[12px] font-[500] text-[#7DD3FC]">
                              {shareFeedback}
                            </p>
                          ) : null}
                        </div>
                      ) : null}
                    </div>
                  </div>
                  <button
                    type="button"
                    aria-disabled={!canInteractWithFeed}
                    onClick={() => {
                      if (showGuestToast()) return;
                      handleToggleSave(post.id);
                    }}
                    className={`transition hover:text-[#7F51F9] ${!canInteractWithFeed ? 'cursor-not-allowed opacity-60' : ''}`}
                    aria-label={post.saved ? 'Unsave post' : 'Save post'}
                  >
                    <img
                      src={post.saved ? SavedIconActive : SavedIcon}
                      alt="Save"
                      className="h-[24px] w-[24px]"
                    />
                  </button>
                </div>

                <div className="flex w-full flex-col items-start gap-[4px] px-[4px] pb-[6px]">
                  <p className="text-[16px] font-[700] leading-[30px] tracking-[-0.02em] text-[#FDFDFD]">
                    {post.authorName}
                  </p>
                  <p className="line-clamp-2 overflow-hidden text-[16px] font-[400] leading-[30px] tracking-[-0.02em] text-[#FDFDFD]">
                    {post.caption}
                  </p>
                  <button
                    type="button"
                    aria-disabled={!canInteractWithFeed}
                    onClick={() => {
                      if (showGuestToast()) return;
                      openPostModal(post);
                    }}
                    className={`text-[16px] font-[590] leading-[30px] tracking-[-0.02em] transition-all duration-300 ${!canInteractWithFeed ? 'cursor-not-allowed opacity-50' : ''}`}
                  >
                    <span
                      className={`inline-block transition-all duration-300 ${!canInteractWithFeed ? 'text-[#6B7280]' : 'text-[#7F51F9] group-hover:bg-[linear-gradient(90deg,_#ff4d6d_0%,_#ff8c42_14%,_#ffd166_28%,_#7fdc6f_42%,_#4cc9f0_56%,_#7F51F9_70%,_#ff4d6d_100%)] group-hover:bg-[length:400%_100%] group-hover:bg-clip-text group-hover:text-transparent group-hover:animate-[gradientShift_2s_ease_infinite]'}`}
                    >
                      Show more
                    </span>
                  </button>
                </div>
              </article>
            ))
          )}
        </div>
      </main>

      {/* Toast is rendered in the header next to the user name/avatar on desktop. Duplicate fixed toast removed. */}
      {likesModalShouldRender && (
        <div
          className={`fixed inset-0 z-[70] flex ${isMobile ? 'items-end justify-center' : 'items-center justify-center'} bg-black/70 transition-opacity duration-200 ${
            likesModalVisible ? 'opacity-100' : 'opacity-0 pointer-events-none'
          }`}
          role="dialog"
          aria-modal="true"
          aria-labelledby="likes-modal-title"
          onClick={closeLikesModal}
        >
          <div
            className={`relative z-50 flex flex-col ${isMobile ? 'overflow-visible rounded-[20px] bg-[#0A0D12] shadow-[0_24px_80px_rgba(0,0,0,0.45)] w-[min(92vw,420px)] max-w-[420px] max-h-[calc(100vh-32px)] mb-4' : 'overflow-hidden rounded-[16px] border border-[#181D27] bg-[#0A0D12] shadow-[0_40px_100px_rgba(0,0,0,0.55)] w-[548px] max-h-[530px]'} transition-all duration-200 ${
              likesModalVisible ? 'opacity-100 scale-100' : 'opacity-0 scale-[0.98]'
            }`}
            onClick={(event) => event.stopPropagation()}
          >
            <button
              type="button"
              onClick={closeLikesModal}
              className="absolute -top-8 right-6 z-50 flex h-10 w-10 items-center justify-center rounded-full bg-transparent p-0 text-[#FDFDFD] transition hover:scale-105"
              aria-label="Close likes modal"
            >
              <img src={CloseIcon} alt="Close" className="h-[20px] w-[20px]" />
            </button>

            <div className="px-[20px] py-[20px]">
              <p
                id="likes-modal-title"
                className="text-[20px] font-[700] leading-[34px] tracking-[-0.02em] text-[#FDFDFD]"
              >
                Likes
              </p>
            </div>

            <div className="flex-1 min-h-0 overflow-y-auto px-[20px] pb-[20px] pt-0">
              {isLoadingLikes ? (
                <div className="flex h-[180px] items-center justify-center text-[15px] font-[500] text-[#A4A7AE]">
                  Loading likes…
                </div>
              ) : likesModalError ? (
                <div className="flex h-[180px] items-center justify-center text-[15px] font-[500] text-[#F34E5A]">
                  {likesModalError}
                </div>
              ) : likesModalUsers.length === 0 ? (
                <div className="flex h-[180px] items-center justify-center text-[15px] font-[500] text-[#A4A7AE]">
                  No likes to show yet.
                </div>
              ) : (
                <div className="space-y-[20px]">
                  {likesModalUsers.map((user) => {
                    const isFollowing = isUserFollowing(user.username, user.isFollowedByMe);
                    const isCurrentProfile = currentUser?.username === user.username;

                    return (
                      <div
                        key={user.username}
                        className="flex w-full max-w-[508px] items-center justify-between gap-[52px] mx-auto"
                      >
                        <button
                          type="button"
                          onClick={() => {
                            closeLikesModal();
                            navigate(`/profile/${user.username}`, {
                              state: { profileUser: user },
                            });
                          }}
                          className="flex min-w-0 items-center gap-[8px] text-left"
                        >
                          <img
                            src={user.avatarUrl || JohnDoe3Avatar}
                            alt={user.name}
                            className="h-[48px] w-[48px] rounded-full object-cover"
                          />
                          <div className="flex min-w-0 flex-1 flex-col justify-center gap-[0px]">
                            <p className="truncate text-[14px] font-[700] leading-[28px] tracking-[-0.01em] text-[#FDFDFD]">
                              {user.name}
                            </p>
                            <p className="truncate text-[14px] font-[400] leading-[28px] tracking-[-0.02em] text-[#A4A7AE]">
                              @{user.username}
                            </p>
                          </div>
                        </button>

                        {isCurrentProfile ? (
                          <button
                            type="button"
                            className="flex h-[40px] min-w-[127px] items-center justify-center gap-[8px] rounded-full border border-[#181D27] px-[16px] text-[14px] font-[700] leading-[28px] tracking-[-0.02em] text-[#FDFDFD] transition hover:bg-[#0A0D12]"
                          >
                            You
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleToggleFollow(user)}
                            className={`flex h-[40px] min-w-[127px] items-center justify-center gap-[8px] rounded-full border border-[#181D27] px-[16px] text-[14px] font-[700] leading-[28px] tracking-[-0.02em] transition ${
                              isFollowing
                                ? 'bg-transparent text-[#FDFDFD] hover:bg-[#0A0D12]'
                                : 'bg-[#6936F2] text-[#FDFDFD] hover:bg-[#7F51F9]'
                            }`}
                          >
                            {isFollowing ? (
                              <>
                                <img
                                  src={FollowingIcon}
                                  alt="Following"
                                  className="h-[20px] w-[20px]"
                                />
                                <span>Following</span>
                              </>
                            ) : (
                              <span>Follow</span>
                            )}
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      <PostDetailModal
        isOpen={isModalOpen}
        onClose={closePostModal}
        post={activePost}
        onUpdatePost={handleUpdatePost}
        onToggleSave={handleToggleSave}
        onOpenLikesModal={openLikesModal}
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
          aria-disabled={!isLoggedIn}
          onClick={() => {
            if (showGuestToast()) return;
            navigate('/add-post');
          }}
          className={`flex h-[48px] w-[48px] items-center justify-center rounded-full bg-[#6936F2] transition-all duration-200 hover:scale-110 hover:bg-[#7F51F9] active:scale-95 ${!isLoggedIn ? 'cursor-not-allowed opacity-50' : ''}`}
        >
          <span className="text-[24px] font-light leading-none text-[#FDFDFD]">+</span>
        </button>

        <button
          type="button"
          onClick={() => {
            if (showGuestToast()) return;
            navigate('/profile');
          }}
          aria-disabled={!isLoggedIn}
          className={`flex h-[58px] w-[94px] flex-col items-center justify-center gap-[4px] rounded-full text-center transition-all duration-200 hover:scale-105 hover:text-[#7F51F9] active:scale-95 ${!isLoggedIn ? 'cursor-not-allowed opacity-50' : ''}`}
        >
          <img
            src={
              location.pathname === '/profile' || location.pathname.startsWith('/profile/')
                ? ProfileIconActive
                : ProfileIcon
            }
            alt="Profile"
            className="h-[24px] w-[24px] transition-all duration-300 ease-out"
            style={{
              opacity:
                location.pathname === '/profile' || location.pathname.startsWith('/profile/')
                  ? 1
                  : 0.8,
              transform:
                location.pathname === '/profile' || location.pathname.startsWith('/profile/')
                  ? 'scale(1)'
                  : 'scale(0.95)',
            }}
          />
          <span
            className={`text-[16px] leading-[30px] tracking-[-0.02em] transition-all duration-200 ${location.pathname === '/profile' || location.pathname.startsWith('/profile/') ? 'font-[700] text-[#7F51F9]' : 'font-[400] text-[#A4A7AE]'}`}
          >
            Profile
          </span>
        </button>
      </nav>
    </div>
  );
};

export default Timeline;
