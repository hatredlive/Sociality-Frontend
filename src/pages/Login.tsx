import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import LogoSocialityDesktop from '../assets/Design System/LogoSociality-Desktop.png';
import LoginBackground from '../assets/Design System/LoginBackground.png';
import { loginAccount } from '../services/socialApi';

const Login = () => {
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: '', password: '' });
  const [status, setStatus] = useState<'init' | 'error' | 'fill'>('init');
  const [errorMessage, setErrorMessage] = useState('');
  const helperText = 'Incorrect email or password.';

  const handleChange = (field: 'email' | 'password', value: string) => {
    const nextForm = { ...form, [field]: value };
    setForm(nextForm);
    if (nextForm.email && nextForm.password) {
      setStatus('fill');
    } else {
      setStatus('init');
    }
    if (errorMessage) {
      setErrorMessage('');
    }
  };

  return (
    <div className="min-h-screen w-full overflow-hidden bg-black text-white">
      <div className="relative mx-auto flex min-h-screen w-full max-w-[1440px] flex-col items-center justify-center overflow-hidden px-6 py-10 lg:px-10 md:py-10 sm:pt-24">
        <img
          src={LoginBackground}
          alt="Login background"
          className="absolute inset-0 h-full w-full object-cover"
        />

        <div className="relative z-10 w-full max-w-[446px] rounded-[16px] border border-[#181D27] bg-[rgba(0,0,0,0.2)] px-6 py-10 backdrop-blur-[20px] sm:px-8">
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
                className={`flex h-[48px] items-center rounded-[12px] border px-4 ${
                  status === 'error'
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
              {status === 'error' && (
                <p className="text-[12px] font-[400] leading-[20px] text-[#B41759]">{helperText}</p>
              )}
            </div>

            <div className="space-y-2">
              <label className="block text-[14px] font-[700] leading-[28px] tracking-[-0.02em] text-white">
                Password
              </label>
              <div
                className={`flex h-[48px] items-center rounded-[12px] border px-4 ${
                  status === 'error'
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
              {status === 'error' && (
                <p className="text-[12px] font-[400] leading-[20px] text-[#B41759]">{helperText}</p>
              )}
            </div>

            <button
              type="button"
              className="flex h-[48px] w-full items-center justify-center rounded-full bg-[#6936F2] text-[16px] font-[700] leading-[30px] tracking-[-0.02em] text-[#FDFDFD] transition hover:bg-[#7F51F9]"
              onClick={async () => {
                if (!form.email || !form.password) {
                  setStatus('init');
                  return;
                }

                const response = await loginAccount(form.email, form.password);
                if (response.success) {
                  setStatus('fill');
                  setErrorMessage('');
                  navigate('/timeline');
                } else {
                  setStatus('error');
                  setErrorMessage(helperText);
                }
              }}
            >
              Login
            </button>

            <div className="flex items-center justify-center gap-1 text-[16px] leading-[30px] tracking-[-0.02em]">
              <span className="text-[#FDFDFD]">Don&apos;t have an account?</span>
              <button
                type="button"
                className="font-[700] text-[#7F51F9] transition-all duration-300 hover:text-[#9b7dfc] hover:drop-shadow-[0_0_10px_rgba(127,81,249,0.6)]"
                onClick={() => navigate('/register')}
              >
                Register
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;
