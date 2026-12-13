'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

// Draggable profile picture editor (Ethan, Dec 2026). The chosen
// photo opens here instead of uploading right away, so the holder
// can drag it around inside the circle and zoom it before saving.
// That way a tall photo does not have to lose its head to the fixed
// centered crop the site used before.
//
// How the framing math works: the image is first scaled to "cover"
// the circle (the smaller dimension fits exactly, the larger one
// overflows). The zoom slider multiplies that cover scale from 1x
// to 3x. The drag offset is the image center relative to the frame
// center, and it is clamped on every change to half the overflow on
// each axis, so the image always covers the whole circle and no
// empty edge can ever be dragged into view. On confirm, the visible
// region is drawn to a 512 by 512 canvas and exported as a JPEG.

const FRAME = 260; // circle diameter in CSS pixels
const OUTPUT = 512; // exported square size in pixels
const MAX_ZOOM = 3;

type AvatarCropperProps = {
  file: File;
  onCancel: () => void;
  onConfirm: (blob: Blob) => void;
};

function clampOffset(
  offset: { x: number; y: number },
  dispW: number,
  dispH: number,
): { x: number; y: number } {
  const maxX = Math.max(0, (dispW - FRAME) / 2);
  const maxY = Math.max(0, (dispH - FRAME) / 2);
  return {
    x: Math.min(maxX, Math.max(-maxX, offset.x)),
    y: Math.min(maxY, Math.max(-maxY, offset.y)),
  };
}

export default function AvatarCropper({ file, onCancel, onConfirm }: AvatarCropperProps) {
  const [objectUrl] = useState(() => URL.createObjectURL(file));
  const [img, setImg] = useState<HTMLImageElement | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [exportError, setExportError] = useState<string | null>(null);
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

  const naturalW = img?.naturalWidth ?? 0;
  const naturalH = img?.naturalHeight ?? 0;
  const baseScale = naturalW > 0 ? Math.max(FRAME / naturalW, FRAME / naturalH) : 1;
  const scale = baseScale * zoom;
  const dispW = naturalW * scale;
  const dispH = naturalH * scale;

  const applyOffset = useCallback(
    (next: { x: number; y: number }, forZoom: number) => {
      const s = baseScale * forZoom;
      setOffset(clampOffset(next, naturalW * s, naturalH * s));
    },
    [baseScale, naturalW, naturalH],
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
    if (!img) return;
    // The visible region, back in natural image coordinates: the
    // displayed image top left in frame coordinates is the centered
    // position plus the drag offset, and dividing by the display
    // scale converts frame pixels to source pixels.
    const left = (FRAME - dispW) / 2 + offset.x;
    const top = (FRAME - dispH) / 2 + offset.y;
    const sx = -left / scale;
    const sy = -top / scale;
    const side = FRAME / scale;
    const canvas = document.createElement('canvas');
    canvas.width = OUTPUT;
    canvas.height = OUTPUT;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      setExportError('Your browser could not prepare that photo. Please try again.');
      return;
    }
    ctx.drawImage(img, sx, sy, side, side, 0, 0, OUTPUT, OUTPUT);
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
    <div className="avatar-cropper">
      <p className="avatar-cropper-help" id="avatar-cropper-help">
        Drag the photo to position it inside the circle, and use the
        slider to zoom. Only what is inside the circle is saved.
      </p>
      {loadError ? (
        <p className="error" role="alert">{loadError}</p>
      ) : (
        <div
          className="avatar-cropper-stage"
          role="img"
          aria-label="Profile picture preview inside a circle. Drag to reposition the photo."
          aria-describedby="avatar-cropper-help"
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
          style={{ cursor: dragging ? 'grabbing' : 'grab' }}
        >
          {img && (
            <img
              src={objectUrl}
              alt=""
              draggable={false}
              style={{
                width: dispW,
                height: dispH,
                left: (FRAME - dispW) / 2 + offset.x,
                top: (FRAME - dispH) / 2 + offset.y,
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
        <button type="button" className="btn" onClick={handleConfirm} disabled={!img || !!loadError}>
          Use this photo
        </button>
        <button type="button" className="btn secondary" onClick={onCancel}>
          Cancel
        </button>
      </div>
    </div>
  );
}
