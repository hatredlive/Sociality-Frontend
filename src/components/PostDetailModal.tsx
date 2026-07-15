import { useEffect, useLayoutEffect, useRef, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import CloseIcon from '../assets/Design System/CloseIcon.png';
import EmojiIcon from '../assets/Design System/EmojiIcon.png';
import JohnDoe3Avatar from '../assets/Design System/JohnDoe3.jpg';
import LikedIcon from '../assets/Design System/LikedIcon.png';
import LikedIconActiveRed from '../assets/Design System/LikedIcon_ActiveRed.png';
import CommentIcon from '../assets/Design System/CommentIcon.png';
import ShareIcon from '../assets/Design System/ShareIcon.png';
import SavedIcon from '../assets/Design System/SavedIcon.png';
import SavedIconActive from '../assets/Design System/SavedIcon_Active.png';
import AnimatedOdometer from './ui/AnimatedOdometer';
import FloatingHeart from './ui/FloatingHeart';
import {
  createPostComment,
  deletePost,
  deletePostComment,
  fetchPostComments,
  fetchPostDetails,
  getCurrentUser,
  likePost,
  unlikePost,
  type PostComment,
  type TimelinePost,
} from '../services/socialApi';

const emojiOptions = [
  '😀',
  '😅',
  '🥰',
  '😇',
  '🙂',
  '😋',
  '🤪',
  '🤐',
  '😏',
  '🤗',
  '😪',
  '🙄',
  '🤫',
  '😴',
  '🥵',
  '😫',
  '😭',
  '😱',
];

type CommentItem = PostComment;

type PostDetailModalProps = {
  isOpen: boolean;
  onClose: () => void;
  post: TimelinePost | null;
  onUpdatePost?: (post: TimelinePost) => void;
  onToggleSave?: (postId: number, post?: TimelinePost) => void;
  onOpenLikesModal?: (post: TimelinePost) => void;
};

const PostDetailModal = ({
  isOpen,
  onClose,
  post,
  onUpdatePost,
  onToggleSave,
  onOpenLikesModal,
}: PostDetailModalProps) => {
  const navigate = useNavigate();
  const [comments, setComments] = useState<CommentItem[]>([]);
  const [draft, setDraft] = useState('');
  const [isLoadingComments, setIsLoadingComments] = useState(false);
  const [isSubmittingComment, setIsSubmittingComment] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [deletingCommentId, setDeletingCommentId] = useState<number | null>(null);
  const [shouldRender, setShouldRender] = useState(isOpen);
  const [isVisible, setIsVisible] = useState(false);
  const [isClosing, setIsClosing] = useState(false);
  const [detailPost, setDetailPost] = useState<TimelinePost | null>(post);
  const isSaved = detailPost?.saved ?? post?.saved ?? false;

  const currentUser = getCurrentUser();
  const [isTogglingLike, setIsTogglingLike] = useState(false);
  const [isUnlikeAnimating, setIsUnlikeAnimating] = useState(false);
  const [showFloatingHeart, setShowFloatingHeart] = useState(false);
  const [isEmojiPickerOpen, setIsEmojiPickerOpen] = useState(false);
  const [isEmojiPickerClosing, setIsEmojiPickerClosing] = useState(false);
  const [isEmojiPickerVisible, setIsEmojiPickerVisible] = useState(false);
  const [isSharePopoverOpen, setIsSharePopoverOpen] = useState(false);
  const [shareFeedback, setShareFeedback] = useState<string | null>(null);
  const [isPostMenuOpen, setIsPostMenuOpen] = useState(false);
  const [isDeletingPost, setIsDeletingPost] = useState(false);
  const [isMobileCommentMenuOpen, setIsMobileCommentMenuOpen] = useState(false);
  const commentInputRef = useRef<HTMLInputElement | null>(null);
  const mobileCommentMenuRef = useRef<HTMLDivElement | null>(null);
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 768px)');
    const update = () => setIsMobile(mq.matches);
    update();
    mq.addEventListener?.('change', update);
    window.addEventListener('resize', update);
    return () => {
      mq.removeEventListener?.('change', update);
      window.removeEventListener('resize', update);
    };
  }, []);
  const emojiButtonRef = useRef<HTMLButtonElement | null>(null);
  const emojiPickerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!isMobileCommentMenuOpen) {
      return;
    }

    const handleOutsideClick = (event: MouseEvent) => {
      const target = event.target as Node;
      if (
        mobileCommentMenuRef.current?.contains(target) ||
        emojiButtonRef.current?.contains(target)
      ) {
        return;
      }
      setIsMobileCommentMenuOpen(false);
    };

    document.addEventListener('mousedown', handleOutsideClick);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
    };
  }, [isMobileCommentMenuOpen]);
  const onUpdatePostRef = useRef(onUpdatePost);
  const postRef = useRef(post);
  const postId = post?.id ?? null;

  const syncShareCount = (postValue: TimelinePost) => ({
    ...postValue,
    shareCount: Math.max(postValue.shareCount ?? 0, postValue.likeCount ?? 0),
  });

  useEffect(() => {
    onUpdatePostRef.current = onUpdatePost;
  }, [onUpdatePost]);

  useEffect(() => {
    postRef.current = post;
  }, [post]);

  useEffect(() => {
    if (!isOpen || !post) {
      return;
    }

    const frameId = window.requestAnimationFrame(() => {
      setDetailPost(post);
    });

    return () => {
      window.cancelAnimationFrame(frameId);
    };
  }, [isOpen, post]);

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    if (!isOpen || postId === null) {
      return;
    }

    let isActive = true;

    const loadData = async () => {
      setComments([]);
      setIsLoadingComments(true);
      setErrorMessage(null);

      try {
        const currentPost = postRef.current;
        const [nextComments, nextPost] = await Promise.all([
          fetchPostComments(postId),
          fetchPostDetails(postId, currentPost ?? undefined),
        ]);

        if (!isActive) {
          return;
        }

        setComments(nextComments);
        if (nextPost) {
          const mergedPost = syncShareCount({
            ...nextPost,
            likedByMe:
              currentPost?.likedByMe && !nextPost.likedByMe
                ? currentPost.likedByMe
                : nextPost.likedByMe,
            saved: currentPost?.saved && !nextPost.saved ? currentPost.saved : nextPost.saved,
          });

          setDetailPost(mergedPost);
          onUpdatePostRef.current?.(mergedPost);
        }
      } catch {
        if (!isActive) {
          return;
        }
        setErrorMessage('Unable to load comments or post details from NexConnect right now.');
      } finally {
        if (isActive) {
          setIsLoadingComments(false);
        }
      }
    };

    void loadData();

    return () => {
      isActive = false;
    };
  }, [isOpen, postId]);

  useLayoutEffect(() => {
    let openFrameId: number | null = null;
    let closeFrameId: number | null = null;
    let timeoutId: number | null = null;

    if (isOpen) {
      openFrameId = window.requestAnimationFrame(() => {
        setShouldRender(true);
        setIsClosing(false);
        setIsVisible(false);
      });

      return () => {
        if (openFrameId !== null) {
          window.cancelAnimationFrame(openFrameId);
        }
      };
    }

    if (!shouldRender) {
      return;
    }

    closeFrameId = window.requestAnimationFrame(() => {
      setIsClosing(true);
      setIsVisible(false);
    });

    timeoutId = window.setTimeout(() => {
      setShouldRender(false);
      setIsClosing(false);
    }, 220);

    return () => {
      if (closeFrameId !== null) {
        window.cancelAnimationFrame(closeFrameId);
      }
      if (timeoutId !== null) {
        window.clearTimeout(timeoutId);
      }
    };
  }, [isOpen, shouldRender]);

  useEffect(() => {
    if (!shouldRender || !isOpen) {
      return;
    }

    const id = window.requestAnimationFrame(() => {
      setIsVisible(true);
    });

    return () => {
      window.cancelAnimationFrame(id);
    };
  }, [shouldRender, isOpen]);

  useEffect(() => {
    if (!isEmojiPickerOpen) {
      return;
    }

    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Node;
      if (emojiPickerRef.current?.contains(target) || emojiButtonRef.current?.contains(target)) {
        return;
      }
      setIsEmojiPickerClosing(true);
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isEmojiPickerOpen]);

  useEffect(() => {
    if (!isEmojiPickerClosing) {
      return;
    }

    const timeout = window.setTimeout(() => {
      setIsEmojiPickerOpen(false);
      setIsEmojiPickerClosing(false);
    }, 200);

    return () => {
      window.clearTimeout(timeout);
    };
  }, [isEmojiPickerClosing]);

  useEffect(() => {
    if (!isEmojiPickerOpen) {
      const frameId = window.requestAnimationFrame(() => {
        setIsEmojiPickerVisible(false);
      });
      return () => {
        window.cancelAnimationFrame(frameId);
      };
    }

    return undefined;
  }, [isEmojiPickerOpen]);

  useEffect(() => {
    if (!isSharePopoverOpen) {
      return;
    }

    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Node;
      if (!(target instanceof HTMLElement)) {
        return;
      }

      if (target.closest('[data-share-popover]')) {
        return;
      }

      setIsSharePopoverOpen(false);
      setShareFeedback(null);
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isSharePopoverOpen]);

  useEffect(() => {
    if (!isPostMenuOpen) {
      return;
    }

    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Node;
      if (!(target instanceof HTMLElement)) {
        return;
      }

      if (target.closest('[data-post-menu]')) {
        return;
      }

      setIsPostMenuOpen(false);
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isPostMenuOpen]);

  useEffect(() => {
    if (!isEmojiPickerOpen) {
      const frameId = window.requestAnimationFrame(() => {
        setIsEmojiPickerVisible(false);
      });
      return () => {
        window.cancelAnimationFrame(frameId);
      };
    }

    const frameId = window.requestAnimationFrame(() => {
      setIsEmojiPickerVisible(true);
    });

    return () => {
      window.cancelAnimationFrame(frameId);
    };
  }, [isEmojiPickerOpen]);

  const handleRequestClose = () => {
    if (isClosing) return;
    setIsClosing(true);
    setIsVisible(false);
    window.setTimeout(() => {
      onClose();
    }, 220);
  };

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !isClosing) {
        setIsClosing(true);
        setIsVisible(false);
        window.setTimeout(() => {
          onClose();
        }, 220);
      }
    };

    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, isClosing, onClose]);

  const activePost = detailPost ?? post;
  const visibleShareCount = Math.max(activePost?.shareCount ?? 0, activePost?.likeCount ?? 0);
  const isOwnPost = Boolean(
    currentUser &&
    activePost &&
    ((activePost.username &&
      currentUser.username.trim().toLowerCase() === activePost.username.trim().toLowerCase()) ||
      currentUser.name.trim().toLowerCase() === activePost.authorName.trim().toLowerCase())
  );

  if (!shouldRender || !activePost) {
    return null;
  }

  const getShareUrl = () => {
    if (typeof window === 'undefined' || !activePost) {
      return '';
    }

    return `${window.location.origin}/post/${activePost.id}`;
  };

  const handleCopyLink = async () => {
    const shareUrl = getShareUrl();

    if (!shareUrl) {
      return;
    }

    try {
      await navigator.clipboard.writeText(shareUrl);
      setShareFeedback('Link copied');
    } catch {
      setShareFeedback('Copy failed');
    }
  };

  const handleShare = async () => {
    const shareUrl = getShareUrl();

    if (!shareUrl) {
      return;
    }

    if (typeof navigator !== 'undefined' && 'share' in navigator) {
      try {
        await navigator.share({
          title: 'NexConnect',
          text: activePost?.caption || 'Check this post on NexConnect',
          url: shareUrl,
        });
        setShareFeedback('Shared');
      } catch {
        await handleCopyLink();
      }
    } else {
      await handleCopyLink();
    }
  };

  const handleSubmitComment = async (event: FormEvent) => {
    event.preventDefault();
    const trimmed = draft.trim();

    if (!trimmed || !activePost) {
      return;
    }

    setIsSubmittingComment(true);
    setErrorMessage(null);

    try {
      const createdComment = await createPostComment(activePost.id, trimmed);

      if (createdComment) {
        const nextPost = syncShareCount({
          ...activePost,
          commentCount: activePost.commentCount + 1,
        });

        setComments((previous) => [createdComment, ...previous]);
        setDetailPost(nextPost);
        onUpdatePost?.(nextPost);
      } else {
        const nextComments = await fetchPostComments(activePost.id);
        setComments(nextComments);
        const nextPost = syncShareCount({
          ...activePost,
          commentCount: nextComments.length,
        });
        setDetailPost(nextPost);
        onUpdatePost?.(nextPost);
      }

      setDraft('');
    } catch {
      setErrorMessage('Your comment could not be sent to NexConnect.');
    } finally {
      setIsSubmittingComment(false);
    }
  };

  const insertEmoji = (emoji: string) => {
    const input = commentInputRef.current;
    setDraft((current) => {
      if (!input) {
        return `${current}${emoji}`;
      }
      const start = input.selectionStart ?? current.length;
      const end = input.selectionEnd ?? start;
      const next = `${current.slice(0, start)}${emoji}${current.slice(end)}`;
      window.setTimeout(() => {
        input.focus();
        const caretPosition = start + emoji.length;
        input.setSelectionRange(caretPosition, caretPosition);
      }, 0);
      return next;
    });
    setIsEmojiPickerClosing(true);
  };

  const handleToggleLike = async () => {
    if (!activePost || isTogglingLike) return;
    setIsTogglingLike(true);

    const nextPost = syncShareCount({
      ...activePost,
      likedByMe: !activePost.likedByMe,
      likeCount: activePost.likeCount + (activePost.likedByMe ? -1 : 1),
    });

    setDetailPost(nextPost);
    onUpdatePost?.(nextPost);

    if (!activePost.likedByMe) {
      setShowFloatingHeart(true);
      window.setTimeout(() => {
        setShowFloatingHeart(false);
      }, 500);
    } else {
      setIsUnlikeAnimating(true);
      window.setTimeout(() => {
        setIsUnlikeAnimating(false);
      }, 300);
    }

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
      const success = activePost.likedByMe
        ? await unlikePost(activePost.id)
        : await likePost(activePost.id);
      if (!success) {
        throw new Error('Unable to sync like status');
      }
    } catch {
      setDetailPost(activePost);
      onUpdatePost?.(activePost);
      broadcastLikeEvent(activePost);
      try {
        const raw = localStorage.getItem('sociality_likes');
        const map = raw ? JSON.parse(raw) : {};
        if (activePost.likedByMe) {
          map[activePost.id] = true;
        } else {
          delete map[activePost.id];
        }
        localStorage.setItem('sociality_likes', JSON.stringify(map));
      } catch {
        // ignore
      }
      setErrorMessage('Your like could not be saved to NexConnect.');
    } finally {
      setIsTogglingLike(false);
    }
  };

  const isCommentOwnedByMe = (comment: CommentItem) => {
    if (!currentUser) return false;

    const normalizedCommentUsername = comment.authorUsername?.trim();
    const normalizedCurrentUsername = currentUser.username.trim();
    const normalizedCurrentName = currentUser.name.trim();

    return (
      (normalizedCommentUsername && normalizedCommentUsername === normalizedCurrentUsername) ||
      normalizedCurrentName === comment.authorName.trim()
    );
  };

  const handleDeleteComment = async (commentId: number) => {
    if (!activePost || deletingCommentId === commentId) return;

    setDeletingCommentId(commentId);
    setErrorMessage(null);

    try {
      const deleted = await deletePostComment(activePost.id, commentId);
      if (deleted) {
        setComments((previous) => previous.filter((comment) => comment.id !== commentId));

        const nextPost = syncShareCount({
          ...activePost,
          commentCount: Math.max(0, activePost.commentCount - 1),
        });

        setDetailPost(nextPost);
        onUpdatePost?.(nextPost);
      } else {
        throw new Error('Unable to delete comment');
      }
    } catch {
      setErrorMessage('Could not delete comment. Please try again.');
    } finally {
      setDeletingCommentId(null);
    }
  };

  const handleDeletePost = async () => {
    if (!activePost || !isOwnPost || isDeletingPost) return;

    setIsDeletingPost(true);
    setErrorMessage(null);

    try {
      const deleted = await deletePost(activePost.id);
      if (!deleted) {
        throw new Error('Unable to delete post');
      }

      window.dispatchEvent(
        new CustomEvent('sociality-post-deleted', {
          detail: { postId: activePost.id },
        })
      );
      window.dispatchEvent(
        new CustomEvent('sociality-toast', {
          detail: { message: 'Post has been deleted' },
        })
      );
      setIsPostMenuOpen(false);
      onClose();
    } catch {
      setErrorMessage('Could not delete post. Please try again.');
    } finally {
      setIsDeletingPost(false);
    }
  };

  const overlayClassName = `fixed inset-0 z-[60] flex items-center justify-center bg-[#020507]/85 backdrop-blur-sm transition-opacity duration-200 ${isVisible ? 'opacity-100' : 'opacity-0'}`;
  const panelClassName = `relative flex h-[720px] w-[1200px] flex-row overflow-visible bg-[#0A0D12] shadow-[0_24px_80px_rgba(0,0,0,0.45)] transition-transform duration-200 ease-out ${isVisible ? 'translate-y-0 scale-100' : '-translate-y-6 scale-95'}`;

  if (isMobile) {
    return (
      <div className={overlayClassName} onClick={handleRequestClose}>
        <div
          className="absolute inset-x-0 bottom-0 z-[70] mx-auto w-[min(92vw,420px)] max-w-[420px] max-h-[calc(100vh-32px)] rounded-[20px] shadow-[0_24px_80px_rgba(0,0,0,0.45)] overflow-visible bg-[#0A0D12]"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex h-full flex-col overflow-hidden bg-[#0A0D12]">
            <div className="relative h-[min(30vh,220px)] w-full overflow-hidden bg-[#0F172A]">
              {activePost.imageUrl ? (
                <img
                  src={activePost.imageUrl}
                  alt={activePost.caption}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className={`h-full w-full bg-gradient-to-br ${activePost.imageClass}`} />
              )}
            </div>

            <div className="flex-1 min-h-0 flex flex-col p-4">
              <div className="flex flex-row items-center justify-between gap-2">
                <p className="text-[16px] font-[700] leading-[30px] tracking-[-0.02em] text-[#FDFDFD]">
                  Comments
                </p>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleRequestClose}
                    className="flex h-[38px] w-[38px] items-center justify-center rounded-[12px] bg-[#0A0D12] text-[#FDFDFD] transition duration-200 hover:bg-[#111827]"
                    aria-label="Close"
                  >
                    <img src={CloseIcon} alt="Close" className="h-5 w-5" />
                  </button>
                  <div className="relative" ref={mobileCommentMenuRef}>
                    <button
                      type="button"
                      onClick={(event) => {
                        event.stopPropagation();
                        setIsMobileCommentMenuOpen((current) => !current);
                      }}
                      className="flex h-[38px] w-[38px] items-center justify-center rounded-[12px] bg-[#0A0D12] text-[24px] leading-[24px] text-[#FDFDFD] transition duration-200 hover:bg-[#111827]"
                      aria-label="Open comment menu"
                      aria-expanded={isMobileCommentMenuOpen}
                    >
                      ···
                    </button>
                    {isMobileCommentMenuOpen ? (
                      <div className="absolute right-0 top-full z-[80] mt-2 min-w-[180px] overflow-hidden rounded-[16px] border border-[#181D27] bg-[#0A0D12] shadow-[0_20px_50px_rgba(0,0,0,0.45)]">
                        <button
                          type="button"
                          onClick={() => {
                            setIsMobileCommentMenuOpen(false);
                            if (!activePost.username) return;
                            onClose();
                            navigate(`/profile/${activePost.username}`, {
                              state: {
                                profileUser: {
                                  id: 0,
                                  name: activePost.authorName,
                                  username: activePost.username,
                                  avatarUrl: activePost.authorAvatarUrl ?? null,
                                  isFollowedByMe: false,
                                },
                              },
                            });
                          }}
                          className="flex w-full items-center rounded-[10px] px-[10px] py-[8px] text-left text-[14px] font-[500] leading-[20px] text-[#FDFDFD] transition hover:text-[#7F51F9]"
                        >
                          Go to user's profile
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setIsMobileCommentMenuOpen(false);
                            void handleDeletePost();
                          }}
                          disabled={!isOwnPost}
                          className={`mt-[4px] flex w-full items-center rounded-[10px] px-[10px] py-[8px] text-left text-[14px] font-[500] leading-[20px] transition ${
                            isOwnPost
                              ? 'text-[#FDFDFD] hover:text-[#B41759]'
                              : 'cursor-not-allowed text-[#7A7F87]'
                          } ${isDeletingPost ? 'cursor-not-allowed opacity-70' : ''}`}
                        >
                          {isDeletingPost ? 'Deleting...' : 'Delete post'}
                        </button>
                      </div>
                    ) : null}
                  </div>
                </div>
              </div>

              <div className="mt-2 flex-1 min-h-[220px] overflow-y-auto pr-2">
                {isLoadingComments ? (
                  <div className="flex h-full items-center justify-center">
                    <p className="text-[14px] font-[700] leading-[24px] text-[#FDFDFD]">
                      Loading comments...
                    </p>
                  </div>
                ) : comments.length > 0 ? (
                  <div className="flex flex-col gap-2">
                    {comments.map((comment, index) => (
                      <div
                        key={comment.id}
                        className={`flex flex-col gap-2 rounded-[18px] px-3 py-3 transition duration-200 ${
                          index < comments.length - 1 ? 'border-b border-[#181D27]' : ''
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <div className="h-[40px] w-[40px] rounded-full overflow-hidden bg-gradient-to-br from-[#6936F2] to-[#B41759] flex-shrink-0">
                            <img
                              src={comment.authorAvatarUrl || JohnDoe3Avatar}
                              alt={comment.authorName}
                              className="h-full w-full object-cover"
                            />
                          </div>
                          <div className="flex flex-col">
                            <p className="text-[12px] font-[600] text-[#FDFDFD]">
                              {comment.authorName}
                            </p>
                            <p className="text-[12px] font-[400] text-[#A4A7AE]">
                              {comment.timestamp}
                            </p>
                          </div>
                          {isCommentOwnedByMe(comment) ? (
                            <button
                              onClick={() => handleDeleteComment(comment.id)}
                              className="ml-auto text-[12px] text-[#FDFDFD] transition duration-200 hover:text-[#B41759]"
                            >
                              Delete
                            </button>
                          ) : null}
                        </div>
                        <p className="text-[12px] text-[#FDFDFD]">{comment.text}</p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="flex h-full items-center justify-center">
                    <p className="text-[14px] font-[700] leading-[24px] text-[#FDFDFD]">
                      No comments yet
                    </p>
                  </div>
                )}
              </div>

              <div className="mt-3">
                <div className="flex items-center gap-4 mb-2">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => void handleToggleLike()}
                      className="relative flex h-[40px] w-[40px] items-center justify-center rounded-[12px] bg-[#0A0D12] transition duration-200 hover:bg-[#111827] hover:scale-105"
                      aria-label="Like"
                    >
                      <span className="relative inline-flex h-[24px] w-[24px] items-center justify-center">
                        <img
                          src={
                            activePost.likedByMe || isUnlikeAnimating
                              ? LikedIconActiveRed
                              : LikedIcon
                          }
                          alt="Like"
                          className={`h-[24px] w-[24px] transition-all duration-200 ${
                            isUnlikeAnimating ? 'opacity-80 grayscale' : 'opacity-100'
                          }`}
                        />
                        <FloatingHeart isVisible={showFloatingHeart} />
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => activePost && onOpenLikesModal?.(activePost)}
                      className="group text-left"
                      aria-label="Open likes modal"
                    >
                      <span className="text-[14px] font-[700] text-[#FDFDFD] transition duration-200 group-hover:text-[#B41759] group-hover:shadow-[0_0_18px_rgba(180,23,89,0.35)] group-hover:scale-[1.02]">
                        {activePost.likeCount}
                      </span>
                    </button>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => commentInputRef.current?.focus()}
                      className="flex h-[40px] w-[40px] items-center justify-center rounded-[12px] bg-[#0A0D12]"
                      aria-label="Comment"
                    >
                      <img src={CommentIcon} alt="Comment" className="h-[24px] w-[24px]" />
                    </button>
                    <span className="text-[14px] font-[700] text-[#FDFDFD]">
                      {activePost.commentCount}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        void handleShare();
                      }}
                      className="flex h-[40px] w-[40px] items-center justify-center rounded-[12px] bg-[#0A0D12] transition duration-200 hover:bg-[#111827] hover:scale-105"
                      aria-label="Share"
                    >
                      <img src={ShareIcon} alt="Share" className="h-[24px] w-[24px]" />
                    </button>
                    <span className="text-[14px] font-[700] text-[#FDFDFD]">
                      {visibleShareCount}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      if (!activePost) return;
                      const nextSaved = !isSaved;
                      const updatedPost = syncShareCount({
                        ...activePost,
                        saved: nextSaved,
                        savedCount: Math.max(
                          0,
                          (activePost.savedCount ?? 0) + (nextSaved ? 1 : -1)
                        ),
                      });
                      setDetailPost(updatedPost);
                      onToggleSave?.(activePost.id, updatedPost);
                      onUpdatePost?.(updatedPost);
                    }}
                    className="ml-auto flex h-[40px] w-[40px] items-center justify-center rounded-[12px] bg-[#0A0D12] transition duration-200 hover:bg-[#111827] hover:scale-105"
                    aria-label={isSaved ? 'Unsave' : 'Save'}
                  >
                    <img
                      src={isSaved ? SavedIconActive : SavedIcon}
                      alt="Save"
                      className="h-[24px] w-[24px]"
                    />
                  </button>
                </div>
                <div className="mt-3 flex items-center gap-3">
                  <div className="relative">
                    <button
                      ref={emojiButtonRef}
                      className="flex h-[48px] w-[48px] items-center justify-center rounded-[12px] bg-[#0A0D12] transition duration-200 hover:bg-[#111827] hover:shadow-[0_0_18px_rgba(245,158,11,0.55)]"
                      type="button"
                      onClick={() => {
                        if (isEmojiPickerOpen) {
                          setIsEmojiPickerClosing(true);
                        } else {
                          setIsEmojiPickerOpen(true);
                        }
                      }}
                      aria-label="Emoji picker"
                      aria-expanded={isEmojiPickerOpen}
                    >
                      <img src={EmojiIcon} alt="Emoji" className="h-[24px] w-[24px]" />
                    </button>
                    {isEmojiPickerOpen ? (
                      <div
                        ref={emojiPickerRef}
                        className={`absolute bottom-full left-0 z-[80] mb-2 w-[210px] rounded-[16px] border border-[#181D27] bg-[#0A0D12] p-3 shadow-[0_20px_50px_rgba(0,0,0,0.45)] transition duration-200 ease-out origin-bottom-left ${
                          isEmojiPickerVisible && !isEmojiPickerClosing
                            ? 'opacity-100 scale-100'
                            : 'opacity-0 scale-95'
                        }`}
                      >
                        <div className="grid grid-cols-6 gap-[10px] text-[24px] leading-[40px] text-[#667085]">
                          {emojiOptions.map((emoji) => (
                            <button
                              key={emoji}
                              type="button"
                              onClick={() => insertEmoji(emoji)}
                              className="flex h-[40px] w-[40px] items-center justify-center rounded-[12px] transition duration-200 hover:bg-[#1f2a4a] hover:shadow-[0_0_18px_rgba(245,158,11,0.55)]"
                              aria-label={`Insert ${emoji}`}
                            >
                              <span
                                style={{
                                  fontFamily:
                                    "Inter, 'Segoe UI Emoji', 'Apple Color Emoji', 'Noto Color Emoji', sans-serif",
                                }}
                              >
                                {emoji}
                              </span>
                            </button>
                          ))}
                        </div>
                      </div>
                    ) : null}
                  </div>
                  <input
                    ref={commentInputRef}
                    value={draft}
                    onChange={(e) => setDraft(e.target.value)}
                    placeholder={isSubmittingComment ? 'Sending...' : 'Add Comment'}
                    className="flex-1 h-[48px] bg-[#0A0D12] border border-[#181D27] rounded-[12px] px-4 text-[14px] text-[#FDFDFD] outline-none"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      void handleSubmitComment({ preventDefault: () => {} } as unknown as FormEvent)
                    }
                    className={`text-[14px] font-[700] transition duration-200 ${
                      draft.trim() ? 'text-[#6936F2] hover:text-[#7F51F9]' : 'text-[#535862]'
                    }`}
                  >
                    Post
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={overlayClassName} onClick={handleRequestClose}>
      <div className={panelClassName} onClick={(event) => event.stopPropagation()}>
        <button
          type="button"
          onClick={handleRequestClose}
          className="absolute -top-6 right-6 z-[70] flex h-6 w-6 items-center justify-center bg-transparent transition hover:scale-110"
        >
          <img src={CloseIcon} alt="Close" className="h-6 w-6" />
        </button>
        <div className="flex h-full w-[720px] flex-shrink-0 items-center justify-center overflow-hidden bg-[#0F172A]">
          {activePost.imageUrl ? (
            <img
              src={activePost.imageUrl}
              alt={activePost.caption}
              className="h-full w-full object-cover"
            />
          ) : (
            <div className={`h-full w-full bg-gradient-to-br ${activePost.imageClass}`} />
          )}
        </div>

        <div className="flex w-[480px] flex-shrink-0 flex-col bg-[#0A0D12]">
          <div className="flex flex-1 flex-col gap-[16px] overflow-hidden p-[20px]">
            <div className="flex flex-row items-center justify-between gap-[8px]">
              <div className="flex flex-row items-center gap-[13px]">
                <button
                  type="button"
                  onClick={() => {
                    if (!activePost?.username) return;
                    onClose();
                    navigate(`/profile/${activePost.username}`, {
                      state: {
                        profileUser: {
                          id: 0,
                          name: activePost.authorName,
                          username: activePost.username,
                          avatarUrl: activePost.authorAvatarUrl ?? null,
                          isFollowedByMe: false,
                        },
                      },
                    });
                  }}
                  className="flex items-center gap-[13px] text-left"
                >
                  <div className="flex h-[40px] w-[40px] items-center justify-center overflow-hidden rounded-full bg-gradient-to-br from-[#6936F2] to-[#B41759] flex-shrink-0">
                    <img
                      src={activePost.authorAvatarUrl || JohnDoe3Avatar}
                      alt={activePost.authorName}
                      className="h-[40px] w-[40px] rounded-full object-cover"
                    />
                  </div>
                  <div className="flex flex-col justify-center gap-[2px]">
                    <p className="text-[14px] font-[700] leading-[28px] tracking-[-0.01em] text-[#FDFDFD]">
                      {activePost.authorName}
                    </p>
                    <p className="text-[12px] font-[400] leading-[16px] tracking-[-0.02em] text-[#A4A7AE]">
                      {activePost.timestamp}
                    </p>
                  </div>
                </button>
              </div>
              <div className="relative" data-post-menu>
                <button
                  type="button"
                  onClick={() => setIsPostMenuOpen((current) => !current)}
                  className="flex h-[24px] w-[24px] items-center justify-center text-[16px] text-[#FDFDFD] transition hover:text-[#7DD3FC] flex-shrink-0"
                  aria-label="Open post options"
                >
                  ···
                </button>

                {isPostMenuOpen ? (
                  <div className="absolute right-0 top-full z-[80] mt-2 min-w-[200px] rounded-[16px] border border-[#181D27] bg-[#0A0D12] p-[8px] shadow-[0_20px_50px_rgba(0,0,0,0.45)]">
                    <button
                      type="button"
                      onClick={() => {
                        setIsPostMenuOpen(false);
                        if (!activePost?.username) return;
                        onClose();
                        navigate(`/profile/${activePost.username}`, {
                          state: {
                            profileUser: {
                              id: 0,
                              name: activePost.authorName,
                              username: activePost.username,
                              avatarUrl: activePost.authorAvatarUrl ?? null,
                              isFollowedByMe: false,
                            },
                          },
                        });
                      }}
                      className="flex w-full items-center rounded-[10px] px-[10px] py-[8px] text-left text-[14px] font-[500] leading-[20px] text-[#FDFDFD] transition hover:text-[#7F51F9]"
                    >
                      Go to user's profile
                    </button>
                    <button
                      type="button"
                      disabled={!isOwnPost || isDeletingPost}
                      onClick={() => {
                        void handleDeletePost();
                      }}
                      className={`mt-[4px] flex w-full items-center rounded-[10px] px-[10px] py-[8px] text-left text-[14px] font-[500] leading-[20px] transition ${
                        isOwnPost
                          ? 'text-[#FDFDFD] hover:text-[#B41759]'
                          : 'cursor-not-allowed text-[#7A7F87]'
                      } ${isDeletingPost ? 'cursor-not-allowed opacity-70' : ''}`}
                    >
                      {isDeletingPost ? 'Deleting...' : 'Delete post'}
                    </button>
                  </div>
                ) : null}
              </div>
            </div>

            <p className="text-[14px] font-[400] leading-[28px] tracking-[-0.02em] text-[#FDFDFD]">
              {activePost.caption}
            </p>

            <div className="h-px w-full bg-[#181D27]" />

            <div className="flex flex-1 flex-col gap-[16px] overflow-y-auto pr-1">
              <div>
                <p className="text-[16px] font-[700] leading-[30px] tracking-[-0.02em] text-[#FDFDFD]">
                  Comments
                </p>
              </div>

              {isLoadingComments ? (
                <div className="flex flex-1 items-center justify-center">
                  <p className="text-[14px] font-[700] leading-[24px] tracking-[-0.02em] text-[#FDFDFD]">
                    Loading comments...
                  </p>
                </div>
              ) : comments.length > 0 ? (
                <div className="flex flex-col gap-0">
                  {comments.map((comment, index) => (
                    <div
                      key={comment.id}
                      className={`flex flex-col gap-[16px] py-[16px] ${
                        index < comments.length - 1 ? 'border-b border-[#181D27]' : ''
                      }`}
                    >
                      <div className="flex flex-row items-start gap-[8px]">
                        <div className="flex h-[40px] w-[40px] items-center justify-center overflow-hidden rounded-full bg-gradient-to-br from-[#6936F2] to-[#B41759] flex-shrink-0">
                          <img
                            src={comment.authorAvatarUrl || JohnDoe3Avatar}
                            alt={comment.authorName}
                            className="h-[40px] w-[40px] rounded-full object-cover"
                          />
                        </div>
                        <div className="flex-1">
                          <div className="flex flex-col gap-[4px]">
                            <p className="text-[14px] font-[700] leading-[28px] tracking-[-0.01em] text-[#FDFDFD]">
                              {comment.authorName}
                            </p>
                            <p className="text-[12px] font-[400] leading-[16px] tracking-[-0.02em] text-[#A4A7AE]">
                              {comment.timestamp}
                            </p>
                          </div>
                        </div>
                        {isCommentOwnedByMe(comment) ? (
                          <button
                            type="button"
                            onClick={() => handleDeleteComment(comment.id)}
                            disabled={deletingCommentId === comment.id}
                            className="ml-auto text-[12px] font-[400] leading-[16px] tracking-[-0.02em] text-[#FDFDFD] transition-colors duration-200 hover:text-[#B41759] disabled:cursor-not-allowed disabled:opacity-60"
                          >
                            {deletingCommentId === comment.id ? 'Deleting...' : 'Delete comment'}
                          </button>
                        ) : null}
                      </div>
                      <p className="text-[14px] font-[400] leading-[28px] tracking-[-0.02em] text-[#FDFDFD]">
                        {comment.text}
                      </p>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="flex flex-1 items-center justify-center">
                  <p className="text-[14px] font-[700] leading-[24px] tracking-[-0.02em] text-[#FDFDFD]">
                    No comments yet
                  </p>
                </div>
              )}
            </div>
          </div>

          <div className="bg-[#0A0D12] px-[20px] py-[8px]">
            <div className="flex flex-row items-center gap-[16px]">
              <button
                type="button"
                onClick={handleToggleLike}
                className="relative z-10 inline-flex overflow-visible flex-row items-center gap-[6px] text-[#FDFDFD] transition duration-200 ease-out group"
                aria-label="Toggle like"
              >
                <span className="relative inline-flex h-[24px] w-[24px]">
                  <img
                    src={activePost.likedByMe || isUnlikeAnimating ? LikedIconActiveRed : LikedIcon}
                    alt="Like"
                    className={`h-[24px] w-[24px] transition-all duration-200 ${
                      activePost.likedByMe ? 'opacity-100' : 'opacity-80'
                    }`}
                    style={
                      isUnlikeAnimating ? { filter: 'grayscale(100%) opacity(0.65)' } : undefined
                    }
                  />
                  <FloatingHeart isVisible={showFloatingHeart} />
                </span>
              </button>
              <button
                type="button"
                onClick={() => activePost && onOpenLikesModal?.(activePost)}
                className="group relative inline-flex items-center gap-[6px] text-[#FDFDFD] transition duration-200 ease-out"
                aria-label="Open likes list"
              >
                <span className="inline-flex rounded-full text-[16px] font-[590] leading-[30px] tracking-[-0.02em] text-[#FDFDFD] transition duration-200 ease-out group-hover:text-[#B41759] group-hover:shadow-[0_0_18px_rgba(180,23,89,0.65)] group-hover:scale-[1.02]">
                  {activePost.likeCount}
                </span>
              </button>
              <button
                type="button"
                className="flex flex-row items-center gap-[6px] text-[#FDFDFD] transition hover:text-[#7F51F9]"
              >
                <img src={CommentIcon} alt="Comment" className="h-[24px] w-[24px]" />
                <AnimatedOdometer
                  value={activePost.commentCount}
                  className="text-[16px] font-[590] leading-[30px] tracking-[-0.02em] text-[#FDFDFD]"
                />
              </button>
              <div className="relative" data-share-popover>
                <button
                  type="button"
                  onClick={(event) => {
                    event.stopPropagation();
                    setIsSharePopoverOpen((current) => !current);
                    setShareFeedback(null);
                  }}
                  className="group/share flex flex-row items-center gap-[6px] rounded-full px-1 py-1 text-[#FDFDFD] transition-all duration-200 active:scale-[0.97]"
                >
                  <img
                    src={ShareIcon}
                    alt="Share count"
                    className="h-[24px] w-[24px] transition-all duration-200 group-hover/share:scale-[1.06] group-hover/share:drop-shadow-[0_0_14px_rgba(125,211,252,0.7)]"
                  />
                  <span className="text-[16px] font-[590] leading-[30px] tracking-[-0.02em] text-[#FDFDFD] transition duration-200 group-hover/share:text-[#7DD3FC]">
                    {visibleShareCount}
                  </span>
                </button>

                {isSharePopoverOpen ? (
                  <div className="absolute bottom-full left-0 z-[80] mb-2 min-w-[160px] rounded-[16px] border border-[#181D27] bg-[#0A0D12] p-[8px] shadow-[0_20px_50px_rgba(0,0,0,0.45)]">
                    <button
                      type="button"
                      onClick={(event) => {
                        event.stopPropagation();
                        void handleCopyLink();
                      }}
                      className="flex w-full items-center rounded-[10px] px-[10px] py-[8px] text-left text-[14px] font-[500] leading-[20px] text-[#FDFDFD] transition hover:text-[#7F51F9]"
                    >
                      Copy link
                    </button>
                    <button
                      type="button"
                      onClick={(event) => {
                        event.stopPropagation();
                        void handleShare();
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
              <button
                type="button"
                onClick={() => {
                  if (!activePost) return;
                  const nextSaved = !isSaved;
                  const updatedPost = syncShareCount({
                    ...activePost,
                    saved: nextSaved,
                    savedCount: Math.max(0, activePost.savedCount + (nextSaved ? 1 : -1)),
                  });
                  setDetailPost(updatedPost);
                  onToggleSave?.(activePost.id, updatedPost);
                  onUpdatePost?.(updatedPost);
                }}
                className="ml-auto flex h-[24px] w-[24px] items-center justify-center transition hover:text-[#7F51F9] flex-shrink-0"
                aria-label={isSaved ? 'Unsave post' : 'Save post'}
              >
                <img
                  src={isSaved ? SavedIconActive : SavedIcon}
                  alt="Save"
                  className="h-[24px] w-[24px]"
                />
              </button>
            </div>
          </div>

          <form
            onSubmit={handleSubmitComment}
            className="flex flex-col gap-[16px] bg-[#0A0D12] pt-[8px] px-[20px] pb-[20px]"
          >
            <div className="flex flex-row items-center gap-[8px]">
              <div className="relative">
                <button
                  type="button"
                  ref={emojiButtonRef}
                  onClick={() => {
                    if (isEmojiPickerOpen) {
                      setIsEmojiPickerClosing(true);
                    } else {
                      setIsEmojiPickerOpen(true);
                    }
                  }}
                  className="flex h-[48px] w-[48px] items-center justify-center rounded-[12px] border border-[#181D27] bg-[#0A0D12] flex-shrink-0 transition duration-200 hover:bg-[#111827] hover:shadow-[0_0_18px_rgba(245,158,11,0.55)]"
                  aria-label="Open emoji picker"
                  aria-expanded={isEmojiPickerOpen}
                >
                  <img src={EmojiIcon} alt="Emoji" className="h-[24px] w-[24px]" />
                </button>

                {isEmojiPickerOpen ? (
                  <div
                    ref={emojiPickerRef}
                    className={`absolute right-0 bottom-full z-20 mb-2 flex h-[152px] w-[210px] items-center justify-center rounded-[12px] border border-[#181D27] bg-[#0A0D12] transition duration-200 ease-out origin-bottom-right ${
                      isEmojiPickerVisible && !isEmojiPickerClosing
                        ? 'opacity-100 scale-100'
                        : 'opacity-0 scale-95'
                    }`}
                  >
                    <div className="grid grid-cols-6 gap-[10px] text-[24px] leading-[40px] text-[#667085] ml-2 mr-4 my-4">
                      {emojiOptions.map((emoji) => (
                        <button
                          key={emoji}
                          type="button"
                          onClick={() => insertEmoji(emoji)}
                          className="flex h-[40px] w-[40px] items-center justify-center rounded-[12px] transition duration-200 hover:bg-[#1f2a4a] hover:shadow-[0_0_18px_rgba(245,158,11,0.55)]"
                          aria-label={`Insert ${emoji}`}
                        >
                          <span
                            style={{
                              fontFamily:
                                "Inter, 'Segoe UI Emoji', 'Apple Color Emoji', 'Noto Color Emoji', sans-serif",
                            }}
                          >
                            {emoji}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                ) : null}
              </div>
              <input
                ref={commentInputRef}
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                placeholder={isSubmittingComment ? 'Sending...' : 'Add Comment'}
                disabled={isSubmittingComment}
                className="h-[48px] flex-1 border border-[#181D27] rounded-[12px] bg-[#0A0D12] px-[16px] text-[16px] font-[510] leading-[30px] tracking-[-0.02em] text-[#FDFDFD] outline-none placeholder:text-[#535862] disabled:cursor-not-allowed"
              />
              <button
                type="submit"
                disabled={isSubmittingComment}
                className={`h-[30px] text-[16px] font-[700] leading-[30px] tracking-[-0.02em] transition-colors duration-200 flex-shrink-0 ${
                  draft.trim()
                    ? 'text-[#6936F2] hover:text-[#7F51F9]'
                    : 'text-[#535862] cursor-not-allowed'
                } ${isSubmittingComment ? 'opacity-60 cursor-not-allowed' : ''}`}
              >
                Post
              </button>
            </div>

            {errorMessage ? (
              <p className="text-[12px] leading-[20px] tracking-[-0.02em] text-[#F87171]">
                {errorMessage}
              </p>
            ) : null}
          </form>
        </div>
      </div>
    </div>
  );
};

export default PostDetailModal;
