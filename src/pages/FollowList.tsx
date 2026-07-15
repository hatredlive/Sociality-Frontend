import { useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { ArrowLeft, Search } from 'lucide-react';
import LogoSocialityDesktop from '../assets/Design System/LogoSociality-Desktop.png';
import JohnDoe3Avatar from '../assets/Design System/JohnDoe3.jpg';
import FollowingIcon from '../assets/Design System/FollowingIcon.png';
import {
  clearSession,
  fetchMyFollowers,
  fetchMyFollowing,
  followUser,
  getCurrentUser,
  searchUsers,
  type SearchUserResult,
} from '../services/socialApi';

type FollowListMode = 'followers' | 'following';

type FollowListLocationState = {
  mode?: FollowListMode;
};

const FollowList = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const locationState = location.state as FollowListLocationState | undefined;
  const initialMode = locationState?.mode === 'following' ? 'following' : 'followers';
  const [activeMode, setActiveMode] = useState<FollowListMode>(initialMode);
  const [users, setUsers] = useState<SearchUserResult[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [followSearchQuery, setFollowSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<SearchUserResult[]>([]);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isSearching, setIsSearching] = useState(false);
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
  const currentUser = useMemo(() => getCurrentUser(), []);

  useEffect(() => {
    setActiveMode(initialMode);
  }, [initialMode]);

  useEffect(() => {
    if (!currentUser) {
      navigate('/login');
      return;
    }

    const load = async () => {
      setLoading(true);
      try {
        const data =
          activeMode === 'following' ? await fetchMyFollowing() : await fetchMyFollowers();
        setUsers(data);
      } finally {
        setLoading(false);
      }
    };

    void load();
  }, [activeMode, currentUser, navigate]);

  useEffect(() => {
    if (!searchQuery.trim()) {
      setSearchResults([]);
      setIsSearchOpen(false);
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

  const handleUserMenuAction = (action: 'profile' | 'logout') => {
    setIsUserMenuOpen(false);

    if (action === 'logout') {
      clearSession();
      navigate('/login');
      return;
    }

    navigate('/update-profile');
  };

  const handleFollowToggle = async (user: SearchUserResult) => {
    const nextState = !user.isFollowedByMe;

    setUsers((previous) =>
      previous.map((item) =>
        item.username === user.username ? { ...item, isFollowedByMe: nextState } : item
      )
    );

    try {
      await followUser(user, nextState);
    } catch {
      setUsers((previous) =>
        previous.map((item) =>
          item.username === user.username ? { ...item, isFollowedByMe: user.isFollowedByMe } : item
        )
      );
    }
  };

  const filteredUsers = useMemo(() => {
    const query = followSearchQuery.trim().toLowerCase();

    if (!query) {
      return users;
    }

    return users.filter((user) => {
      const name = user.name?.toLowerCase() ?? '';
      const username = user.username?.toLowerCase() ?? '';
      return name.includes(query) || username.includes(query);
    });
  }, [followSearchQuery, users]);

  return (
    <div className="min-h-screen bg-black text-white">
      <header className="sticky top-0 z-40 border-b border-[#181D27] bg-black/95 backdrop-blur">
        <div className="mx-auto flex h-[64px] w-full max-w-[1440px] items-center justify-between gap-[24px] px-4 sm:h-[80px] sm:gap-[124px] sm:px-[120px]">
          <div className="hidden items-center gap-[11px] sm:flex">
            <img
              src={LogoSocialityDesktop}
              alt="Sociality logo"
              className="h-[36px] w-[137px] object-contain"
            />
          </div>

          <div className="relative hidden flex-1 items-center sm:block">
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
              <div className="absolute left-0 top-[56px] z-30 box-border flex min-h-[195px] w-[491px] max-w-[calc(100vw-32px)] flex-col items-start rounded-[20px] border border-[#181D27] bg-[#0A0D12] p-[20px] shadow-[0_20px_60px_rgba(0,0,0,0.45)]">
                <div className="flex w-full flex-col items-start justify-center gap-[4px]">
                  {isSearching ? (
                    <div className="flex min-h-[155px] w-full flex-col items-center justify-center text-center">
                      <p className="text-[16px] font-[700] leading-[30px] tracking-[-0.02em] text-[#FDFDFD]">
                        Searching...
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
                          <div className="flex h-[48px] w-[48px] items-center justify-center overflow-hidden rounded-full bg-gradient-to-br from-[#6936F2] to-[#B41759]">
                            <img
                              src={result.avatarUrl || JohnDoe3Avatar}
                              alt={result.name}
                              className="h-[48px] w-[48px] rounded-full object-cover"
                            />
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

          {currentUser ? (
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
                  src={currentUser.avatarUrl || JohnDoe3Avatar}
                  alt={currentUser.name || 'John Doe'}
                  className="h-[48px] w-[48px] rounded-full object-cover"
                />
                <span className="hidden max-w-[140px] whitespace-nowrap text-left text-[16px] font-[700] leading-[30px] tracking-[-0.02em] text-[#FDFDFD] sm:block">
                  {currentUser.name || 'John Doe'}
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
            <div className="hidden items-center gap-[12px] sm:flex">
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

          <div className="relative flex w-full items-center justify-between gap-[12px] px-4 sm:hidden">
            <button
              type="button"
              onClick={() => navigate('/profile')}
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
              Following List
            </button>
            <img
              src={currentUser?.avatarUrl || JohnDoe3Avatar}
              alt={currentUser?.name || 'John Doe'}
              className="h-[40px] w-[40px] rounded-full object-cover"
            />
          </div>
        </div>
      </header>

      <main className="relative mx-auto w-full max-w-[361px] pb-[120px] pt-[20px] sm:max-w-none sm:w-[800px] sm:pt-[40px]">
        <div className="flex w-full flex-col items-center gap-[16px] sm:items-start sm:gap-[32px]">
          <button
            type="button"
            onClick={() => navigate('/profile')}
            className="hidden items-center gap-[12px] text-[#FDFDFD] transition hover:text-[#7F51F9] sm:flex"
            style={{
              fontFamily: 'SF Pro, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
              fontStyle: 'normal',
              fontWeight: 700,
              fontSize: '24px',
              lineHeight: '36px',
              letterSpacing: '-0.02em',
            }}
          >
            <ArrowLeft className="h-[32px] w-[32px]" strokeWidth={2.2} />
            Follow List
          </button>

          <div className="flex w-full flex-col gap-[24px] sm:flex-row sm:w-[800px] sm:items-start sm:gap-[48px]">
            <div className="flex w-full flex-col items-center gap-[16px] sm:w-[200px]">
              <div className="flex h-[80px] w-[80px] items-center justify-center overflow-hidden rounded-full border border-[#181D27] bg-[#0A0D12] sm:h-[130px] sm:w-[130px]">
                <img
                  src={currentUser?.avatarUrl || JohnDoe3Avatar}
                  alt={currentUser?.name || 'Current profile'}
                  className="h-[80px] w-[80px] object-cover sm:h-[130px] sm:w-[130px]"
                />
              </div>

              <div className="flex flex-col items-center text-center sm:items-start sm:text-left">
                <p className="text-[16px] font-[700] leading-[30px] tracking-[-0.02em] text-[#FDFDFD]">
                  {currentUser?.name || 'John Doe'}
                </p>
                <p className="text-[14px] leading-[24px] text-[#A4A7AE]">
                  @{currentUser?.username || 'johndoe'}
                </p>
              </div>
            </div>

            <div className="flex w-full flex-col gap-[16px] sm:w-[592px]">
              <div className="flex w-full items-center border-b border-[#181D27]">
                {(['followers', 'following'] as FollowListMode[]).map((modeOption) => {
                  const isActive = activeMode === modeOption;
                  return (
                    <button
                      key={modeOption}
                      type="button"
                      onClick={() => setActiveMode(modeOption)}
                      className={`flex flex-1 items-center justify-center gap-[8px] px-[20px] py-[12px] transition ${
                        isActive
                          ? 'border-b-[2px] border-[#FDFDFD] text-[#FDFDFD]'
                          : 'border-b border-[#181D27] text-[#A4A7AE]'
                      }`}
                    >
                      <span
                        className={`text-[16px] leading-[30px] tracking-[-0.02em] ${
                          isActive ? 'font-[700]' : 'font-[510]'
                        }`}
                      >
                        {modeOption === 'followers' ? 'Followers' : 'Following'}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-col gap-[12px] sm:gap-[16px]">
                <div className="flex items-center rounded-full border border-[#181D27] bg-[#0A0D12] px-[12px] py-[8px] sm:px-[16px]">
                  <Search className="mr-[8px] h-[18px] w-[18px] text-[#717680]" />
                  <input
                    value={followSearchQuery}
                    onChange={(event) => setFollowSearchQuery(event.target.value)}
                    placeholder="Search people"
                    className="w-full min-w-0 bg-transparent text-[14px] leading-[28px] tracking-[-0.02em] text-[#FDFDFD] outline-none placeholder:text-[#535862]"
                  />
                </div>

                {loading ? (
                  <div className="flex min-h-[220px] items-center justify-center bg-transparent text-[14px] text-[#A4A7AE]">
                    Loading...
                  </div>
                ) : users.length === 0 ? (
                  <div className="flex min-h-[220px] flex-col items-center justify-center bg-transparent px-6 text-center">
                    <p className="text-[16px] font-[700] text-[#FDFDFD]">
                      No {activeMode === 'following' ? 'following' : 'followers'} yet
                    </p>
                    <p className="mt-1 text-[14px] leading-[24px] text-[#A4A7AE]">
                      {activeMode === 'following'
                        ? 'Follow people to see them here.'
                        : 'People who follow you will appear here.'}
                    </p>
                  </div>
                ) : filteredUsers.length === 0 ? (
                  <div className="flex min-h-[220px] flex-col items-center justify-center bg-transparent px-6 text-center">
                    <p className="text-[16px] font-[700] text-[#FDFDFD]">No results found</p>
                    <p className="mt-1 text-[14px] leading-[24px] text-[#A4A7AE]">
                      Try another keyword.
                    </p>
                  </div>
                ) : (
                  <div className="flex flex-col gap-[10px]">
                    {filteredUsers.map((user) => (
                      <div
                        key={user.username}
                        className="flex items-center justify-between gap-3 bg-transparent px-[2px] py-[10px]"
                      >
                        <button
                          type="button"
                          onClick={() =>
                            navigate(`/profile/${user.username}`, { state: { profileUser: user } })
                          }
                          className="flex min-w-0 flex-1 items-center gap-3 text-left"
                        >
                          <img
                            src={user.avatarUrl || JohnDoe3Avatar}
                            alt={user.name}
                            className="h-[48px] w-[48px] rounded-full object-cover"
                          />
                          <div className="min-w-0 flex-1">
                            <div className="text-[14px] font-[700] leading-[22px] text-[#FDFDFD]">
                              {user.name}
                            </div>
                            <div className="text-[13px] leading-[20px] text-[#A4A7AE]">
                              @{user.username}
                            </div>
                          </div>
                        </button>

                        <button
                          type="button"
                          onClick={(event) => {
                            event.stopPropagation();
                            void handleFollowToggle(user);
                          }}
                          className={`flex h-[40px] min-w-[108px] items-center justify-center gap-[8px] rounded-full border border-[#181D27] px-[12px] text-[14px] font-[700] leading-[24px] tracking-[-0.02em] transition ${
                            user.isFollowedByMe
                              ? 'bg-transparent text-[#FDFDFD] hover:bg-[#0A0D12]'
                              : 'bg-[#6936F2] text-[#FDFDFD] hover:bg-[#7F51F9]'
                          }`}
                        >
                          {user.isFollowedByMe ? (
                            <>
                              <img
                                src={FollowingIcon}
                                alt="Following"
                                className="h-[16px] w-[16px]"
                              />
                              <span>Following</span>
                            </>
                          ) : (
                            <span>Follow</span>
                          )}
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};

export default FollowList;
