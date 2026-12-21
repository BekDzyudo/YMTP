import React, { useContext, useEffect, useState } from "react";
import { AuthContext } from "../context/AuthContext";
import { useTranslation } from "../i18n/LanguageContext";
import { langHeaders } from "../i18n/i18n";

function useGetFetchProfile(url, lookAtLogout) {
  const [data, setData] = useState(null);
  const [isPending, setIsPending] = useState(false);
  const [error, setError] = useState(null);

  const { auth, refresh, isTokenExpired } = useContext(AuthContext);
  const { lang } = useTranslation();

  useEffect(() => {
    // Logout: oldingi foydalanuvchi ma'lumoti (masalan, Header'dagi rasm) darhol tozalanadi
    if (!auth.refreshToken) {
      setData(null);
      setIsPending(false);
      return;
    }

    // Eskirgan so'rov javobi logout yoki token almashganidan keyin yozilib qolmasin
    let cancelled = false;
    const refreshToken = localStorage.getItem("refreshToken");
 
    const fetchData = async () => {
      setIsPending(true);
      try {
        let req = ""
        if(refreshToken && !(await isTokenExpired(refreshToken))){
          req = await fetch(url, {
            headers: {
              "Content-Type": "application/json",
              Authorization: "Bearer " + auth.accessToken,
              ...langHeaders(lang),
            },
          });
        }

        if (req.status === 401) {
          await refresh(); // Access tokenni yangilash
          const retryReq = await fetch(url, {
            headers: {
              "Content-Type": "application/json",
              Authorization: "Bearer " + auth.accessToken, // Yangi token bilan
              ...langHeaders(lang),
            },
          });

          if (!retryReq.ok) {
            throw new Error(retryReq.statusText);
          }
          const retryData = await retryReq.json();
          if (!cancelled) setData(retryData);
          
        } else if (!req.ok) {
          throw new Error(req.statusText);
        } else {
          const data = await req.json();
          if (!cancelled) setData(data);
        }

        if (!cancelled) setIsPending(false);
      } catch (err) {
        if (cancelled) return;
        setError(err.message);
        // console.log(err.message);
        setIsPending(false);
      }
    };
    fetchData();
    return () => {
      cancelled = true;
    };
  }, [url, auth.accessToken, auth.refreshToken, lookAtLogout, lang]);

  return { data, isPending, error };
}

export default useGetFetchProfile;
