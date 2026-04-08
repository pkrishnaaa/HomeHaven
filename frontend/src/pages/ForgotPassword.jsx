import { useState } from "react";
import { Mail, ArrowLeft, CheckCircle } from "lucide-react";
import { Link } from "react-router-dom";
import { useForm } from "react-hook-form";
import axios from "axios";

import Logo from "../components/layout/Logo";
import InputField from "../components/ui/InputField";
import LeftPanel from "../components/layout/LeftPanel";
import { toast } from "react-toastify";

export default function ForgotPassword() {
  const [loading, setLoading] = useState(false);
  const [emailSent, setEmailSent] = useState(false);
  const [submittedEmail, setSubmittedEmail] = useState("");

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm();

  const submitHandler = async (data) => {
    try {
      setLoading(true);

      const res = await axios.post(
        "http://localhost:5000/user/forgot-password",
        data,
        { withCredentials: true }
      );

      setSubmittedEmail(data.email);
      setEmailSent(true);
      toast.success(res.data?.message || "Reset link sent to your email!");
    } catch (error) {
      console.log(error);
      toast.error(
        error.response?.data?.message || "Something went wrong. Try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex justify-center items-center bg-[#f5f3ec] p-4">
      <div className="grid lg:grid-cols-2 bg-white rounded-3xl shadow-xl max-w-4xl w-full overflow-hidden">
        <LeftPanel />

        <div className="p-10">
          <Logo />

          {!emailSent ? (
            <>
              {/* Back to Login */}
              <Link
                to="/login"
                className="inline-flex items-center gap-1.5 text-sm text-[#6b8c3e] hover:text-[#3d5028] mt-6 transition-colors"
              >
                <ArrowLeft size={15} />
                Back to login
              </Link>

              <h1 className="text-2xl font-bold mt-4 text-[#2d3a1e]">
                Forgot your password?
              </h1>
              <p className="text-sm text-[#8aab5c] mt-1.5">
                No worries! Enter your email and we'll send you a reset link.
              </p>

              <form
                onSubmit={handleSubmit(submitHandler)}
                className="space-y-4 mt-6"
              >
                <InputField
                  label="Email"
                  icon={Mail}
                  {...register("email", {
                    required: "Email is required",
                    pattern: {
                      value: /^\S+@\S+$/i,
                      message: "Invalid email address",
                    },
                  })}
                  error={errors.email?.message}
                  placeholder="rahul@example.com"
                />

                <button
                  type="submit"
                  className={`w-full mt-2 bg-[#6b8c3e] text-white py-3 rounded-xl hover:bg-[#5a7a30] transition-colors shadow-sm ${
                    loading && "opacity-50"
                  }`}
                  disabled={loading}
                >
                  {loading ? "Sending..." : "Send reset link"}
                </button>
              </form>

              <p className="text-sm mt-6 text-center text-[#5a7a30]">
                Remembered it?{" "}
                <Link
                  to="/login"
                  className="text-[#3d5028] font-semibold hover:underline"
                >
                  Sign in
                </Link>
              </p>
            </>
          ) : (
            /* ── Success State ── */
            <div className="flex flex-col items-center justify-center h-full mt-10 text-center">
              <div className="w-16 h-16 rounded-full bg-[#eef4e6] flex items-center justify-center mb-5">
                <CheckCircle size={34} className="text-[#6b8c3e]" />
              </div>

              <h1 className="text-2xl font-bold text-[#2d3a1e]">
                Check your email
              </h1>
              <p className="text-sm text-[#8aab5c] mt-2 max-w-xs">
                We've sent a password reset link to{" "}
                <span className="font-semibold text-[#3d5028]">
                  {submittedEmail}
                </span>
                . It may take a minute to arrive.
              </p>

              <p className="text-xs text-[#b0aa9a] mt-6">
                Didn't receive it?{" "}
                <button
                  onClick={() => setEmailSent(false)}
                  className="text-[#6b8c3e] hover:underline font-medium"
                >
                  Try again
                </button>
              </p>

              <Link
                to="/login"
                className="inline-flex items-center gap-1.5 text-sm text-[#6b8c3e] hover:text-[#3d5028] mt-8 transition-colors"
              >
                <ArrowLeft size={15} />
                Back to login
              </Link>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
