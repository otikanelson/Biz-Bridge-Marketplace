// Listens for app-wide auth events raised by the API client and reacts with navigation.
import { useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";

export default function AuthEvents() {
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    const toVerify = () =>
      navigate("/verify-email", {
        state: { from: location.pathname + location.search },
      });
    window.addEventListener("bizzbridge:verify-email", toVerify);
    return () =>
      window.removeEventListener("bizzbridge:verify-email", toVerify);
  }, [navigate, location]);

  return null;
}
