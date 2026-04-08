// pages/ResetPassword.jsx
// The page the user lands on after clicking the email link

import { useState } from "react";
import { Lock, Eye, EyeOff, CheckCircle } from "lucide-react";
import { Link, useSearchParams, useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import axios from "axios";

import Logo from "../components/layout/Logo";
import InputField from "../components/ui/InputField";
import LeftPanel from "../components/layout/LeftPanel";
import { toast } from "react-toastify";

export default function ResetPassword() {
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [success, setSuccess] = useState(false);

  const [searchParams] = useSearchParams();
  const token = searchParams.get("token"); // reads ?token=... from URL
  const navigate = useNavigate();

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm();

  const submitHandler = async (data) => {
    try {
      setLoading(true);

      const res = await axios.post(
        "http://localhost:5000/user/reset-password",
        { token, password: data.password },
        { withCredentials: true }
      );

      toast.success(res.data?.message);
      setSuccess(true);

      // Redirect to login after 2 seconds
      setTimeout(() => navigate("/login"), 2000);
    } catch (error) {
      console.log(error);
      toast.error(error.response?.data?.message || "Something went wrong.");
    } finally {
      setLoading(false);
    }
  };

  // If no token in URL, show error
  if (!token) {
    return (
      <div className="min-h-screen flex justify-center items-center bg-[#f5f3ec] p-4">
        <div className="bg-white rounded-3xl shadow-xl p-10 text-center max-w-sm w-full">
          <p className="text-[#2d3a1e] font-semibold text-lg">Invalid reset link</p>
          <p className="text-sm text-[#8aab5c] mt-2">
            This link is missing a token. Please request a new one.
          </p>
          <Link
            to="/forgot-password"
            className="mt-6 inline-block bg-[#6b8c3e] text-white py-2.5 px-6 rounded-xl text-sm hover:bg-[#5a7a30] transition-colors"
          >
            Request new link
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex justify-center items-center bg-[#f5f3ec] p-4">
      <div className="grid lg:grid-cols-2 bg-white rounded-3xl shadow-xl max-w-4xl w-full overflow-hidden">
        <LeftPanel />

        <div className="p-10">
          <Logo />

          {!success ? (
            <>
              <h1 className="text-2xl font-bold mt-6 text-[#2d3a1e]">
                Set new password
              </h1>
              <p className="text-sm text-[#8aab5c] mt-1.5">
                Choose a strong password you haven't used before.
              </p>

              <form
                onSubmit={handleSubmit(submitHandler)}
                className="space-y-4 mt-6"
              >
                <InputField
                  label="New Password"
                  type={showPassword ? "text" : "password"}
                  icon={Lock}
                  {...register("password", {
                    required: "Password is required",
                    minLength: {
                      value: 6,
                      message: "Password must be at least 6 characters",
                    },
                  })}
                  error={errors.password?.message}
                  placeholder="Enter new password"
                  rightEl={
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                    >
                      {showPassword ? (
                        <EyeOff size={16} className="text-[#8aab5c]" />
                      ) : (
                        <Eye size={16} className="text-[#8aab5c]" />
                      )}
                    </button>
                  }
                />

                <InputField
                  label="Confirm Password"
                  type={showConfirm ? "text" : "password"}
                  icon={Lock}
                  {...register("confirmPassword", {
                    required: "Please confirm your password",
                    validate: (val) =>
                      val === watch("password") || "Passwords do not match",
                  })}
                  error={errors.confirmPassword?.message}
                  placeholder="Re-enter new password"
                  rightEl={
                    <button
                      type="button"
                      onClick={() => setShowConfirm(!showConfirm)}
                    >
                      {showConfirm ? (
                        <EyeOff size={16} className="text-[#8aab5c]" />
                      ) : (
                        <Eye size={16} className="text-[#8aab5c]" />
                      )}
                    </button>
                  }
                />

                <button
                  type="submit"
                  className={`w-full mt-2 bg-[#6b8c3e] text-white py-3 rounded-xl hover:bg-[#5a7a30] transition-colors shadow-sm ${
                    loading && "opacity-50"
                  }`}
                  disabled={loading}
                >
                  {loading ? "Resetting..." : "Reset password"}
                </button>
              </form>
            </>
          ) : (
            <div className="flex flex-col items-center justify-center h-full mt-10 text-center">
              <div className="w-16 h-16 rounded-full bg-[#eef4e6] flex items-center justify-center mb-5">
                <CheckCircle size={34} className="text-[#6b8c3e]" />
              </div>
              <h1 className="text-2xl font-bold text-[#2d3a1e]">
                Password reset!
              </h1>
              <p className="text-sm text-[#8aab5c] mt-2">
                Redirecting you to login...
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
