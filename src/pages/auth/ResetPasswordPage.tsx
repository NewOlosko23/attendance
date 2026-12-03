import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { ArrowLeft, CheckCircle2, Eye, EyeOff, Lock } from 'lucide-react';
import { motion } from 'motion/react';
import { AvodalBrand } from '../../components/layout/AvodalBrand';

const resetSchema = z
  .object({
    password: z
      .string()
      .min(8, 'Password must be at least 8 characters')
      .regex(/[A-Z]/, 'Include at least one uppercase letter')
      .regex(/[0-9]/, 'Include at least one number'),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

type ResetValues = z.infer<typeof resetSchema>;

function evaluateStrength(pwd: string): { score: number; label: string; color: string } {
  let score = 0;
  if (pwd.length >= 8) score++;
  if (/[A-Z]/.test(pwd)) score++;
  if (/[0-9]/.test(pwd)) score++;
  if (/[^A-Za-z0-9]/.test(pwd)) score++;
  if (score <= 1) return { score, label: 'Weak', color: 'bg-[#DC2626]' };
  if (score === 2) return { score, label: 'Fair', color: 'bg-[#D97706]' };
  if (score === 3) return { score, label: 'Good', color: 'bg-[#2563EB]' };
  return { score, label: 'Strong', color: 'bg-[#16A34A]' };
}

export const ResetPasswordPage: React.FC = () => {
  const [showPwd, setShowPwd] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [completed, setCompleted] = useState(false);

  const {
    register,
    watch,
    handleSubmit,
    formState: { errors },
  } = useForm<ResetValues>({
    resolver: zodResolver(resetSchema),
    defaultValues: { password: '', confirmPassword: '' },
  });

  const passwordVal = watch('password') || '';
  const strength = evaluateStrength(passwordVal);

  const onSubmit = () => {
    setLoading(true);
    window.setTimeout(() => {
      setLoading(false);
      setCompleted(true);
    }, 350);
  };

  return (
    <div className="min-h-screen flex flex-col justify-between bg-[#F7F8FA] px-4 py-8 sm:px-6">
      <div className="mx-auto w-full max-w-md">
        <AvodalBrand variant="light" />
      </div>

      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
        className="mx-auto w-full max-w-md rounded-lg border border-[#E5E7EB] bg-white p-6 sm:p-8 shadow-sm"
      >
        <Link
          to="/login"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#6B7280] hover:text-[#0D1117] transition-colors"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back to login</span>
        </Link>

        {!completed ? (
          <>
            <h1 className="mt-5 text-xl font-semibold text-[#0D1117]">Set new password</h1>
            <p className="mt-1.5 text-sm text-[#6B7280]">
              Choose a strong password for your Employee Attendance workstation account.
            </p>

            <form onSubmit={handleSubmit(onSubmit)} noValidate className="mt-6 space-y-4">
              <div>
                <label htmlFor="new-password" className="block text-xs font-medium text-[#0D1117]">
                  New Password
                </label>
                <div className="relative mt-1.5">
                  <Lock
                    className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B7280]"
                    aria-hidden="true"
                  />
                  <input
                    id="new-password"
                    type={showPwd ? 'text' : 'password'}
                    {...register('password')}
                    className="w-full rounded-md border border-[#E5E7EB] bg-white py-2.5 pl-9 pr-10 text-sm text-[#0D1117] focus:border-[#2563EB] focus:outline-none"
                    placeholder="Minimum 8 characters"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPwd((v) => !v)}
                    aria-label={showPwd ? 'Hide password' : 'Show password'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-[#6B7280] hover:text-[#0D1117]"
                  >
                    {showPwd ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
                {passwordVal.length > 0 && (
                  <div className="mt-2">
                    <div className="flex gap-1">
                      {[1, 2, 3, 4].map((step) => (
                        <div
                          key={step}
                          className={`h-1 flex-1 rounded-full ${
                            step <= strength.score ? strength.color : 'bg-[#E5E7EB]'
                          }`}
                        />
                      ))}
                    </div>
                    <p className="mt-1 text-[11px] text-[#6B7280]">
                      Password strength: <span className="font-medium text-[#0D1117]">{strength.label}</span>
                    </p>
                  </div>
                )}
                {errors.password && (
                  <p className="mt-1 text-xs text-[#DC2626]">{errors.password.message}</p>
                )}
              </div>

              <div>
                <label htmlFor="confirm-password" className="block text-xs font-medium text-[#0D1117]">
                  Confirm Password
                </label>
                <div className="relative mt-1.5">
                  <Lock
                    className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B7280]"
                    aria-hidden="true"
                  />
                  <input
                    id="confirm-password"
                    type={showConfirm ? 'text' : 'password'}
                    {...register('confirmPassword')}
                    className="w-full rounded-md border border-[#E5E7EB] bg-white py-2.5 pl-9 pr-10 text-sm text-[#0D1117] focus:border-[#2563EB] focus:outline-none"
                    placeholder="Re-enter new password"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirm((v) => !v)}
                    aria-label={showConfirm ? 'Hide confirm password' : 'Show confirm password'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-[#6B7280] hover:text-[#0D1117]"
                  >
                    {showConfirm ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
                {errors.confirmPassword && (
                  <p className="mt-1 text-xs text-[#DC2626]">{errors.confirmPassword.message}</p>
                )}
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-md bg-[#2563EB] px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-60 transition-colors"
              >
                {loading ? 'Updating password...' : 'Update password'}
              </button>
            </form>
          </>
        ) : (
          <div className="mt-5">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-50 text-[#16A34A]">
              <CheckCircle2 className="h-5 w-5" />
            </div>
            <h1 className="mt-4 text-xl font-semibold text-[#0D1117]">Password updated</h1>
            <p className="mt-2 text-sm text-[#6B7280]">
              Your password has been updated. You may now return to the login screen.
            </p>
            <Link
              to="/login"
              className="mt-6 inline-flex w-full items-center justify-center rounded-md bg-[#2563EB] px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-700 transition-colors"
            >
              Return to login
            </Link>
          </div>
        )}
      </motion.div>

      <div aria-hidden="true" />
    </div>
  );
};
