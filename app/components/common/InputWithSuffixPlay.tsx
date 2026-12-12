"use client";

import {
  useEffect,
  useRef,
  useState,
  type ClipboardEvent,
  type KeyboardEvent,
} from "react";
import { useRouter } from "next/navigation";
import { Play } from "lucide-react";
import { rootUrl } from "../../lib/urls";

const PIN_LENGTH = 4;

export function InputWithSuffixPlay() {
  const router = useRouter();
  const [digits, setDigits] = useState<string[]>(Array(PIN_LENGTH).fill(""));
  const inputRefs = useRef<Array<HTMLInputElement | null>>([]);
  const navigatedCodeRef = useRef("");

  useEffect(() => {
    const accessCode = digits.join("");
    if (
      accessCode.length === PIN_LENGTH &&
      /^\d{4}$/.test(accessCode) &&
      navigatedCodeRef.current !== accessCode
    ) {
      navigatedCodeRef.current = accessCode;
      router.push(`/play?access_code=${encodeURIComponent(accessCode)}`);
    }
  }, [digits, router]);

  const focusInput = (index: number) => {
    const input = inputRefs.current[index];
    if (!input) return;

    const previouslyFocused = document.activeElement;
    input.focus({ preventScroll: true });

    requestAnimationFrame(() => {
      if (document.activeElement === previouslyFocused) {
        input.focus({ preventScroll: true });
      }
    });
  };

  const handleChange = (index: number, value: string) => {
    if (value.length > 1) {
      const pastedDigits = value.replace(/\D/g, "").slice(0, PIN_LENGTH);
      if (pastedDigits) {
        setDigits([
          ...pastedDigits,
          ...Array(PIN_LENGTH - pastedDigits.length).fill(""),
        ]);
        focusInput(Math.min(pastedDigits.length - 1, PIN_LENGTH - 1));
      }
      return;
    }

    const digit = value.replace(/\D/g, "").slice(-1);
    setDigits((currentDigits) => {
      const nextDigits = [...currentDigits];
      nextDigits[index] = digit;
      return nextDigits;
    });

    if (digit && index < PIN_LENGTH - 1) {
      focusInput(index + 1);
    }
  };

  const handleKeyDown = (
    index: number,
    event: KeyboardEvent<HTMLInputElement>,
  ) => {
    if (event.key === "Backspace" && !digits[index] && index > 0) {
      focusInput(index - 1);
    }
  };

  const handlePaste = (event: ClipboardEvent<HTMLInputElement>) => {
    event.preventDefault();
    const pastedDigits = event.clipboardData
      .getData("text/plain")
      .replace(/\D/g, "")
      .slice(0, PIN_LENGTH);

    if (pastedDigits) {
      setDigits([
        ...pastedDigits,
        ...Array(PIN_LENGTH - pastedDigits.length).fill(""),
      ]);
      focusInput(Math.min(pastedDigits.length - 1, PIN_LENGTH - 1));
    }
  };

  return (
    <form className="play-pin-form" action={rootUrl("/play")} method="get">
      <div className="play-pin-control">
        <div className="play-pin-digits">
          {Array.from({ length: PIN_LENGTH }, (_, index) => (
            <input
              key={index}
              ref={(element) => {
                inputRefs.current[index] = element;
              }}
              className="play-pin-digit"
              type="text"
              inputMode="numeric"
              autoComplete={index === 0 ? "one-time-code" : "off"}
              maxLength={1}
              pattern="[0-9]"
              value={digits[index]}
              onChange={(event) => handleChange(index, event.currentTarget.value)}
              onKeyDown={(event) => handleKeyDown(index, event)}
              onPaste={handlePaste}
              placeholder="0"
              aria-label={`Game PIN digit ${index + 1} of ${PIN_LENGTH}`}
              required
            />
          ))}
        </div>
        <input type="hidden" name="access_code" value={digits.join("")} />
        <button
          className="play-pin-control__button"
          type="submit"
          aria-label="Play with this access code"
          title="Play"
        >
          <Play size={18} fill="currentColor" aria-hidden="true" />
        </button>
      </div>
    </form>
  );
}
