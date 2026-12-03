import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Eye, EyeOff, Fingerprint, Lock, Mail, ArrowRight } from 'lucide-react';
import { motion } from 'motion/react';
import { AvodalBrand } from '../../components/layout/AvodalBrand';
import { useAppData } from '../../store/AppDataContext';

const loginSchema = z.object({
  email: z.string().min(1, 'Email address is required').email('Enter a valid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
  rememberMe: z.boolean().optional(),
});

type LoginFormValues = z.infer<typeof loginSchema>;

export const LoginPage: React.FC = () => {
  const navigate = useNavigate();
  const { loginWithCredentials } = useAppData();
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: 'admin@savannacrest.co.ke',
      password: 'Password123!',
      rememberMe: true,
    },
  });

  const onSubmit = (data: LoginFormValues) => {
    setAuthError(null);
    setSubmitting(true);
    window.setTimeout(() => {
      const result = loginWithCredentials(data.email, data.password);
      setSubmitting(false);
      if (result.ok) {
        navigate('/dashboard', { replace: true });
      } else {
        setAuthError(result.error ?? 'Authentication failed.');
      }
    }, 350);
  };

  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-2 bg-white">
      {/* Left Form Panel */}
      <div className="flex flex-col justify-between px-6 py-8 sm:px-12 lg:px-16 xl:px-24">
        <div>
          <AvodalBrand variant="light" />
        </div>

        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
          className="mx-auto w-full max-w-md py-10"
        >
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#0D1117]">
            Welcome back
          </h1>
          <p className="mt-2 text-sm text-[#6B7280]">
            Sign in to the Employee Attendance administration console to monitor shifts, employee punches, and biometric terminals.
          </p>

          {authError && (
            <div
              role="alert"
              className="mt-5 rounded-md border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-[#DC2626]"
            >
              {authError}
            </div>
          )}

          <form onSubmit={handleSubmit(onSubmit)} noValidate className="mt-6 space-y-4">
            <div>
              <label htmlFor="email" className="block text-xs font-medium text-[#0D1117]">
                Work Email
              </label>
              <div className="relative mt-1.5">
                <Mail
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B7280]"
                  aria-hidden="true"
                />
                <input
                  id="email"
                  type="email"
                  autoComplete="email"
                  {...register('email')}
                  className="w-full rounded-md border border-[#E5E7EB] bg-white py-2.5 pl-9 pr-3 text-sm text-[#0D1117] placeholder:text-[#9CA3AF] focus:border-[#2563EB] focus:outline-none"
                  placeholder="name@company.com"
                />
              </div>
              {errors.email && (
                <p className="mt-1 text-xs text-[#DC2626]">{errors.email.message}</p>
              )}
            </div>

            <div>
              <div className="flex items-center justify-between">
                <label htmlFor="password" className="block text-xs font-medium text-[#0D1117]">
                  Password
                </label>
                <Link
                  to="/forgot-password"
                  className="text-xs font-medium text-[#2563EB] hover:text-blue-700 transition-colors"
                >
                  Forgot password?
                </Link>
              </div>
              <div className="relative mt-1.5">
                <Lock
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B7280]"
                  aria-hidden="true"
                />
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  {...register('password')}
                  className="w-full rounded-md border border-[#E5E7EB] bg-white py-2.5 pl-9 pr-10 text-sm text-[#0D1117] placeholder:text-[#9CA3AF] focus:border-[#2563EB] focus:outline-none"
                  placeholder="Enter your password"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-[#6B7280] hover:text-[#0D1117]"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              {errors.password && (
                <p className="mt-1 text-xs text-[#DC2626]">{errors.password.message}</p>
              )}
            </div>

            <div className="flex items-center justify-between pt-1">
              <label className="inline-flex items-center gap-2 text-xs text-[#374151] cursor-pointer">
                <input
                  type="checkbox"
                  {...register('rememberMe')}
                  className="h-4 w-4 rounded border-[#E5E7EB] text-[#2563EB] focus:ring-[#2563EB]"
                />
                <span>Keep me signed in on this workstation</span>
              </label>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-md bg-[#2563EB] px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-60 transition-colors"
            >
              <span>{submitting ? 'Signing in...' : 'Sign in'}</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>
        </motion.div>

        <div aria-hidden="true" />
      </div>

      {/* Right Deep Navy Branding Panel */}
      <div className="hidden lg:flex flex-col justify-center bg-[#0D1117] p-12 xl:p-16 text-white">
        <div className="my-auto max-w-lg">
          <div className="inline-flex items-center gap-2 rounded-md border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-medium text-slate-200">
            <Fingerprint className="h-3.5 w-3.5 text-[#2563EB]" />
            <span>Biometric Workforce Command</span>
          </div>

          <h2 className="mt-5 text-3xl font-semibold tracking-tight text-white leading-snug">
            Employee Attendance
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-slate-300">
            Precision time and attendance tracking built for hospitality operations. Pair biometric terminal punches with shift rules, overnight sessions, and audited adjustments.
          </p>

          {/* Architectural Interface Schematic Graphic */}
          <div className="mt-8 rounded-lg border border-white/10 bg-[#141922] p-5">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div>
                <p className="text-xs font-medium text-white">24-Hour Shift Derivation</p>
                <p className="text-[11px] text-slate-400">Day &amp; Night Overlap</p>
              </div>
              <span className="font-mono text-xs text-emerald-400">Terminals Ready</span>
            </div>

            <div className="mt-4 space-y-2.5">
              {[
                { name: 'James Otieno', dept: 'Front Office · Day (07:00–21:00)', time: '06:50', state: 'On Duty' },
                { name: 'Mary Wanjiku', dept: 'Housekeeping · Day (07:00–21:00)', time: '06:52', state: 'On Duty' },
                { name: 'Daniel Kiprop', dept: 'Security · Night (18:30–07:30)', time: '18:24 → 07:35', state: '13h 11m' },
              ].map((row) => (
                <div
                  key={row.name}
                  className="flex items-center justify-between rounded-md border border-white/5 bg-white/[0.03] px-3.5 py-2.5"
                >
                  <div>
                    <p className="text-xs font-medium text-white">{row.name}</p>
                    <p className="text-[11px] text-slate-400">{row.dept}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-mono text-xs text-slate-200 tabular-nums">{row.time}</p>
                    <p className="text-[11px] text-blue-400">{row.state}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
