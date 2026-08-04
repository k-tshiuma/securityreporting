/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Shield, Activity, Lock, Mail, Eye, EyeOff, ArrowRight, CornerDownRight, HelpCircle } from 'lucide-react';

interface LoginViewProps {
  onLoginSuccess: (name: string, email: string) => void;
}

export default function LoginView({ onLoginSuccess }: LoginViewProps) {
  const [email, setEmail] = useState('admin@securikin.gov');
  const [password, setPassword] = useState('password123');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) {
      setErrorMsg('Please enter both email and password.');
      return;
    }

    setIsLoading(true);
    setErrorMsg('');

    // Simulate network authentication
    setTimeout(() => {
      setIsLoading(false);
      // Simple default validations
      onLoginSuccess('Admin. Miller', email);
    }, 1200);
  };

  return (
    <div className="min-h-screen w-full flex flex-col justify-between bg-[#f7f9fb] text-[#191c1e] font-sans overflow-x-hidden relative">
      {/* Muted background grid map texture */}
      <div 
        className="absolute inset-0 opacity-[0.03] -z-10 pointer-events-none bg-cover bg-center grayscale" 
        style={{ backgroundImage: 'url("https://lh3.googleusercontent.com/aida-public/AB6AXuA-Na0ah0p6BI7WcP-m0qOn1116a64-ta37qj4rmwTFtQfprZuHODXZ3BP5aHc1So8hKWJs2nUucxJlymH9bqOgBEL3yEXymVam6RoyN_TsMkNZzVOmVixawEVFvumLIcJtLtoo7wMKMdZwXP_QHn566Lc8Kq_wDmpMX1q2N_m00O3FWMWXYgS1T050ZmMCwHonMa5XDPKjgBcGMCaY2c_7kmAxzZZjh7KGx1zWiNXFbAmt6Ucgil25vfW7PArDLBzIQ-PQQ1jvG14")' }}
      />
      <div className="absolute inset-0 bg-gradient-to-tr from-[#f2f4f6]/50 via-transparent to-[#f7f9fb]/80 -z-10" />

      {/* Main Container */}
      <div className="flex-1 max-w-7xl mx-auto w-full px-4 md:px-6 py-12 flex flex-col lg:flex-row items-center justify-center gap-12 lg:gap-16">
        
        {/* Left column: Brand Showcase */}
        <div className="hidden lg:flex flex-col max-w-xl text-left">
          <div className="mb-4">
            <span className="bg-[#bb0112]/10 text-[#bb0112] px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider">
              OFFICIAL PORTAL
            </span>
          </div>
          <h1 className="text-5xl font-extrabold tracking-tight text-black mb-4">
            SecuriKin
          </h1>
          <p className="text-base text-[#45474a] leading-relaxed mb-10">
            Building safer communities together through high-fidelity data, real-time reporting, and authoritative public safety intelligence.
          </p>

          {/* Core features block */}
          <div className="space-y-6">
            <div className="flex items-start gap-4">
              <div className="p-2 bg-[#bb0112]/10 rounded-lg text-[#bb0112] shrink-0 mt-0.5">
                <Shield className="w-5 h-5 fill-current" />
              </div>
              <div>
                <h3 className="font-semibold text-lg text-black">Enterprise Security</h3>
                <p className="text-sm text-[#45474a] mt-0.5">Multi-factor authentication and government-grade encryption.</p>
              </div>
            </div>

            <div className="flex items-start gap-4">
              <div className="p-2 bg-[#bb0112]/10 rounded-lg text-[#bb0112] shrink-0 mt-0.5">
                <Activity className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-semibold text-lg text-black">Instant Response</h3>
                <p className="text-sm text-[#45474a] mt-0.5">Real-time incident streaming for immediate situational awareness.</p>
              </div>
            </div>
          </div>
        </div>

        {/* Right column: Login Card */}
        <div className="w-full max-w-md">
          {/* Logo on mobile/tablet */}
          <div className="lg:hidden flex flex-col items-center mb-8 text-center">
            <h1 className="text-3xl font-extrabold text-black">SecuriKin</h1>
            <p className="text-sm text-[#45474a] mt-1">Building safer communities together</p>
          </div>

          <div className="bg-white rounded-xl shadow-sm border border-[#c6c6ca] p-8 md:p-10 relative overflow-hidden backdrop-blur-md">
            <div className="mb-8 text-left">
              <h2 className="text-2xl font-bold text-black mb-1">Sign In</h2>
              <p className="text-sm text-[#45474a]">Access your agency dashboard and safety feeds.</p>
            </div>

            {errorMsg && (
              <div className="mb-4 p-3 bg-red-50 border-l-4 border-red-500 rounded text-xs text-red-700">
                {errorMsg}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-6" id="loginForm">
              
              {/* Username/Email Input */}
              <div className="space-y-1.5 text-left">
                <label htmlFor="email" className="block text-xs font-bold text-[#45474a] uppercase tracking-wider">
                  Email or Username
                </label>
                <div className="relative">
                  <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#76777b] w-4 h-4" />
                  <input
                    id="email"
                    type="text"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@agency.gov"
                    required
                    className="w-full pl-10 pr-4 py-3 bg-[#f2f4f6] text-sm text-black border border-[#c6c6ca] rounded-lg focus:outline-none focus:border-black focus:ring-1 focus:ring-black transition-all"
                  />
                </div>
              </div>

              {/* Password Input */}
              <div className="space-y-1.5 text-left">
                <div className="flex justify-between items-center">
                  <label htmlFor="password" className="block text-xs font-bold text-[#45474a] uppercase tracking-wider">
                    Password
                  </label>
                  <a
                    href="#"
                    onClick={(e) => { e.preventDefault(); alert('Please contact your department administrator for a credentials reset.'); }}
                    className="text-xs font-bold text-[#bb0112] hover:underline"
                  >
                    Forgot Password?
                  </a>
                </div>
                <div className="relative">
                  <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#76777b] w-4 h-4" />
                  <input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    required
                    className="w-full pl-10 pr-10 py-3 bg-[#f2f4f6] text-sm border border-[#c6c6ca] rounded-lg focus:outline-none focus:border-black focus:ring-1 focus:ring-black transition-all"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#76777b] hover:text-black transition-colors"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {/* Remember Me Toggle */}
              <div className="flex items-center gap-2.5 text-left">
                <input
                  id="remember"
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="w-4 h-4 text-black border-[#c6c6ca] rounded focus:ring-black transition-colors accent-black"
                />
                <label htmlFor="remember" className="text-xs text-[#45474a] cursor-pointer selection:bg-transparent">
                  Keep me logged in for 30 days
                </label>
              </div>

              {/* Submit Button */}
              <button
                type="submit"
                disabled={isLoading}
                className={`w-full bg-[#191c1e] text-white py-3 rounded-lg font-semibold text-sm hover:bg-black transition-all duration-200 active:scale-[0.98] flex items-center justify-center gap-2 shadow-sm ${
                  isLoading ? 'opacity-80 cursor-not-allowed' : ''
                }`}
              >
                {isLoading ? (
                  <>
                    <svg className="animate-spin h-4 w-4 text-white" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                    </svg>
                    Authenticating...
                  </>
                ) : (
                  <>
                    Login
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </form>

            {/* Support / Contact Administrators */}
            <div className="mt-8 pt-6 border-t border-[#c6c6ca] flex flex-col gap-4">
              <button
                onClick={() => alert('Support Portal is available. Dispatch line: +243 812 345 678.')}
                className="w-full bg-[#eceef0] hover:bg-[#e0e3e5] text-[#191c1e] py-2.5 rounded-lg text-xs font-semibold border border-[#c6c6ca] transition-all flex items-center justify-center gap-2"
              >
                <HelpCircle className="w-4 h-4 text-[#45474a]" />
                Contact Administrator
              </button>

              <p className="text-center text-xs text-[#45474a]">
                Don't have an account?{' '}
                <a
                  href="#"
                  onClick={(e) => { e.preventDefault(); alert('Access requests must be verified by a District Commissioner or IT Security Lead.'); }}
                  className="text-[#bb0112] font-semibold hover:underline"
                >
                  Request Access
                </a>
              </p>
            </div>
          </div>

          {/* Secure Partner trust icons */}
          <div className="mt-8 flex justify-center items-center gap-6 opacity-40 hover:opacity-70 transition-opacity duration-300">
            <span className="text-[10px] uppercase font-bold tracking-widest text-[#76777b]">
              ENCRYPTED CONSOLE
            </span>
            <div className="h-4 w-[1px] bg-[#c6c6ca]" />
            <span className="text-[10px] uppercase font-bold tracking-widest text-[#76777b]">
              SECURE LINK 256-BIT
            </span>
          </div>
        </div>
      </div>

      {/* Global Footer */}
      <footer className="w-full py-6 px-6 bg-[#f2f4f6] border-t border-[#c6c6ca] flex flex-col md:flex-row justify-between items-center gap-4 text-[#45474a] text-xs">
        <div className="font-bold uppercase tracking-wider text-black">SecuriKin</div>
        <p className="text-center md:text-left">
          © 2026 SecuriKin Public Safety Platform. All rights reserved.
        </p>
        <div className="flex gap-6">
          <a href="#" onClick={(e) => { e.preventDefault(); alert('Privacy policy is government-regulated.'); }} className="hover:text-black transition-colors">Privacy Policy</a>
          <a href="#" onClick={(e) => { e.preventDefault(); alert('Subject to official public safety intelligence laws.'); }} className="hover:text-black transition-colors">Terms of Service</a>
        </div>
      </footer>
    </div>
  );
}
