import { useCallback, useEffect, useRef, useState } from "react";
import { fileToDataUrl, videoToDataUrl } from "../lib/image";

export default function Scanner({ onCapture }) {
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const fileRef = useRef(null);

  const [camOpen, setCamOpen] = useState(false);
  const [ready, setReady] = useState(false);
  const [camError, setCamError] = useState("");

  const stopCamera = useCallback(() => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setReady(false);
    setCamOpen(false);
  }, []);

  useEffect(() => {
    if (!camOpen) return;
    let cancelled = false;

    async function start() {
      setCamError("");
      setReady(false);
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: "environment" } },
          audio: false,
        });
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
        }
        setReady(true);
      } catch {
        setCamError(
          "Caméra indisponible. Autorise l'accès dans ton navigateur (HTTPS requis sur mobile), ou importe une photo."
        );
      }
    }

    start();

    return () => {
      cancelled = true;
      streamRef.current?.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    };
  }, [camOpen]);

  const snap = () => {
    if (!videoRef.current || !ready) return;
    const dataUrl = videoToDataUrl(videoRef.current);
    stopCamera();
    onCapture(dataUrl);
  };

  const onFile = async (e) => {
    const file = e.target.files?.[0];
    if (file) {
      stopCamera();
      onCapture(await fileToDataUrl(file));
    }
    e.target.value = "";
  };

  return (
    <div className="space-y-4">
      {camOpen && (
        <div className="relative aspect-[4/5] overflow-hidden rounded-3xl bg-ink">
          <video ref={videoRef} playsInline muted className="h-full w-full object-cover" />
          {!ready && (
            <p className="absolute inset-0 grid place-items-center p-8 text-center text-white/80" role="status">
              {camError || "Démarrage de la caméra…"}
            </p>
          )}
        </div>
      )}

      {camError && !camOpen && (
        <p className="rounded-2xl bg-black/5 p-3 text-sm" role="status">
          {camError}
        </p>
      )}

      <div className="flex flex-wrap items-center gap-3">
        {!camOpen ? (
          <button
            type="button"
            onClick={() => setCamOpen(true)}
            className="rounded-full bg-pine px-6 py-3 font-semibold text-white transition hover:bg-pine-dark"
          >
            Scanner un déchet
          </button>
        ) : (
          <>
            <button
              type="button"
              onClick={snap}
              disabled={!ready}
              className="rounded-full bg-pine px-6 py-3 font-semibold text-white transition hover:bg-pine-dark disabled:cursor-not-allowed disabled:opacity-40"
            >
              Prendre la photo
            </button>
            <button
              type="button"
              onClick={stopCamera}
              className="rounded-full border border-current px-4 py-3 text-sm font-medium"
            >
              Fermer
            </button>
          </>
        )}

        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          className="rounded-full px-4 py-3 font-medium underline decoration-2 underline-offset-4 hover:text-pine"
        >
          Importer une photo
        </button>
        <input ref={fileRef} type="file" accept="image/*" hidden onChange={onFile} />
      </div>
    </div>
  );
}
