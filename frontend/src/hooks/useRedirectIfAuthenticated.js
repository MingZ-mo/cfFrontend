import { useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import useAuthStore from "../stores/useAuthStore";
import { employeeAPI } from "../services";
import { isTokenValid } from "../utils/authSession";
import { resolveAuthenticatedLandingPath } from "../utils/employeeAccess";

/**
 * Tự động điều hướng khỏi các trang auth (/login, /register, /forgot-password)
 * khi đã đăng nhập hoặc vừa đăng nhập thành công ở một tab khác.
 */
export function useRedirectIfAuthenticated({ skip = false, fromPath = null } = {}) {
  const navigate = useNavigate();
  const { isInitialized, isAuthenticated, user, token } = useAuthStore();
  const isRedirectingRef = useRef(false);

  useEffect(() => {
    if (skip || isRedirectingRef.current) return;
    if (!isInitialized || !isAuthenticated || !user || !isTokenValid(token)) {
      return;
    }

    let isCancelled = false;
    isRedirectingRef.current = true;

    const redirect = async () => {
      try {
        const targetPath = await resolveAuthenticatedLandingPath(
          user,
          employeeAPI.getMyProfile,
          fromPath,
        );
        if (isCancelled) {
          isRedirectingRef.current = false;
          return;
        }
        navigate(targetPath, { replace: true });
      } catch {
        isRedirectingRef.current = false;
      }
    };

    void redirect();

    return () => {
      isCancelled = true;
    };
  }, [skip, fromPath, isInitialized, isAuthenticated, user, token, navigate]);
}

export default useRedirectIfAuthenticated;
