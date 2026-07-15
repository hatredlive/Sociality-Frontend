import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import LogoSocialityDesktop from '../assets/Design System/LogoSociality-Desktop.png';
import JohnDoe3Avatar from '../assets/Design System/JohnDoe3.jpg';
import { ArrowLeft, Search } from 'lucide-react';
import {
  getCurrentUser,
  getStoredAccounts,
  saveAvatarToCurrentUser,
  saveSession,
  updateCurrentUserProfile,
} from '../services/socialApi';

const UpdateProfile = () => {
  const navigate = useNavigate();
  const currentUser = getCurrentUser();
  const [searchQuery, setSearchQuery] = useState('');
  const [form, setForm] = useState({
    name: currentUser?.name || '',
    username: currentUser?.username || '',
    email: currentUser?.email || '',
    phoneNumber: currentUser?.phoneNumber || '',
    bio: currentUser?.bio || '',
  });
  const [avatarUrl, setAvatarUrl] = useState<string | null>(currentUser?.avatarUrl || null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [status, setStatus] = useState<'init' | 'error' | 'fill'>('fill');

  const handleChange = (field: keyof typeof form, value: string) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    setErrors((prev) => {
      const nextErrors = { ...prev };
      if (value.trim()) {
        delete nextErrors[field];
      } else if (field === 'name') {
        nextErrors[field] = 'Please add your name';
      } else if (field === 'username') {
        nextErrors[field] = 'Please add your username';
      } else if (field === 'email') {
        nextErrors[field] = 'Please add your email';
      } else if (field === 'phoneNumber') {
        nextErrors[field] = 'Please add your phone number';
      }
      return nextErrors;
    });
  };

  const handleAvatarChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : null;
      setAvatarUrl(result);
      saveAvatarToCurrentUser(result);
    };
    reader.readAsDataURL(file);
  };

  const handleSave = async () => {
    if (!currentUser) {
      const storedAccounts = getStoredAccounts();
      if (storedAccounts.length > 0) {
        saveSession(storedAccounts[0]);
      }
    }
    const nextErrors: Record<string, string> = {};

    if (!form.name.trim()) nextErrors.name = 'Please add your name';
    if (!form.username.trim()) nextErrors.username = 'Please add your username';
    if (!form.email.trim()) nextErrors.email = 'Please add your email';
    if (!form.phoneNumber.trim()) nextErrors.phoneNumber = 'Please add your phone number';

    setErrors(nextErrors);
    setStatus(Object.keys(nextErrors).length > 0 ? 'error' : 'fill');

    if (Object.keys(nextErrors).length > 0) return;

    const updatedUser = await updateCurrentUserProfile({
      name: form.name.trim(),
      username: form.username.trim(),
      email: form.email.trim(),
      phoneNumber: form.phoneNumber.trim(),
      bio: form.bio.trim(),
      avatarUrl,
    });

    if (updatedUser) {
      navigate('/profile', { state: { profileUpdated: true } });
    }
  };

  return (
    <div className="min-h-screen bg-black text-white">
      <header className="sticky top-0 z-20 border-b border-[#181D27] bg-black/95 backdrop-blur">
        <div className="mx-auto flex h-[64px] w-full max-w-[1440px] items-center justify-between gap-[24px] px-4 sm:h-[80px] sm:gap-[124px] sm:px-[120px]">
          <div className="hidden sm:flex flex-shrink-0 items-center gap-[11px]">
            <img
              src={LogoSocialityDesktop}
              alt="Sociality logo"
              className="h-[36px] w-[137px] object-contain"
            />
          </div>

          <div className="flex w-full items-center justify-between gap-[12px] sm:hidden">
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
              Edit Profile
            </button>
            <img
              src={avatarUrl || currentUser?.avatarUrl || JohnDoe3Avatar}
              alt={currentUser?.name || 'John Doe'}
              className="h-[40px] w-[40px] rounded-full object-cover"
            />
          </div>

          <div className="relative hidden sm:flex flex-1 justify-center">
            <div className="relative w-[491px] max-w-full">
              <div className="flex h-[48px] items-center rounded-full border border-[#181D27] bg-[#0A0D12] px-[16px] py-[8px]">
                <Search className="mr-[6px] h-[20px] w-[20px] text-[#717680]" />
                <input
                  value={searchQuery}
                  onChange={(event) => setSearchQuery(event.target.value)}
                  placeholder="Search"
                  className="w-full bg-transparent text-[14px] leading-[28px] tracking-[-0.02em] text-[#FDFDFD] outline-none placeholder:text-[#535862]"
                />
              </div>
            </div>
          </div>

          <div className="hidden sm:flex flex-shrink-0 items-center gap-[13px]">
            <img
              src={avatarUrl || currentUser?.avatarUrl || JohnDoe3Avatar}
              alt="Current profile"
              className="h-[48px] w-[48px] rounded-full object-cover"
            />
            <span className="text-[16px] font-[700] leading-[30px] tracking-[-0.02em] text-[#FDFDFD]">
              {currentUser?.name || 'John Doe'}
            </span>
          </div>
        </div>
      </header>

      <main className="relative mx-auto w-full max-w-[361px] pt-[80px] pb-[225px] sm:max-w-none sm:w-[800px] sm:pt-[40px]">
        <div className="flex w-full flex-col items-center gap-[16px] sm:items-start sm:gap-[32px]">
          <button
            type="button"
            onClick={() => navigate('/profile')}
            className="hidden sm:flex items-center gap-[12px] text-[#FDFDFD] transition hover:text-[#7F51F9]"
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
            Edit Profile
          </button>

          <div className="flex w-full flex-col gap-[24px] sm:flex-row sm:w-[800px] sm:items-start sm:gap-[48px]">
            <div className="flex w-full flex-col items-center gap-[16px] sm:w-[160px]">
              <div className="flex h-[80px] w-[80px] items-center justify-center overflow-hidden rounded-full border border-[#181D27] bg-[#0A0D12] sm:h-[130px] sm:w-[130px]">
                <img
                  src={avatarUrl || currentUser?.avatarUrl || JohnDoe3Avatar}
                  alt="Profile preview"
                  className="h-[80px] w-[80px] object-cover sm:h-[130px] sm:w-[130px]"
                />
              </div>
              <label className="flex h-[40px] w-full max-w-[160px] cursor-pointer items-center justify-center rounded-full border border-[#181D27] bg-transparent px-[16px] text-[14px] font-[700] leading-[28px] tracking-[-0.01em] text-[#FDFDFD] transition hover:bg-[#0A0D12] sm:h-[48px] sm:text-[16px] sm:leading-[30px]">
                Change photo
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleAvatarChange}
                  className="hidden"
                />
              </label>
            </div>

            <div className="flex w-full flex-col gap-[24px] sm:w-[592px]">
              <div className="flex flex-col gap-[2px]">
                <label className="w-full text-[14px] font-[700] leading-[28px] tracking-[-0.02em] text-white">
                  Name
                </label>
                <div
                  className={`flex h-[48px] w-full items-center rounded-[12px] border border-[#181D27] bg-[#0A0D12] px-4 transition-colors ${status === 'error' || errors.name ? 'border-[#B41759]' : 'border-[#181D27]'}`}
                >
                  <input
                    value={form.name}
                    onChange={(event) => handleChange('name', event.target.value)}
                    placeholder="Enter your name"
                    className="w-full bg-transparent text-[16px] font-[400] leading-[30px] tracking-[-0.02em] text-white outline-none placeholder:text-[#535862]"
                  />
                </div>
                {errors.name && (
                  <p className="text-[12px] font-[400] leading-[20px] text-[#B41759]">
                    {errors.name}
                  </p>
                )}
              </div>

              <div className="flex flex-col gap-[2px]">
                <label className="w-full text-[14px] font-[700] leading-[28px] tracking-[-0.02em] text-white">
                  Username
                </label>
                <div
                  className={`flex h-[48px] w-full items-center rounded-[12px] border border-[#181D27] bg-[#0A0D12] px-4 transition-colors ${status === 'error' || errors.username ? 'border-[#B41759]' : 'border-[#181D27]'}`}
                >
                  <input
                    value={form.username}
                    onChange={(event) => handleChange('username', event.target.value)}
                    placeholder="Enter your username"
                    className="w-full bg-transparent text-[16px] font-[400] leading-[30px] tracking-[-0.02em] text-white outline-none placeholder:text-[#535862]"
                  />
                </div>
                {errors.username && (
                  <p className="text-[12px] font-[400] leading-[20px] text-[#B41759]">
                    {errors.username}
                  </p>
                )}
              </div>

              <div className="flex flex-col gap-[2px]">
                <label className="w-full text-[14px] font-[700] leading-[28px] tracking-[-0.02em] text-white">
                  Email
                </label>
                <div
                  className={`flex h-[48px] w-full items-center rounded-[12px] border border-[#181D27] bg-[#0A0D12] px-4 transition-colors ${status === 'error' || errors.email ? 'border-[#B41759]' : 'border-[#181D27]'}`}
                >
                  <input
                    value={form.email}
                    onChange={(event) => handleChange('email', event.target.value)}
                    placeholder="Enter your email"
                    className="w-full bg-transparent text-[16px] font-[400] leading-[30px] tracking-[-0.02em] text-white outline-none placeholder:text-[#535862]"
                  />
                </div>
                {errors.email && (
                  <p className="text-[12px] font-[400] leading-[20px] text-[#B41759]">
                    {errors.email}
                  </p>
                )}
              </div>

              <div className="flex flex-col gap-[2px]">
                <label className="w-full text-[14px] font-[700] leading-[28px] tracking-[-0.02em] text-white">
                  Phone Number
                </label>
                <div
                  className={`flex h-[48px] w-full items-center rounded-[12px] border border-[#181D27] bg-[#0A0D12] px-4 transition-colors ${status === 'error' || errors.phoneNumber ? 'border-[#B41759]' : 'border-[#181D27]'}`}
                >
                  <input
                    value={form.phoneNumber}
                    onChange={(event) => handleChange('phoneNumber', event.target.value)}
                    placeholder="Enter your phone number"
                    className="w-full bg-transparent text-[16px] font-[400] leading-[30px] tracking-[-0.02em] text-white outline-none placeholder:text-[#535862]"
                  />
                </div>
                {errors.phoneNumber && (
                  <p className="text-[12px] font-[400] leading-[20px] text-[#B41759]">
                    {errors.phoneNumber}
                  </p>
                )}
              </div>

              <div className="flex flex-col gap-[2px]">
                <label className="w-full text-[14px] font-[700] leading-[28px] tracking-[-0.02em] text-white">
                  Bio
                </label>
                <div
                  className={`flex min-h-[101px] w-full items-start rounded-[12px] border border-[#181D27] bg-[#0A0D12] px-4 py-3 transition-colors ${status === 'error' || errors.bio ? 'border-[#B41759]' : 'border-[#181D27]'}`}
                >
                  <textarea
                    value={form.bio}
                    onChange={(event) => handleChange('bio', event.target.value)}
                    placeholder="Tell everyone about yourself"
                    className="min-h-[80px] w-full resize-none bg-transparent text-[16px] font-[400] leading-[30px] tracking-[-0.02em] text-white outline-none placeholder:text-[#535862]"
                  />
                </div>
                {errors.bio && (
                  <p className="text-[12px] font-[400] leading-[20px] text-[#B41759]">
                    {errors.bio}
                  </p>
                )}
              </div>

              <button
                type="button"
                onClick={handleSave}
                className="flex h-[40px] w-full items-center justify-center rounded-full bg-[#6936F2] text-[14px] font-[700] leading-[28px] tracking-[-0.01em] text-[#FDFDFD] transition-all duration-300 hover:bg-[#7F51F9] sm:h-[48px] sm:text-[16px] sm:leading-[30px]"
              >
                Save Changes
              </button>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};

export default UpdateProfile;
