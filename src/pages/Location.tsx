import { useState } from "react";
import { useNavigate } from "react-router-dom";
// Export the map picture from your design and put it here (adjust the file name if different)
import mapImg from "../assets/location.svg";

// Change this to the page users should land on after this screen
const NEXT_PATH = "/home";

type Status = "idle" | "loading" | "error";

// Turns coordinates into a street address, e.g.
// "12 Ogui Road, Ogui, Enugu, Enugu State".
// Returns undefined if the lookup fails, so the user can still continue.
const getPlaceName = async (
  lat: number,
  lng: number,
): Promise<string | undefined> => {
  try {
    const res = await fetch(
      // zoom=18 asks for building and street detail
      `https://nominatim.openstreetmap.org/reverse?format=jsonv2&zoom=18&addressdetails=1&accept-language=en&lat=${lat}&lon=${lng}`,
      { signal: AbortSignal.timeout(8000) },
    );
    if (!res.ok) return undefined;

    const data = (await res.json()) as {
      display_name?: string;
      address?: Record<string, string>;
    };
    const a = data.address ?? {};
    const parts = [
      a.road && [a.house_number, a.road].filter(Boolean).join(" "),
      a.neighbourhood ?? a.suburb ?? a.quarter,
      a.city ?? a.town ?? a.village ?? a.county,
      a.state,
    ].filter(Boolean);

    // new Set removes repeats such as "Enugu, Enugu"
    return [...new Set(parts)].join(", ") || data.display_name;
  } catch {
    return undefined;
  }
};

// Both buttons share one size
const BUTTON =
  "min-h-12 w-full max-w-72 shrink-0 rounded-lg bg-white p-3 text-[16px] font-semibold text-[#1A2B4C]";

const AllowLocation = () => {
  const navigate = useNavigate();
  const [status, setStatus] = useState<Status>("idle");
  const [errorMsg, setErrorMsg] = useState("");

  const handleAllow = () => {
    if (!("geolocation" in navigator)) {
      setStatus("error");
      setErrorMsg("Your device or browser doesn't support location.");
      return;
    }

    setStatus("loading");
    setErrorMsg("");

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const lat = position.coords.latitude;
        const lng = position.coords.longitude;

        // The button keeps showing "Getting location..." while this runs
        // If the lookup fails, show the coordinates rather than a default place
        const name =
          (await getPlaceName(lat, lng)) ??
          `${lat.toFixed(5)}, ${lng.toFixed(5)}`;

        const location = {
          lat,
          lng,
          accuracy: position.coords.accuracy,
          name, // the address shown on the home page
        };
        // Saved so other pages can read it, and also passed along to the next page
        try {
          localStorage.setItem("userLocation", JSON.stringify(location));
        } catch {
          // storage unavailable: the location is still passed along below
        }
        navigate(NEXT_PATH, { state: { location } });
      },
      (error) => {
        setStatus("error");
        if (error.code === error.PERMISSION_DENIED) {
          setErrorMsg(
            "Location is blocked. Turn it on in your browser or device settings, then try again.",
          );
        } else if (error.code === error.POSITION_UNAVAILABLE) {
          setErrorMsg(
            "We couldn't find your location. Check your connection or GPS and try again.",
          );
        } else {
          setErrorMsg("Getting your location took too long. Please try again.");
        }
      },
      // maximumAge: 0 asks for a fresh position, not an old cached one
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 },
    );
  };

  const handleNotNow = () => navigate(NEXT_PATH);

  return (
    // Phones and tablets: map above the card. Large screens: side by side.
    <div className="flex min-h-dvh w-full flex-col bg-[#FAFAFA] lg:flex-row">
      {/* Map: the image is positioned so it never pushes the page taller */}
      <div className="relative min-h-[35dvh] w-full flex-1 overflow-hidden lg:min-h-dvh">
        <img
          src={mapImg}
          alt=""
          className="absolute inset-0 h-full w-full object-cover object-top"
        />
      </div>

      {/* Card */}
      <div className="flex w-full flex-col items-center rounded-t-[20px] bg-[#1A2B4C] px-6 pt-[min(6rem,6dvh)] pb-[max(min(4rem,6dvh),env(safe-area-inset-bottom))] lg:w-[28rem] lg:shrink-0 lg:justify-center lg:rounded-none lg:py-10">
        <h1 className="text-center text-[24px] font-bold text-white min-[360px]:text-[28px]">
          Allow location access
        </h1>
        <p className="max-w-72 text-center text-[16px] text-white">
          We use your location to show nearby supermarkets and delivery options.
        </p>

        <button
          type="button"
          onClick={handleAllow}
          disabled={status === "loading"}
          className={`mt-8 ${BUTTON} ${
            status === "loading"
              ? "cursor-not-allowed opacity-70"
              : "cursor-pointer"
          }`}
        >
          {status === "loading"
            ? "Getting location..."
            : "Allow While Using App"}
        </button>

        <button
          type="button"
          onClick={handleNotNow}
          className={`mt-4 cursor-pointer ${BUTTON}`}
        >
          Not Now
        </button>

        {status === "error" && (
          <p
            role="alert"
            className="mt-4 max-w-72 text-center text-[12px] text-[#FFB4AB]"
          >
            {errorMsg}
          </p>
        )}
      </div>
    </div>
  );
};

export default AllowLocation;
