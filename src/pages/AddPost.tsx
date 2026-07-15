import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import UploadCloudIcon from '../assets/Design System/UploadCloud.png';
import PhaseArrow from '../assets/Design System/PhaseArrow.png';
import TrashRed from '../assets/Design System/Trash_Red.png';
import LogoSocialityDesktop from '../assets/Design System/LogoSociality-Desktop.png';
import JohnDoe3Avatar from '../assets/Design System/JohnDoe3.jpg';
import { ArrowLeft, Search } from 'lucide-react';
import SearchMobile from '../assets/Design System/SearchMobile.png';
import CloseIcon from '../assets/Design System/CloseIcon.png';
import { createPost, getCurrentUser } from '../services/socialApi';

const AddPost = () => {
  const navigate = useNavigate();
  const [caption, setCaption] = useState('');
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [isMobileSearchOpen, setIsMobileSearchOpen] = useState(false);
  const [hasError, setHasError] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [imageHelperText, setImageHelperText] = useState<string | null>(null);
  const currentUser = getCurrentUser();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!getCurrentUser()) {
      navigate('/login');
    }
  }, [navigate]);

  const handleImageChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      setImagePreview(null);
      setImageHelperText('Photo is over 5MB. Please choose a smaller image.');
      setHasError(true);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : null;
      setImagePreview(result);
      setImageHelperText(null);
      if (caption.trim() && result) {
        setHasError(false);
      }
    };
    reader.onerror = () => {
      setImagePreview(null);
      setImageHelperText('Photo could not be loaded. Please choose another image.');
      setHasError(true);
    };
    reader.readAsDataURL(file);
  };

  const handleShare = async () => {
    if (isUploading) return;

    if (!caption.trim() || !imagePreview) {
      setHasError(true);
      return;
    }

    setIsUploading(true);
    setHasError(false);

    try {
      await createPost({
        caption: caption.trim(),
        imageDataUrl: imagePreview,
      });

      navigate('/profile', { state: { postCreated: true } });
    } catch {
      setHasError(true);
    } finally {
      setIsUploading(false);
    }
  };

  const triggerImagePicker = () => {
    fileInputRef.current?.click();
  };

  const removeImage = () => {
    setImagePreview(null);
    setImageHelperText(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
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

          <div className="relative flex w-full items-center justify-between gap-[12px] sm:hidden">
            {!isMobileSearchOpen ? (
              <>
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
                  Add Post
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
                    placeholder="Search"
                    className="ml-3 min-w-0 flex-1 bg-transparent text-[14px] text-[#FDFDFD] outline-none placeholder:text-[#535862]"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => setIsMobileSearchOpen(false)}
                  className="flex h-[40px] w-[40px] items-center justify-center rounded-full"
                  aria-label="Close search"
                >
                  <img src={CloseIcon} alt="Close" className="h-[20px] w-[20px]" />
                </button>
              </div>
            )}
          </div>

          <div className="hidden sm:flex flex-1 justify-center">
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
              src={currentUser?.avatarUrl || JohnDoe3Avatar}
              alt="Current profile"
              className="h-[48px] w-[48px] rounded-full object-cover"
            />
            <span className="text-[16px] font-[700] leading-[30px] tracking-[-0.02em] text-[#FDFDFD]">
              {currentUser?.name || 'John Doe'}
            </span>
          </div>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-[494px] flex-col items-center gap-[32px] pt-[40px] pb-[459px] px-4 sm:items-start sm:px-0">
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
          Add Post
        </button>

        <div className="flex w-full max-w-[452px] flex-col items-center gap-[16px] sm:items-end">
          <div className="flex w-full flex-col gap-[2px]">
            <label className="text-[14px] font-[700] leading-[28px] tracking-[-0.02em] text-[#FDFDFD]">
              Photo
            </label>
            <div
              className={`flex w-full items-center justify-center rounded-[12px] border border-dashed ${hasError ? 'border-[#B41759]' : 'border-[#181D27]'} bg-[#0A0D12] px-[24px] py-[16px] pb-[56px] transition hover:bg-[#111827]`}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleImageChange}
                className="hidden"
              />
              {imagePreview ? (
                <div className="flex flex-col items-center">
                  <div className="relative h-[395px] w-full max-w-[395px] overflow-hidden bg-[#0A0D12]">
                    <img
                      src={imagePreview}
                      alt="Preview"
                      className="h-[395px] w-full object-cover"
                    />
                  </div>

                  <div className="mt-[16px] flex gap-[12px]">
                    <button
                      type="button"
                      onClick={(event) => {
                        event.preventDefault();
                        triggerImagePicker();
                      }}
                      className="flex h-[40px] items-center justify-center gap-[6px] rounded-[10px] border border-[#181D27] bg-[#181D27] px-[12px] transition-all duration-200 hover:-translate-y-[1px] hover:border-[#2D3442] hover:bg-[#232A36]"
                    >
                      <img src={PhaseArrow} alt="" className="h-[20px] w-[20px]" />
                      <span className="text-[14px] font-[510] leading-[28px] tracking-[-0.03em] text-[#FDFDFD]">
                        Change Image
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={(event) => {
                        event.preventDefault();
                        removeImage();
                      }}
                      className="flex h-[40px] items-center justify-center gap-[6px] rounded-[10px] border border-[#181D27] bg-[#181D27] px-[12px] transition-all duration-200 hover:-translate-y-[1px] hover:border-[#2D3442] hover:bg-[#232A36]"
                    >
                      <img src={TrashRed} alt="" className="h-[20px] w-[20px]" />
                      <span className="text-[14px] font-[510] leading-[28px] tracking-[-0.03em] text-[#B41759]">
                        Delete Image
                      </span>
                    </button>
                  </div>
                </div>
              ) : (
                <label
                  className="flex h-[144px] w-full cursor-pointer flex-col items-center justify-center gap-[4px] text-center"
                  onClick={(event) => {
                    event.preventDefault();
                    triggerImagePicker();
                  }}
                >
                  <div className="flex h-[40px] w-[40px] items-center justify-center rounded-[8px] border border-[#181D27] bg-transparent">
                    <img src={UploadCloudIcon} alt="Upload" className="h-[20px] w-[20px]" />
                  </div>
                  <div className="flex flex-col items-center gap-[4px]">
                    <div className="text-center text-[14px] font-[700] leading-[28px] tracking-[-0.02em] text-[#535862]">
                      <span className="text-[#7F51F9]">Click to upload</span>
                      <span> or drag and drop</span>
                    </div>
                    <p className="text-[14px] font-[590] leading-[28px] tracking-[-0.02em] text-[#535862]">
                      PNG or JPG (max. 5mb)
                    </p>
                  </div>
                </label>
              )}
            </div>
            {hasError && !imagePreview && (
              <p className="text-[14px] font-[510] leading-[28px] tracking-[-0.03em] text-[#B41759]">
                {imageHelperText || 'Please upload a photo'}
              </p>
            )}
          </div>

          <div className="flex w-full flex-col gap-[2px]">
            <label className="text-[14px] font-[700] leading-[28px] tracking-[-0.02em] text-[#FDFDFD]">
              Caption
            </label>
            <div
              className={`flex min-h-[101px] items-start rounded-[12px] border ${hasError && !caption.trim() ? 'border-[#B41759]' : 'border-[#181D27]'} bg-[#0A0D12] px-4 py-3`}
            >
              <textarea
                value={caption}
                onChange={(event) => {
                  const nextValue = event.target.value;
                  setCaption(nextValue);
                  if (imagePreview && nextValue.trim()) {
                    return;
                  }
                }}
                placeholder="Create your caption"
                className="min-h-[80px] w-full resize-none bg-transparent text-[16px] font-[400] leading-[30px] tracking-[-0.02em] text-[#FDFDFD] outline-none placeholder:text-[#535862]"
              />
            </div>
            {hasError && !caption.trim() && (
              <p className="text-[14px] font-[510] leading-[28px] tracking-[-0.03em] text-[#B41759]">
                Please add a caption
              </p>
            )}
          </div>

          <button
            type="button"
            onClick={handleShare}
            disabled={isUploading}
            className={`flex h-[48px] w-full items-center justify-center rounded-full text-[16px] font-[700] leading-[30px] tracking-[-0.02em] text-[#FDFDFD] transition-all duration-200 ${
              isUploading
                ? 'cursor-not-allowed bg-[#6B7280] hover:bg-[#6B7280]'
                : 'bg-[#6936F2] hover:bg-[#7F51F9]'
            }`}
          >
            {isUploading ? 'Uploading...' : 'Share'}
          </button>
        </div>
      </main>
    </div>
  );
};

export default AddPost;
