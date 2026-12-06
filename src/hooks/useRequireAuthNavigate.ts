import { useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { useApp } from "@/contexts/AppContext";

/**
 * Returns a navigate function that opens the login modal instead of navigating
 * when nobody is signed in. Use it for every link to a members-only page so the
 * rule is the same across desktop and mobile navigation.
 */
export function useRequireAuthNavigate() {
  const navigate = useNavigate();
  const { user, setIsLoginModalOpen } = useApp();

  return useCallback(
    (path: string) => {
      if (user) navigate(path);
      else setIsLoginModalOpen(true);
    },
    [user, navigate, setIsLoginModalOpen],
  );
}
