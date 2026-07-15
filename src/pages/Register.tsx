import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import LogoSocialityDesktop from '../assets/Design System/LogoSociality-Desktop.png';
import LoginBackground from '../assets/Design System/LoginBackground.png';
import { registerAccount } from '../services/socialApi';

const Register = () => {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    email: '',
    username: '',
    phoneNumber: '',
    password: '',
    confirmPassword: '',
  });
  const [status, setStatus] = useState<'init' | 'error' | 'fill'>('init');
  const [errors, setErrors] = useState<Record<string, string>>({});

  const handleChange = (field: keyof typeof form, value: string) => {
    setForm((prev) => ({ ...prev, [field]: value }));

    const hasAllFields = Object.values({ ...form, [field]: value }).every(
      (value) => value.trim() !== ''
    );
    setStatus(hasAllFields ? 'fill' : 'init');

    setErrors((prev) => {
      const nextErrors = { ...prev };
      if (value.trim()) {
        delete nextErrors[field];
      } else if (field === 'email') {
        nextErrors[field] = 'Please add your email';
      } else if (field === 'username') {
        nextErrors[field] = 'Please add your username';
      } else if (field === 'phoneNumber') {
        nextErrors[field] = 'Please add your phone number';
      } else if (field === 'password') {
        nextErrors[field] = 'Please add your password';
      } else if (field === 'confirmPassword') {
        nextErrors[field] = 'Please confirm your password';
      }
      return nextErrors;
    });
  };

  return (
    <div className="min-h-screen w-full overflow-hidden bg-black text-white">
      <div className="relative mx-auto flex min-h-screen w-full max-w-[1440px] items-center justify-center overflow-hidden px-6 py-10 lg:px-10">
        <img
          src={LoginBackground}
          alt="Register background"
          className="absolute inset-0 h-full w-full object-cover"
        />

        <div className="relative z-10 w-full max-w-[523px] rounded-[16px] border border-[#181D27] bg-[rgba(0,0,0,0.2)] px-6 py-10 shadow-[0_0_0_1px_rgba(255,255,255,0.02),0_20px_60px_rgba(0,0,0,0.35)] backdrop-blur-[50px] sm:px-8">
          <div className="mb-8 flex justify-center">
            <img
              src={LogoSocialityDesktop}
              alt="Sociality logo"
              className="h-[36px] w-[137px] object-contain"
            />
          </div>

          <div className="space-y-5">
            <div className="space-y-2">
              <label className="block text-[14px] font-[700] leading-[28px] tracking-[-0.02em] text-white">
                Email
              </label>
              <div
                className={`flex h-[48px] items-center rounded-[12px] border px-4 transition-colors ${
                  status === 'error' || errors.email
                    ? 'border-[#B41759] bg-[#0A0D12]'
                    : 'border-[#181D27] bg-[#0A0D12]'
                }`}
              >
                <input
                  type="email"
                  value={form.email}
                  onChange={(e) => handleChange('email', e.target.value)}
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

            <div className="space-y-2">
              <label className="block text-[14px] font-[700] leading-[28px] tracking-[-0.02em] text-white">
                Username
              </label>
              <div
                className={`flex h-[48px] items-center rounded-[12px] border px-4 transition-colors ${
                  status === 'error' || errors.username
                    ? 'border-[#B41759] bg-[#0A0D12]'
                    : 'border-[#181D27] bg-[#0A0D12]'
                }`}
              >
                <input
                  type="text"
                  value={form.username}
                  onChange={(e) => handleChange('username', e.target.value)}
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

            <div className="space-y-2">
              <label className="block text-[14px] font-[700] leading-[28px] tracking-[-0.02em] text-white">
                Phone Number
              </label>
              <div
                className={`flex h-[48px] items-center rounded-[12px] border px-4 transition-colors ${
                  status === 'error' || errors.phoneNumber
                    ? 'border-[#B41759] bg-[#0A0D12]'
                    : 'border-[#181D27] bg-[#0A0D12]'
                }`}
              >
                <input
                  type="tel"
                  value={form.phoneNumber}
                  onChange={(e) => handleChange('phoneNumber', e.target.value)}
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

            <div className="space-y-2">
              <label className="block text-[14px] font-[700] leading-[28px] tracking-[-0.02em] text-white">
                Password
              </label>
              <div
                className={`flex h-[48px] items-center rounded-[12px] border px-4 transition-colors ${
                  status === 'error' || errors.password
                    ? 'border-[#B41759] bg-[#0A0D12]'
                    : 'border-[#181D27] bg-[#0A0D12]'
                }`}
              >
                <input
                  type="password"
                  value={form.password}
                  onChange={(e) => handleChange('password', e.target.value)}
                  placeholder="Enter your password"
                  className="w-full bg-transparent text-[16px] font-[400] leading-[30px] tracking-[-0.02em] text-white outline-none placeholder:text-[#535862]"
                />
              </div>
              {errors.password && (
                <p className="text-[12px] font-[400] leading-[20px] text-[#B41759]">
                  {errors.password}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <label className="block text-[14px] font-[700] leading-[28px] tracking-[-0.02em] text-white">
                Confirm Password
              </label>
              <div
                className={`flex h-[48px] items-center rounded-[12px] border px-4 transition-colors ${
                  status === 'error' || errors.confirmPassword
                    ? 'border-[#B41759] bg-[#0A0D12]'
                    : 'border-[#181D27] bg-[#0A0D12]'
                }`}
              >
                <input
                  type="password"
                  value={form.confirmPassword}
                  onChange={(e) => handleChange('confirmPassword', e.target.value)}
                  placeholder="Enter your confirm password"
                  className="w-full bg-transparent text-[16px] font-[400] leading-[30px] tracking-[-0.02em] text-white outline-none placeholder:text-[#535862]"
                />
              </div>
              {errors.confirmPassword && (
                <p className="text-[12px] font-[400] leading-[20px] text-[#B41759]">
                  {errors.confirmPassword}
                </p>
              )}
            </div>

            <button
              type="button"
              className="flex h-[48px] w-full items-center justify-center rounded-full bg-[#6936F2] text-[16px] font-[700] leading-[30px] tracking-[-0.02em] text-[#FDFDFD] transition-all duration-300 hover:bg-[#7F51F9] hover:shadow-[0_0_24px_rgba(127,81,249,0.55)]"
              onClick={async () => {
                const nextErrors: Record<string, string> = {};
                const hasAllFields = Object.values(form).every((value) => value.trim() !== '');

                if (!form.email.trim()) {
                  nextErrors.email = 'Please add your email';
                }

                if (!form.username.trim()) {
                  nextErrors.username = 'Please add your username';
                }

                if (!form.phoneNumber.trim()) {
                  nextErrors.phoneNumber = 'Please add your phone number';
                }

                if (!form.password.trim()) {
                  nextErrors.password = 'Please add your password';
                }

                if (!form.confirmPassword.trim()) {
                  nextErrors.confirmPassword = 'Please confirm your password';
                } else if (form.password !== form.confirmPassword) {
                  nextErrors.confirmPassword = 'Passwords do not match';
                }

                setErrors(nextErrors);

                if (Object.keys(nextErrors).length > 0 || !hasAllFields) {
                  setStatus('error');
                  return;
                }

                const response = await registerAccount({
                  email: form.email,
                  username: form.username,
                  phoneNumber: form.phoneNumber,
                  password: form.password,
                  name: form.username,
                });

                if (response.success) {
                  setStatus('fill');
                  navigate('/timeline');
                } else {
                  setStatus('error');
                }
              }}
            >
              Register
            </button>

            <div className="flex items-center justify-center gap-1 text-[16px] leading-[30px] tracking-[-0.02em]">
              <span className="text-[#FDFDFD]">Already have an account?</span>
              <button
                type="button"
                className="font-[700] text-[#7F51F9] transition-all duration-300 hover:text-[#9b7dfc] hover:drop-shadow-[0_0_10px_rgba(127,81,249,0.6)]"
                onClick={() => navigate('/login')}
              >
                Login
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Register;
