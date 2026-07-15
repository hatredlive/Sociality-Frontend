import { useEffect, useRef, useState, type MouseEvent as ReactMouseEvent } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { ArrowLeft, Search } from 'lucide-react';
import LogoSocialityDesktop from '../assets/Design System/LogoSociality-Desktop.png';
import SearchMobile from '../assets/Design System/SearchMobile.png';
import CloseIcon from '../assets/Design System/CloseIcon.png';
import JohnDoe3Avatar from '../assets/Design System/JohnDoe3.jpg';
import HomeIcon from '../assets/Design System/HomeIcon.png';
import HomeIconActive from '../assets/Design System/HomeIcon_Active.png';
import ProfileIcon from '../assets/Design System/ProfileIcon.png';
import ProfileIconActive from '../assets/Design System/ProfileIcon_Active.png';
import ShareIcon from '../assets/Design System/ShareIcon.png';
import SavedIcon from '../assets/Design System/SavedIcon.png';
import SavedIconActive from '../assets/Design System/SavedIcon_Active.png';
import GalleryIcon from '../assets/Design System/GalleryIcon.png';
import GalleryIconActive from '../assets/Design System/GalleryIcon_Active.png';
import {
  clearSession,
  fetchMyPosts,
  fetchPostDetails,
  fetchMySavedPosts,
  getCurrentUser,
  getFollowingCount,
  savePost,
  searchUsers,
  syncCurrentUserFromServer,
  type SearchUserResult,
  type TimelinePost,
  unsavePost,
} from '../services/socialApi';
import AnimatedOdometer from '../components/ui/AnimatedOdometer';
import PostDetailModal from '../components/PostDetailModal';

const Profile = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [currentUser, setCurrentUser] = useState(getCurrentUser());
  const [activeTab, setActiveTab] = useState<'posts' | 'saved'>('posts');
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<SearchUserResult[]>([]);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isMobileSearchOpen, setIsMobileSearchOpen] = useState(false);
  const [isSearching, setIsSearching] = useState(false);
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
  const [followersCount, setFollowersCount] = useState(currentUser?.followersCount ?? 0);
  const [followingCount, setFollowingCount] = useState(
    currentUser?.followingCount ?? getFollowingCount()
  );
  const [postsCount, setPostsCount] = useState(currentUser?.postsCount ?? 0);
  const [likesCount, setLikesCount] = useState(currentUser?.likesCount ?? 0);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [confettiPieces, setConfettiPieces] = useState<
    Array<{
      id: number;
      side: 'left' | 'right';
      offset: string;
      delay: string;
      duration: string;
      width: string;
      height: string;
      color: string;
    }>
  >([]);
  const [profilePosts, setProfilePosts] = useState<TimelinePost[]>([]);
  const [animatedProfilePosts, setAnimatedProfilePosts] = useState<TimelinePost[]>([]);
  const [savedPosts, setSavedPosts] = useState<TimelinePost[]>([]);
  const [postsLoading, setPostsLoading] = useState(false);
  const [activePost, setActivePost] = useState<TimelinePost | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [hasLoadedPosts, setHasLoadedPosts] = useState(false);
  const [isBottomNavVisible, setIsBottomNavVisible] = useState(true);
  const [isSharePopoverOpen, setIsSharePopoverOpen] = useState(false);
  const [shareFeedback, setShareFeedback] = useState<string | null>(null);
  const lastScrollYRef = useRef(0);
  const hasLoadedPostsRef = useRef(false);
  const pendingRequestsRef = useRef<Record<number, boolean>>({});
  const shareButtonRef = useRef<HTMLButtonElement | null>(null);
  const sharePopoverRef = useRef<HTMLDivElement | null>(null);
  const isLoggedIn = Boolean(currentUser);

  useEffect(() => {
    if (!currentUser) {
      navigate('/login');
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
          text: currentUser?.name
            ? `Check ${currentUser.name} on NexConnect`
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
    if (!searchQuery.trim()) {
      return;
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
    const syncUser = async () => {
      const serverUser = await syncCurrentUserFromServer();
      const nextUser = serverUser ?? getCurrentUser();
      const isInitialLoad = !hasLoadedPostsRef.current;

      if (isInitialLoad) {
        setPostsLoading(true);
      }

      try {
        const [nextPosts, nextSavedPosts] = await Promise.all([
          fetchMyPosts(),
          fetchMySavedPosts(),
        ]);

        setCurrentUser(nextUser);
        setFollowersCount(nextUser?.followersCount ?? 0);
        setFollowingCount(nextUser?.followingCount ?? getFollowingCount());
        setPostsCount(nextUser?.postsCount ?? nextPosts.length);
        setLikesCount(nextUser?.likesCount ?? 0);
        setProfilePosts(nextPosts);
        setAnimatedProfilePosts(nextPosts);
        setSavedPosts(nextSavedPosts);

        if (isInitialLoad) {
          hasLoadedPostsRef.current = true;
          setHasLoadedPosts(true);
        }
      } finally {
        if (isInitialLoad) {
          setPostsLoading(false);
        }
      }
    };
    const syncFollowingCount = () => {
      const nextUser = getCurrentUser();
      setFollowersCount(nextUser?.followersCount ?? 0);
      setFollowingCount(nextUser?.followingCount ?? getFollowingCount());
    };
    void syncUser();
    syncFollowingCount();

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
        setAnimatedProfilePosts((previous) =>
          previous.map((post) => (post.id === detail.postId ? { ...post, saved: nextSaved } : post))
        );
        setSavedPosts((previous) =>
          nextSaved
            ? previous.some((post) => post.id === detail.postId)
              ? previous.map((post) =>
                  post.id === detail.postId ? { ...post, saved: true } : post
                )
              : detail.post
                ? [...previous, { ...detail.post, saved: true }]
                : previous
            : previous.filter((post) => post.id !== detail.postId)
        );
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
          post?: TimelinePost;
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
        setAnimatedProfilePosts((previous) =>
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
        setSavedPosts((previous) =>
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

    const handleProfileUpdated = () => {
      syncUser();
      syncFollowingCount();
    };

    const handlePostDeletedEvent = (event: Event) => {
      try {
        const detail = (event as CustomEvent).detail as { postId?: number };
        if (typeof detail?.postId !== 'number') return;

        setProfilePosts((previous) => previous.filter((post) => post.id !== detail.postId));
        setAnimatedProfilePosts((previous) => previous.filter((post) => post.id !== detail.postId));
        setSavedPosts((previous) => previous.filter((post) => post.id !== detail.postId));
        setActivePost((previous) => (previous && previous.id === detail.postId ? null : previous));
        setPostsCount((previous) => Math.max(0, previous - 1));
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
    window.addEventListener('sociality-follow-state-changed', syncFollowingCount);
    window.addEventListener('storage', syncFollowingCount);
    window.addEventListener('sociality-profile-updated', handleProfileUpdated);
    window.addEventListener('sociality-post-created', handleProfileUpdated);

    return () => {
      window.removeEventListener('sociality-post-saved', handlePostSavedEvent as EventListener);
      window.removeEventListener('sociality-post-liked', handlePostLikedEvent as EventListener);
      window.removeEventListener('sociality-post-deleted', handlePostDeletedEvent as EventListener);
      window.removeEventListener('sociality-toast', handleGlobalToast as EventListener);
      window.removeEventListener('sociality-follow-state-changed', syncFollowingCount);
      window.removeEventListener('storage', syncFollowingCount);
      window.removeEventListener('sociality-profile-updated', handleProfileUpdated);
      window.removeEventListener('sociality-post-created', handleProfileUpdated);
    };
  }, []);

  useEffect(() => {
    if (profilePosts.length === 0) {
      return undefined;
    }

    const intervalId = window.setInterval(() => {
      setAnimatedProfilePosts((previousPosts) => {
        let totalLikeDelta = 0;

        const nextPosts = previousPosts.map((post) => {
          const likeDelta = Math.random() < 0.32 ? 1 : 0;
          const commentDelta = Math.random() < 0.2 ? 1 : 0;
          const shareDelta = Math.random() < 0.15 ? 1 : 0;

          totalLikeDelta += likeDelta;

          return {
            ...post,
            likeCount: post.likeCount + likeDelta,
            commentCount: post.commentCount + commentDelta,
            shareCount: post.shareCount + shareDelta,
          };
        });

        if (totalLikeDelta > 0) {
          setLikesCount((previousLikes) => previousLikes + totalLikeDelta);
        }

        return nextPosts;
      });
    }, 4200);

    return () => window.clearInterval(intervalId);
  }, [profilePosts]);

  useEffect(() => {
    const shouldShowProfileToast = location.state?.profileUpdated === true;
    const shouldShowPostToast = location.state?.postCreated === true;

    if (!shouldShowProfileToast && !shouldShowPostToast) {
      return;
    }

    const nextMessage = shouldShowPostToast ? 'Success Post' : 'Profile updated successfully';
    const timer = window.setTimeout(() => {
      setToastMessage(nextMessage);
    }, 0);

    const hideTimer = window.setTimeout(() => {
      setToastMessage(null);
    }, 2400);

    if (shouldShowPostToast) {
      const nextConfetti = Array.from({ length: 18 }, (_, index) => ({
        id: Date.now() + index,
        side: index % 2 === 0 ? 'left' : 'right',
        offset: `${6 + (index % 6) * 12}%`,
        delay: `${index * 35}ms`,
        duration: `${1.4 + (index % 4) * 0.2}s`,
        width: `${6 + (index % 3) * 4}px`,
        height: `${10 + (index % 3) * 4}px`,
        color: index % 2 === 0 ? '#FFFFFF' : '#7F51F9',
      })) as Array<{
        id: number;
        side: 'left' | 'right';
        offset: string;
        delay: string;
        duration: string;
        width: string;
        height: string;
        color: string;
      }>;

      window.setTimeout(() => {
        setConfettiPieces(nextConfetti);
      }, 0);
      const confettiTimer = window.setTimeout(() => {
        setConfettiPieces([]);
      }, 2200);

      return () => {
        window.clearTimeout(timer);
        window.clearTimeout(hideTimer);
        window.clearTimeout(confettiTimer);
      };
    }

    return () => {
      window.clearTimeout(timer);
      window.clearTimeout(hideTimer);
    };
  }, [location.state]);

  useEffect(() => {
    if (!toastMessage) return;

    const timeoutId = window.setTimeout(() => setToastMessage(null), 2200);
    return () => window.clearTimeout(timeoutId);
  }, [toastMessage]);

  const isProfileRoute = location.pathname === '/profile';

  const openPostModal = (post: TimelinePost) => {
    const savedPost = savedPosts.find((p) => p.id === post.id);
    const profilePost = profilePosts.find((p) => p.id === post.id);
    const sourcePost = {
      ...post,
      ...(profilePost ?? {}),
      ...(savedPost ?? {}),
    };

    const mergedLikedByMe = (() => {
      try {
        const raw = localStorage.getItem('sociality_likes');
        const map = raw ? JSON.parse(raw) : {};
        if (map && map[post.id]) return true;
      } catch {
        // ignore
      }

      return Boolean(post.likedByMe || profilePost?.likedByMe || savedPost?.likedByMe);
    })();
    const mergedSaved = Boolean(post.saved || profilePost?.saved || savedPost?.saved);
    const mergedLikeCount = Math.max(
      post.likeCount,
      profilePost?.likeCount ?? 0,
      savedPost?.likeCount ?? 0
    );
    const mergedCommentCount = Math.max(
      post.commentCount,
      profilePost?.commentCount ?? 0,
      savedPost?.commentCount ?? 0
    );
    const mergedShareCount = Math.max(
      post.shareCount,
      profilePost?.shareCount ?? 0,
      savedPost?.shareCount ?? 0
    );
    const mergedSavedCount = Math.max(
      post.savedCount,
      profilePost?.savedCount ?? 0,
      savedPost?.savedCount ?? 0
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

    // Background refresh: if merged liked state is false but savedPost may lack
    // authoritative info, fetch details and update modal if user actually liked it.
    (async () => {
      try {
        if (savedPost && !mergedLikedByMe) {
          const fetched = await fetchPostDetails(post.id, savedPost ?? undefined);
          if (fetched && fetched.likedByMe) {
            const next = { ...sourcePost, ...fetched, saved: true } as TimelinePost;
            setActivePost(next);
            setSavedPosts((previous) =>
              previous.map((p) => (p.id === next.id ? { ...p, ...next } : p))
            );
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
    setAnimatedProfilePosts((previous) =>
      previous.map((existing) => (existing.id === updatedPost.id ? updatedPost : existing))
    );
    setSavedPosts((previous) =>
      previous.map((existing) => (existing.id === updatedPost.id ? updatedPost : existing))
    );

    setSavedPosts((previous) => {
      if (previous.some((post) => post.id === updatedPost.id)) {
        return previous.map((post) =>
          post.id === updatedPost.id ? { ...post, ...updatedPost } : post
        );
      }
      return previous;
    });
  };

  const handleToggleSave = async (postId: number, postData?: TimelinePost) => {
    const currentPost =
      activePost ||
      profilePosts.find((post) => post.id === postId) ||
      savedPosts.find((post) => post.id === postId) ||
      postData;

    if (!currentPost) return;

    const nextSaved = !currentPost.saved;
    const previousProfilePosts = profilePosts;
    const previousAnimatedProfilePosts = animatedProfilePosts;
    const previousSavedPosts = savedPosts;
    const previousActivePost = activePost;

    setProfilePosts((previous) =>
      previous.map((post) => (post.id !== postId ? post : { ...post, saved: nextSaved }))
    );
    setAnimatedProfilePosts((previous) =>
      previous.map((post) => (post.id !== postId ? post : { ...post, saved: nextSaved }))
    );

    setSavedPosts((previous) => {
      if (nextSaved) {
        if (previous.some((post) => post.id === postId)) {
          return previous.map((post) => (post.id !== postId ? post : { ...post, saved: true }));
        }

        return [...previous, { ...currentPost, saved: true }];
      }

      return previous.filter((post) => post.id !== postId);
    });

    setActivePost((previous) =>
      previous && previous.id === postId ? { ...previous, saved: nextSaved } : previous
    );

    // Do not auto-close modal when unsaving from Saved tab; keep it open so user can re-save immediately.

    // Fire-and-forget the network call to make UI feel instant.
    // Use pendingRequests to ignore out-of-order responses and avoid race conditions.
    pendingRequestsRef.current = pendingRequestsRef.current || {};
    pendingRequestsRef.current[postId] = nextSaved;

    if (nextSaved) {
      savePost(postId)
        .then((success) => {
          const last = pendingRequestsRef.current[postId];
          if (last !== nextSaved) return; // ignore stale response
          delete pendingRequestsRef.current[postId];
          if (!success) {
            setProfilePosts(previousProfilePosts);
            setAnimatedProfilePosts(previousAnimatedProfilePosts);
            setSavedPosts(previousSavedPosts);
            setActivePost(previousActivePost);
            setToastMessage('Unable to sync saved post with NexConnect');
          }
        })
        .catch(() => {
          const last = pendingRequestsRef.current[postId];
          if (last !== nextSaved) return;
          delete pendingRequestsRef.current[postId];
          setProfilePosts(previousProfilePosts);
          setAnimatedProfilePosts(previousAnimatedProfilePosts);
          setSavedPosts(previousSavedPosts);
          setActivePost(previousActivePost);
          setToastMessage('Unable to sync saved post with NexConnect');
        });
    } else {
      unsavePost(postId)
        .then((success) => {
          const last = pendingRequestsRef.current[postId];
          if (last !== nextSaved) return;
          delete pendingRequestsRef.current[postId];
          if (!success) {
            setProfilePosts(previousProfilePosts);
            setAnimatedProfilePosts(previousAnimatedProfilePosts);
            setSavedPosts(previousSavedPosts);
            setActivePost(previousActivePost);
            setToastMessage('Unable to sync saved post with NexConnect');
            if (previousActivePost) {
              setActivePost(previousActivePost);
              setIsModalOpen(true);
            }
          }
        })
        .catch(() => {
          const last = pendingRequestsRef.current[postId];
          if (last !== nextSaved) return;
          delete pendingRequestsRef.current[postId];
          setProfilePosts(previousProfilePosts);
          setAnimatedProfilePosts(previousAnimatedProfilePosts);
          setSavedPosts(previousSavedPosts);
          setActivePost(previousActivePost);
          setToastMessage('Unable to sync saved post with NexConnect');
          if (previousActivePost) {
            setActivePost(previousActivePost);
            setIsModalOpen(true);
          }
        });
    }

    // Immediate UI feedback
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

  const handleUserMenuAction = (action: 'profile' | 'logout') => {
    setIsUserMenuOpen(false);

    if (action === 'logout') {
      clearSession();
      navigate('/login');
      return;
    }

    navigate('/profile');
  };

  return (
    <div className="min-h-screen bg-black text-white">
      <style>{`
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

        @keyframes confettiFallLeft {
          0% {
            opacity: 0;
            transform: translate3d(0, -20px, 0) rotate(0deg);
          }
          10% {
            opacity: 1;
          }
          100% {
            opacity: 0;
            transform: translate3d(-140px, 110vh, 0) rotate(-540deg);
          }
        }

        @keyframes confettiFallRight {
          0% {
            opacity: 0;
            transform: translate3d(0, -20px, 0) rotate(0deg);
          }
          10% {
            opacity: 1;
          }
          100% {
            opacity: 0;
            transform: translate3d(140px, 110vh, 0) rotate(540deg);
          }
        }
      `}</style>
      {confettiPieces.length > 0 && (
        <div className="pointer-events-none fixed inset-0 z-[55] overflow-hidden">
          {confettiPieces.map((piece) => (
            <div
              key={piece.id}
              className="absolute top-0 rounded-[2px]"
              style={{
                [piece.side === 'left' ? 'left' : 'right']: piece.offset,
                width: piece.width,
                height: piece.height,
                backgroundColor: piece.color,
                animation: `${piece.side === 'left' ? 'confettiFallLeft' : 'confettiFallRight'} ${piece.duration} ease-out forwards`,
                animationDelay: piece.delay,
              }}
            />
          ))}
        </div>
      )}

      <header className="sticky top-0 relative z-20 border-b border-[#181D27] bg-black/95 backdrop-blur overflow-visible">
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
                  {currentUser?.username || currentUser?.name || 'Profile'}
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
                onChange={(event) => {
                  const nextValue = event.target.value;
                  setSearchQuery(nextValue);

                  if (!nextValue.trim()) {
                    setSearchResults([]);
                    setIsSearchOpen(false);
                    return;
                  }

                  setIsSearchOpen(true);
                }}
                onFocus={() => setIsSearchOpen(Boolean(searchQuery.trim()))}
                onBlur={() => window.setTimeout(() => setIsSearchOpen(false), 120)}
                placeholder="Search"
                className="w-full min-w-0 bg-transparent text-[14px] leading-[28px] tracking-[-0.02em] text-[#FDFDFD] outline-none placeholder:text-[#535862]"
              />
            </div>

            {isSearchOpen && (
              <div className="absolute left-0 top-[56px] z-30 box-border flex min-h-[195px] w-[491px] flex-col items-start rounded-[20px] border border-[#181D27] bg-[#0A0D12] p-[20px] shadow-[0_20px_60px_rgba(0,0,0,0.45)]">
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
                <span className="hidden sm:block max-w-[140px] whitespace-nowrap text-left text-[16px] font-[700] leading-[30px] tracking-[-0.02em] text-[#FDFDFD]">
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
          <div className="flex w-full flex-col gap-[12px] bg-black px-[4px] py-[8px] sm:flex-row sm:items-start sm:justify-between sm:gap-[16px]">
            <div className="flex flex-col items-start gap-[16px]">
              <div className="flex items-start gap-[20px]">
                <img
                  src={currentUser?.avatarUrl || JohnDoe3Avatar}
                  alt={currentUser?.name || 'John Doe'}
                  className="mt-[2px] h-[64px] w-[64px] shrink-0 rounded-full object-cover"
                />
                <div className="flex min-w-0 max-w-[420px] flex-col items-start gap-[2px]">
                  <h2 className="text-[16px] font-[700] leading-[30px] tracking-[-0.02em] text-[#FDFDFD]">
                    {currentUser?.name || 'John Doe'}
                  </h2>
                  <p className="text-[16px] font-[400] leading-[30px] tracking-[-0.02em] text-[#FDFDFD]">
                    @{currentUser?.username || 'johndoe'}
                  </p>
                  {/* Profile content toast removed — header/navbar toast is used instead */}
                </div>
              </div>

              {currentUser?.bio ? (
                <p
                  className="w-full max-w-[812px] text-[16px] font-[400] leading-[30px] tracking-[-0.02em] text-[#FDFDFD]"
                  style={{
                    fontFamily: 'SF Pro, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
                    fontStyle: 'normal',
                    fontWeight: 400,
                    letterSpacing: '-0.02em',
                  }}
                >
                  {currentUser.bio}
                </p>
              ) : null}
            </div>

            <div className="flex w-full items-center gap-[12px] sm:w-auto">
              <button
                type="button"
                onClick={() => navigate('/update-profile')}
                className="flex h-[48px] flex-1 items-center justify-center rounded-full border border-[#181D27] bg-transparent px-[16px] text-[16px] font-[700] leading-[30px] tracking-[-0.02em] text-[#FDFDFD] transition hover:bg-[#0A0D12] sm:flex-none"
              >
                Edit Profile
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

          <div className="flex w-full flex-col bg-black px-[4px] py-[8px]">
            <div className="mb-[16px] flex items-center justify-between gap-[16px] bg-transparent px-[4px] py-[4px]">
              <div className="flex flex-1 flex-col items-center">
                <AnimatedOdometer
                  value={postsCount}
                  className="text-[20px] font-[700] leading-[34px] tracking-[-0.02em] text-[#FDFDFD]"
                />
                <span className="text-[14px] font-[400] leading-[24px] tracking-[-0.02em] text-[#A4A7AE]">
                  Post
                </span>
              </div>
              <button
                type="button"
                onClick={() => navigate('/follow-list', { state: { mode: 'followers' } })}
                className="flex flex-1 flex-col items-center transition hover:text-[#6936F2]"
              >
                <AnimatedOdometer
                  value={followersCount}
                  className="text-[20px] font-[700] leading-[34px] tracking-[-0.02em] text-[#FDFDFD] transition hover:text-[#6936F2]"
                />
                <span className="text-[14px] font-[400] leading-[24px] tracking-[-0.02em] text-[#A4A7AE] transition hover:text-[#6936F2]">
                  Followers
                </span>
              </button>
              <button
                type="button"
                onClick={() => navigate('/follow-list', { state: { mode: 'following' } })}
                className="flex flex-1 flex-col items-center transition hover:text-[#6936F2]"
              >
                <AnimatedOdometer
                  value={followingCount}
                  className="text-[20px] font-[700] leading-[34px] tracking-[-0.02em] text-[#FDFDFD] transition hover:text-[#6936F2]"
                />
                <span className="text-[14px] font-[400] leading-[24px] tracking-[-0.02em] text-[#A4A7AE] transition hover:text-[#6936F2]">
                  Following
                </span>
              </button>
              <div className="flex flex-1 flex-col items-center">
                <AnimatedOdometer
                  value={likesCount}
                  className="text-[20px] font-[700] leading-[34px] tracking-[-0.02em] text-[#FDFDFD]"
                />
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
                onClick={() => setActiveTab('saved')}
                className={`flex flex-1 items-center justify-center gap-[12px] px-[24px] py-[12px] transition ${
                  activeTab === 'saved'
                    ? 'border-b-[2px] border-[#FDFDFD] text-[#FDFDFD]'
                    : 'border-b border-[#181D27] text-[#A4A7AE]'
                }`}
              >
                <img
                  src={activeTab === 'saved' ? SavedIconActive : SavedIcon}
                  alt="Saved"
                  className="h-[20px] w-[20px]"
                />
                <span
                  className={`text-[16px] leading-[30px] tracking-[-0.02em] ${activeTab === 'saved' ? 'font-[700]' : 'font-[510]'}`}
                >
                  Saved
                </span>
              </button>
            </div>

            {activeTab === 'posts' ? (
              postsLoading && !hasLoadedPosts ? (
                <div className="grid w-full grid-cols-3 gap-[4px] py-[8px]">
                  {Array.from({ length: 6 }).map((_, index) => (
                    <div
                      key={`profile-skeleton-${index}`}
                      className="aspect-square animate-pulse rounded-[6px] border border-[#181D27] bg-[#111827]"
                    />
                  ))}
                </div>
              ) : profilePosts.length > 0 ? (
                <div className="grid w-full grid-cols-3 gap-[4px]">
                  {animatedProfilePosts.map((post) => (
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
                      Your story starts here
                    </h3>
                    <p className="text-[16px] font-[400] leading-[30px] tracking-[-0.02em] text-[#A4A7AE]">
                      Share your first post and let the world see your moments, passions, and
                      memories. Make this space truly yours.
                    </p>
                    <button
                      type="button"
                      onClick={() => navigate('/add-post')}
                      className="mt-[8px] flex h-[48px] items-center justify-center rounded-full bg-[#6936F2] px-[24px] text-[16px] font-[700] leading-[30px] tracking-[-0.02em] text-[#FDFDFD] shadow-[0_0_0_1px_rgba(255,255,255,0.08)] transition-all duration-300 ease-out hover:-translate-y-0.5 hover:scale-[1.02] hover:bg-[#7F51F9] hover:shadow-[0_12px_30px_rgba(105,54,242,0.35)] active:scale-95"
                    >
                      Share your first post
                    </button>
                  </div>
                </div>
              )
            ) : savedPosts.length > 0 ? (
              <div className="grid w-full grid-cols-3 gap-[4px]">
                {savedPosts.map((post) => (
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
                    No saved posts yet
                  </h3>
                  <p className="text-[16px] font-[400] leading-[30px] tracking-[-0.02em] text-[#A4A7AE]">
                    Save posts you love and they will appear here whenever you are ready.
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
            src={isProfileRoute ? ProfileIconActive : ProfileIcon}
            alt="Profile"
            className="h-[24px] w-[24px] transition-all duration-300 ease-out"
            style={{
              opacity: isProfileRoute ? 1 : 0.8,
              transform: isProfileRoute ? 'scale(1)' : 'scale(0.95)',
            }}
          />
          <span
            className={`text-[16px] leading-[30px] tracking-[-0.02em] transition-all duration-200 ${isProfileRoute ? 'font-[700] text-[#7F51F9]' : 'font-[400] text-[#A4A7AE]'}`}
          >
            Profile
          </span>
        </button>
      </nav>
    </div>
  );
};

export default Profile;
