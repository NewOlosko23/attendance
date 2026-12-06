import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { ArrowLeft, CheckCircle2, Mail } from 'lucide-react';
import { motion } from 'motion/react';
import { AvodalBrand } from '../../components/layout/AvodalBrand';

const forgotSchema = z.object({
  email: z.string().min(1, 'Email address is required').email('Enter a valid email address'),
});

type ForgotValues = z.infer<typeof forgotSchema>;

export const ForgotPasswordPage: React.FC = () => {
  const [submittedEmail, setSubmittedEmail] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ForgotValues>({
    resolver: zodResolver(forgotSchema),
  });

  const onSubmit = (data: ForgotValues) => {
    setLoading(true);
    window.setTimeout(() => {
      setLoading(false);
      setSubmittedEmail(data.email);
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

        {!submittedEmail ? (
          <>
            <h1 className="mt-5 text-xl font-semibold text-[#0D1117]">Forgot your password?</h1>
            <p className="mt-1.5 text-sm text-[#6B7280]">
              Enter the email address associated with your administrator account and we will send password recovery instructions.
            </p>

            <form onSubmit={handleSubmit(onSubmit)} noValidate className="mt-6 space-y-4">
              <div>
                <label htmlFor="reset-email" className="block text-xs font-medium text-[#0D1117]">
                  Email Address
                </label>
                <div className="relative mt-1.5">
                  <Mail
                    className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B7280]"
                    aria-hidden="true"
                  />
                  <input
                    id="reset-email"
                    type="email"
                    {...register('email')}
                    className="w-full rounded-md border border-[#E5E7EB] bg-white py-2.5 pl-9 pr-3 text-sm text-[#0D1117] placeholder:text-[#9CA3AF] focus:border-[#2563EB] focus:outline-none"
                    placeholder="admin@abila.co.ke"
                  />
                </div>
                {errors.email && (
                  <p className="mt-1 text-xs text-[#DC2626]">{errors.email.message}</p>
                )}
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-md bg-[#2563EB] px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-60 transition-colors"
              >
                {loading ? 'Sending instructions...' : 'Send reset link'}
              </button>
            </form>
          </>
        ) : (
          <div className="mt-5">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-50 text-[#16A34A]">
              <CheckCircle2 className="h-5 w-5" />
            </div>
            <h1 className="mt-4 text-xl font-semibold text-[#0D1117]">Check your inbox</h1>
            <p className="mt-2 text-sm leading-relaxed text-[#6B7280]">
              If an account exists for <span className="font-medium text-[#0D1117]">{submittedEmail}</span>, a password reset link has been dispatched. Please check your spam folder if it does not arrive within a few minutes.
            </p>
            <div className="mt-6">
              <Link
                to="/login"
                className="inline-flex w-full items-center justify-center rounded-md bg-[#2563EB] px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-700 transition-colors"
              >
                Return to login
              </Link>
            </div>
          </div>
        )}
      </motion.div>

      <div aria-hidden="true" />
    </div>
  );
};
