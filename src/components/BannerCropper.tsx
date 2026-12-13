'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

// Draggable banner editor, the wide companion to AvatarCropper.
// The chosen photo opens here instead of uploading right away, so
// the holder can drag it around inside the banner frame and zoom
// it before saving, the same framing control the profile picture
// got. The frame is 3 to 1, matching the export size.
//
// The math mirrors AvatarCropper, except the frame size is not a
// fixed number of pixels: the stage is fluid width with a 3 to 1
// aspect ratio, so its rendered size is measured with a
// ResizeObserver and every cover, clamp, and export calculation
// uses that measured size. The image is scaled to cover the frame,
// the drag offset is clamped to half the overflow on each axis so
// no empty edge can be dragged into view, and on confirm the
// visible region is drawn to a 1560 by 520 canvas as a JPEG.

const OUT_W = 1560; // exported banner width in pixels
const OUT_H = 520; // exported banner height in pixels
const MAX_ZOOM = 3;

type BannerCropperProps = {
  file: File;
  onCancel: () => void;
  onConfirm: (blob: Blob) => void;
};

function clampOffset(
  offset: { x: number; y: number },
  frameW: number,
  frameH: number,
  dispW: number,
  dispH: number,
): { x: number; y: number } {
  const maxX = Math.max(0, (dispW - frameW) / 2);
  const maxY = Math.max(0, (dispH - frameH) / 2);
  return {
    x: Math.min(maxX, Math.max(-maxX, offset.x)),
    y: Math.min(maxY, Math.max(-maxY, offset.y)),
  };
}

export default function BannerCropper({ file, onCancel, onConfirm }: BannerCropperProps) {
  const [objectUrl] = useState(() => URL.createObjectURL(file));
  const [img, setImg] = useState<HTMLImageElement | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [exportError, setExportError] = useState<string | null>(null);
  const [frame, setFrame] = useState({ w: 0, h: 0 });
  const stageRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<{ pointerId: number; startX: number; startY: number; baseX: number; baseY: number } | null>(null);
  const [dragging, setDragging] = useState(false);

  // Load the image once so its natural size drives the cover math,
  // and free the object URL when the editor closes.
  useEffect(() => {
    const image = new Image();
    image.onload = () => {
      setImg(image);
      setOffset({ x: 0, y: 0 });
      setZoom(1);
    };
    image.onerror = () => {
      setLoadError('That photo could not be opened. Please pick a different one.');
    };
    image.src = objectUrl;
    return () => {
      URL.revokeObjectURL(objectUrl);
    };
  }, [objectUrl]);

  // Measure the stage so the framing math uses real rendered
  // pixels. The stage keeps a 3 to 1 aspect ratio at any width.
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const update = () => setFrame({ w: el.clientWidth, h: el.clientHeight });
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const frameW = frame.w;
  const frameH = frame.h;
  const naturalW = img?.naturalWidth ?? 0;
  const naturalH = img?.naturalHeight ?? 0;
  const baseScale =
    naturalW > 0 && frameW > 0 ? Math.max(frameW / naturalW, frameH / naturalH) : 1;
  const scale = baseScale * zoom;
  const dispW = naturalW * scale;
  const dispH = naturalH * scale;

  // If the stage is resized (or the image loads) the current offset
  // may no longer be legal, so re-clamp it against the new sizes.
  useEffect(() => {
    setOffset((prev) => clampOffset(prev, frameW, frameH, dispW, dispH));
  }, [frameW, frameH, dispW, dispH]);

  const applyOffset = useCallback(
    (next: { x: number; y: number }, forZoom: number) => {
      const s = baseScale * forZoom;
      setOffset(clampOffset(next, frameW, frameH, naturalW * s, naturalH * s));
    },
    [baseScale, frameW, frameH, naturalW, naturalH],
  );

  function handleZoom(nextZoom: number) {
    setZoom(nextZoom);
    applyOffset(offset, nextZoom);
  }

  function handlePointerDown(e: React.PointerEvent<HTMLDivElement>) {
    if (!img) return;
    e.preventDefault();
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
    dragRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      baseX: offset.x,
      baseY: offset.y,
    };
    setDragging(true);
  }

  function handlePointerMove(e: React.PointerEvent<HTMLDivElement>) {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;
    applyOffset(
      {
        x: drag.baseX + (e.clientX - drag.startX),
        y: drag.baseY + (e.clientY - drag.startY),
      },
      zoom,
    );
  }

  function endDrag(e: React.PointerEvent<HTMLDivElement>) {
    if (dragRef.current?.pointerId === e.pointerId) {
      dragRef.current = null;
      setDragging(false);
    }
  }

  function handleConfirm() {
    if (!img || frameW === 0) return;
    // The visible region, back in natural image coordinates: the
    // displayed image top left in frame coordinates is the centered
    // position plus the drag offset, and dividing by the display
    // scale converts frame pixels to source pixels.
    const left = (frameW - dispW) / 2 + offset.x;
    const top = (frameH - dispH) / 2 + offset.y;
    const sx = -left / scale;
    const sy = -top / scale;
    const sw = frameW / scale;
    const sh = frameH / scale;
    const canvas = document.createElement('canvas');
    canvas.width = OUT_W;
    canvas.height = OUT_H;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      setExportError('Your browser could not prepare that photo. Please try again.');
      return;
    }
    ctx.drawImage(img, sx, sy, sw, sh, 0, 0, OUT_W, OUT_H);
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          setExportError('Your browser could not prepare that photo. Please try again.');
          return;
        }
        onConfirm(blob);
      },
      'image/jpeg',
      0.9,
    );
  }

  return (
    <div className="avatar-cropper banner-cropper">
      <p className="avatar-cropper-help" id="banner-cropper-help">
        Drag the photo to position it inside the banner frame, and
        use the slider to zoom. Only what is inside the frame is
        saved.
      </p>
      {loadError ? (
        <p className="error" role="alert">{loadError}</p>
      ) : (
        <div
          ref={stageRef}
          className="banner-cropper-stage"
          role="img"
          aria-label="Banner preview inside a wide frame. Drag to reposition the photo."
          aria-describedby="banner-cropper-help"
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
          style={{ cursor: dragging ? 'grabbing' : 'grab' }}
        >
          {img && frameW > 0 && (
            <img
              src={objectUrl}
              alt=""
              draggable={false}
              style={{
                width: dispW,
                height: dispH,
                left: (frameW - dispW) / 2 + offset.x,
                top: (frameH - dispH) / 2 + offset.y,
              }}
            />
          )}
        </div>
      )}
      {!loadError && (
        <label className="avatar-cropper-zoom">
          Zoom
          <input
            type="range"
            min={1}
            max={MAX_ZOOM}
            step={0.01}
            value={zoom}
            onChange={(e) => handleZoom(Number(e.target.value))}
            aria-label="Zoom"
          />
        </label>
      )}
      {exportError && <p className="error" role="alert">{exportError}</p>}
      <div className="avatar-cropper-actions">
        <button type="button" className="btn" onClick={handleConfirm} disabled={!img || !!loadError || frameW === 0}>
          Use this banner
        </button>
        <button type="button" className="btn secondary" onClick={onCancel}>
          Cancel
        </button>
      </div>
    </div>
  );
}
