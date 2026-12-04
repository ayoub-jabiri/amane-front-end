"use client";

import { LoaderCircle, MapPin, MapPinOff } from "lucide-react";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Button } from "@/components/ui/Button";
import type { ChatLocation } from "@/lib/api/chat";
import type { Messages } from "@/lib/i18n";

type LocationError = keyof Messages["chat"]["location"]["errors"];

interface ChatLocationToggleProps {
  /** The shared position, or `null` while the visitor has not opted in. */
  location: ChatLocation | null;
  onChange: (location: ChatLocation | null) => void;
  t: Messages["chat"]["location"];
}

const noSubscription = () => () => {};
const isGeolocationSupported = () => typeof navigator !== "undefined" && "geolocation" in navigator;

/**
 * Opt-in "share my position" switch. The browser only asks for permission when it is pressed, and
 * the position stays in memory (it is sent with the next messages, never stored). Hidden where the
 * browser has no geolocation, and the chat works the same without it.
 */
export function ChatLocationToggle({ location, onChange, t }: ChatLocationToggleProps) {
  const supported = useSyncExternalStore(noSubscription, isGeolocationSupported, () => false);
  const [locating, setLocating] = useState(false);
  const [error, setError] = useState<LocationError | null>(null);
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  if (!supported) return null;

  function share() {
    setError(null);
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        if (!mounted.current) return;
        setLocating(false);
        onChange({ latitude: coords.latitude, longitude: coords.longitude });
      },
      (failure) => {
        if (!mounted.current) return;
        setLocating(false);
        setError(failure.code === failure.PERMISSION_DENIED ? "denied" : "unavailable");
      },
      { enableHighAccuracy: false, timeout: 10_000, maximumAge: 300_000 },
    );
  }

  function stop() {
    setError(null);
    onChange(null);
  }

  return (
    <div className="mt-3">
      <Button
        size="sm"
        variant={location ? "secondary" : "ghost"}
        aria-pressed={location !== null}
        disabled={locating}
        onClick={location ? stop : share}
        leftIcon={
          locating ? (
            <LoaderCircle aria-hidden="true" size={16} strokeWidth={2} className="motion-safe:animate-spin" />
          ) : location ? (
            <MapPinOff aria-hidden="true" size={16} strokeWidth={2} />
          ) : (
            <MapPin aria-hidden="true" size={16} strokeWidth={2} />
          )
        }
      >
        {locating ? t.locating : location ? t.stop : t.share}
      </Button>
      <p aria-live="polite" className="mt-1.5 text-xs leading-5 text-muted">
        {location ? t.shared : t.privacy}
      </p>
      {error ? (
        <p role="alert" className="mt-2 rounded-2xl bg-accent/5 px-4 py-2 text-xs leading-6 text-navy-deep">
          {t.errors[error]}
        </p>
      ) : null}
    </div>
  );
}
