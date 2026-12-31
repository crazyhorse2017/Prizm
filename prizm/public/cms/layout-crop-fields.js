/* Visual Image Crop & Frame Studio (`image-crop`) + Drag-and-Drop Page Block Orderer (`block-order`)
 * Custom field types for Sveltia CMS (loaded from 'self', zero external dependencies). */
(() => {
  if (typeof CMS === 'undefined' || !CMS.React || !CMS.registerFieldType) return;
  const { createElement: h, useState, useEffect, useMemo, useRef } = CMS.React;

  const toPlain = (v) => (v && typeof v.toJS === 'function' ? v.toJS() : v);
  const clamp = (n, min, max) => Math.max(min, Math.min(max, n));
  const round2 = (n) => Math.round(n * 100) / 100;

  const style = document.createElement('style');
  style.textContent = `
.lcf{font:13.5px/1.45 system-ui,-apple-system,sans-serif;color:inherit;width:100%}
.lcf *{box-sizing:border-box}
.lcf button,.lcf input,.lcf select{font:inherit;color:inherit}
.lcf-card{border:1px solid color-mix(in srgb,currentColor 20%,transparent);border-radius:8px;padding:12px;background:color-mix(in srgb,currentColor 3%,transparent)}
.lcf-row{display:flex;flex-wrap:wrap;align-items:center;gap:8px}
.lcf-between{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px}
.lcf-btn{border:1px solid color-mix(in srgb,currentColor 24%,transparent);background:transparent;border-radius:6px;padding:6px 11px;cursor:pointer;display:inline-flex;align-items:center;gap:5px;font-weight:500;transition:background .15s,border-color .15s}
.lcf-btn:hover:not(:disabled){background:color-mix(in srgb,currentColor 8%,transparent);border-color:color-mix(in srgb,currentColor 45%,transparent)}
.lcf-btn:disabled{opacity:.35;cursor:not-allowed}
.lcf-btn-primary{background:var(--sui-primary-accent-color,#2563eb);color:#fff;border-color:transparent}
.lcf-btn-primary:hover:not(:disabled){filter:brightness(1.08);background:var(--sui-primary-accent-color,#2563eb);border-color:transparent}
.lcf-chip{border:1px solid color-mix(in srgb,currentColor 22%,transparent);background:transparent;border-radius:999px;padding:4px 10px;font-size:12px;cursor:pointer;transition:all .15s}
.lcf-chip[aria-pressed=true]{background:var(--sui-primary-accent-color,#2563eb);color:#fff;border-color:transparent}
.lcf-muted{font-size:12px;opacity:.72}
.lcf-badge{display:inline-flex;align-items:center;gap:4px;font-size:11.5px;padding:2px 8px;border-radius:999px;background:color-mix(in srgb,currentColor 10%,transparent)}
.lcf-stage-wrap{margin-top:10px;background:#0b0e14;border-radius:8px;padding:12px;display:flex;flex-direction:column;align-items:center;gap:10px;border:1px solid rgba(255,255,255,.12)}
.lcf-stage{position:relative;display:inline-block;max-width:100%;user-select:none;touch-action:none;line-height:0;overflow:hidden;border-radius:4px}
.lcf-stage img{display:block;max-width:100%;max-height:380px;width:auto;height:auto;pointer-events:none;user-select:none}
.lcf-shade{position:absolute;background:rgba(0,0,0,.62);pointer-events:none}
.lcf-box{position:absolute;border:2px solid #f59e0b;box-shadow:0 0 0 1px rgba(0,0,0,.65),inset 0 0 0 1px rgba(255,255,255,.35);cursor:move;touch-action:none}
.lcf-grid-v1,.lcf-grid-v2,.lcf-grid-h1,.lcf-grid-h2{position:absolute;background:rgba(255,255,255,.28);pointer-events:none}
.lcf-grid-v1{left:33.333%;top:0;bottom:0;width:1px}
.lcf-grid-v2{left:66.666%;top:0;bottom:0;width:1px}
.lcf-grid-h1{top:33.333%;left:0;right:0;height:1px}
.lcf-grid-h2{top:66.666%;left:0;right:0;height:1px}
.lcf-h{position:absolute;width:14px;height:14px;background:#fff;border:2px solid #f59e0b;border-radius:3px;box-shadow:0 1px 4px rgba(0,0,0,.55);z-index:3}
.lcf-h-nw{top:-7px;left:-7px;cursor:nwse-resize}
.lcf-h-ne{top:-7px;right:-7px;cursor:nesw-resize}
.lcf-h-sw{bottom:-7px;left:-7px;cursor:nesw-resize}
.lcf-h-se{bottom:-7px;right:-7px;cursor:nwse-resize}
.lcf-h-n{top:-6px;left:50%;transform:translateX(-50%);width:22px;height:10px;cursor:ns-resize}
.lcf-h-s{bottom:-6px;left:50%;transform:translateX(-50%);width:22px;height:10px;cursor:ns-resize}
.lcf-h-w{left:-6px;top:50%;transform:translateY(-50%);width:10px;height:22px;cursor:ew-resize}
.lcf-h-e{right:-6px;top:50%;transform:translateY(-50%);width:10px;height:22px;cursor:ew-resize}
.lcf-grid-form{display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:10px;margin-top:10px}
.lcf-field{display:flex;flex-direction:column;gap:4px}
.lcf-field label{font-size:11.5px;font-weight:600;opacity:.8}
.lcf-input{width:100%;padding:6px 9px;border:1px solid color-mix(in srgb,currentColor 24%,transparent);border-radius:6px;background:transparent}
.lcf-mini{width:64px;height:44px;border-radius:5px;overflow:hidden;position:relative;border:1px solid color-mix(in srgb,currentColor 20%,transparent);background:#111;flex-shrink:0}
.lcf-result-wrap{width:100%;display:flex;flex-direction:column;align-items:center;gap:4px;padding-top:6px;border-top:1px solid rgba(255,255,255,.1)}
.lcf-result-label{font-size:11px;color:rgba(255,255,255,.7);letter-spacing:.04em;text-transform:uppercase}
/* Block orderer */
.lcf-blocks{display:flex;flex-direction:column;gap:6px}
.lcf-block{display:flex;align-items:center;gap:10px;padding:8px 10px;border:1px solid color-mix(in srgb,currentColor 20%,transparent);border-radius:7px;background:color-mix(in srgb,currentColor 3%,transparent);cursor:grab;transition:border-color .15s,background .15s,opacity .15s}
.lcf-block:active{cursor:grabbing}
.lcf-block.is-dragging{opacity:.45}
.lcf-block.is-over{border-color:var(--sui-primary-accent-color,#2563eb);box-shadow:0 0 0 2px color-mix(in srgb,var(--sui-primary-accent-color,#2563eb) 30%,transparent)}
.lcf-block.is-hidden{opacity:.52}
.lcf-grip{font-size:15px;opacity:.55;user-select:none;letter-spacing:-2px;padding:0 2px}
.lcf-block-num{width:22px;height:22px;border-radius:999px;font-size:11.5px;font-weight:700;display:inline-flex;align-items:center;justify-content:center;background:color-mix(in srgb,currentColor 11%,transparent);flex-shrink:0}
.lcf-block-info{flex:1;min-width:0}
.lcf-block-title{font-weight:600;font-size:13.5px}
.lcf-block-desc{font-size:11.5px;opacity:.68;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.lcf-block-actions{display:flex;align-items:center;gap:4px;flex-shrink:0}
.lcf-icon-btn{width:28px;height:28px;border:1px solid color-mix(in srgb,currentColor 20%,transparent);background:transparent;border-radius:5px;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;padding:0;font-size:13px}
.lcf-icon-btn:hover:not(:disabled){background:color-mix(in srgb,currentColor 10%,transparent)}
.lcf-icon-btn:disabled{opacity:.3;cursor:not-allowed}
`;
  document.head.append(style);

  /* ========================================================================
   * 1. Visual Image Crop & Frame Studio (`widget: image-crop`)
   * ======================================================================== */
  const ASPECTS = [
    { id: 'free', label: 'Free', ratio: null },
    { id: '16:9', label: '16:9', ratio: 16 / 9 },
    { id: '4:3', label: '4:3', ratio: 4 / 3 },
    { id: '3:2', label: '3:2', ratio: 3 / 2 },
    { id: '1:1', label: '1:1', ratio: 1 },
    { id: '4:5', label: '4:5', ratio: 4 / 5 },
    { id: '2:3', label: '2:3', ratio: 2 / 3 },
    { id: '21:9', label: '21:9', ratio: 21 / 9 },
  ];

  const DEFAULT_CROP = {
    x: 0,
    y: 0,
    width: 100,
    height: 100,
    aspect: 'free',
    size: 'full',
    align: 'center',
    radius: 'soft',
    maxHeight: 0,
    caption: '',
    alt: '',
  };

  const resolveSiblingImagePath = (entry, sourceField) => {
    if (!entry || !sourceField) return '';
    try {
      const parts = String(sourceField).split('.').filter(Boolean);
      let val;
      if (entry.getIn) {
        val = entry.getIn(['data', ...parts]);
      } else {
        val = entry?.data;
        for (const p of parts) val = val?.[p];
      }
      return typeof val === 'string' ? val.trim() : '';
    } catch {
      return '';
    }
  };

  function ImageCropControl({ value, onChange, field, entry, getAsset, forID }) {
    const sourceField = (field?.get ? field.get('sourceField') : field?.sourceField) || 'image';
    const rawPath = resolveSiblingImagePath(entry, sourceField);

    const parsed = useMemo(() => {
      const p = toPlain(value);
      if (!p || typeof p !== 'object') return { ...DEFAULT_CROP };
      return {
        ...DEFAULT_CROP,
        ...p,
        x: clamp(Number(p.x ?? 0) || 0, 0, 95),
        y: clamp(Number(p.y ?? 0) || 0, 0, 95),
        width: clamp(Number(p.width ?? 100) || 100, 5, 100),
        height: clamp(Number(p.height ?? 100) || 100, 5, 100),
        maxHeight: Math.max(0, Number(p.maxHeight ?? 0) || 0),
      };
    }, [value]);

    const [open, setOpen] = useState(false);
    const [imgSrc, setImgSrc] = useState('');
    const [nat, setNat] = useState({ w: 0, h: 0 });
    const [loadErr, setLoadErr] = useState(false);
    const stageRef = useRef(null);
    const dragRef = useRef(null);

    // Resolve image URL: support freshly uploaded blobs via getAsset() OR live site /media/... path
    useEffect(() => {
      let alive = true;
      setLoadErr(false);
      if (!rawPath) {
        setImgSrc('');
        return () => { alive = false; };
      }
      const apply = (candidate) => {
        if (!alive) return;
        const s = typeof candidate === 'string' ? candidate : candidate?.url || candidate?.toString?.() || '';
        setImgSrc(s && s !== '[object Object]' ? s : rawPath);
      };
      if (typeof getAsset === 'function') {
        try {
          const res = getAsset(rawPath);
          if (res && typeof res.then === 'function') {
            res.then(apply, () => apply(rawPath));
          } else if (res) {
            apply(res);
          } else {
            apply(rawPath);
          }
        } catch {
          apply(rawPath);
        }
      } else {
        apply(rawPath);
      }
      return () => { alive = false; };
    }, [rawPath, getAsset]);

    const emit = (patch) => {
      const next = { ...parsed, ...patch };
      if (nat.w > 0 && nat.h > 0) next.naturalRatio = round2(nat.w / nat.h);
      // Clean values
      next.x = round2(clamp(next.x, 0, 95));
      next.y = round2(clamp(next.y, 0, 95));
      next.width = round2(clamp(next.width, 5, 100 - next.x));
      next.height = round2(clamp(next.height, 5, 100 - next.y));
      onChange(next);
    };

    const isCropped =
      parsed.x > 0.2 || parsed.y > 0.2 || parsed.width < 99.8 || parsed.height < 99.8;
    const hasStyling =
      parsed.size !== 'full' ||
      parsed.align !== 'center' ||
      parsed.radius !== 'soft' ||
      parsed.maxHeight > 0 ||
      Boolean(parsed.caption?.trim()) ||
      Boolean(parsed.alt?.trim());

    const activeAspectObj = ASPECTS.find((a) => a.id === parsed.aspect) || ASPECTS[0];

    const applyAspectPreset = (aspectItem) => {
      if (!aspectItem.ratio || !nat.w || !nat.h) {
        emit({ aspect: aspectItem.id });
        return;
      }
      const imgRatio = nat.w / nat.h;
      // Crop box in normalized coords: (cw * imgRatio) / ch = targetRatio => cw / ch = targetRatio / imgRatio
      const normRatio = aspectItem.ratio / imgRatio;
      let cw = 100;
      let ch = 100 / normRatio;
      if (ch > 100) {
        ch = 100;
        cw = 100 * normRatio;
      }
      const cx = (100 - cw) / 2;
      const cy = (100 - ch) / 2;
      emit({
        aspect: aspectItem.id,
        x: cx,
        y: cy,
        width: cw,
        height: ch,
        naturalRatio: round2(imgRatio),
      });
    };

    const startDrag = (mode) => (e) => {
      e.preventDefault();
      e.stopPropagation();
      const stage = stageRef.current;
      if (!stage) return;
      const rect = stage.getBoundingClientRect();
      if (!rect.width || !rect.height) return;

      e.currentTarget.setPointerCapture?.(e.pointerId);
      dragRef.current = {
        mode,
        startX: e.clientX,
        startY: e.clientY,
        rect,
        init: { x: parsed.x, y: parsed.y, w: parsed.width, h: parsed.height },
      };

      const onMove = (ev) => {
        const d = dragRef.current;
        if (!d) return;
        const dxPct = ((ev.clientX - d.startX) / d.rect.width) * 100;
        const dyPct = ((ev.clientY - d.startY) / d.rect.height) * 100;
        let { x, y, w, h: bh } = d.init;
        const minSize = 8;
        const targetRatio = activeAspectObj.ratio;
        const imgRatio = nat.w && nat.h ? nat.w / nat.h : d.rect.width / d.rect.height;
        const normRatio = targetRatio ? targetRatio / imgRatio : null;

        if (d.mode === 'move') {
          x = clamp(x + dxPct, 0, 100 - w);
          y = clamp(y + dyPct, 0, 100 - bh);
        } else {
          if (d.mode.includes('w')) {
            const newX = clamp(x + dxPct, 0, x + w - minSize);
            w = w + (x - newX);
            x = newX;
          }
          if (d.mode.includes('e')) {
            w = clamp(w + dxPct, minSize, 100 - x);
          }
          if (d.mode.includes('n')) {
            const newY = clamp(y + dyPct, 0, y + bh - minSize);
            bh = bh + (y - newY);
            y = newY;
          }
          if (d.mode.includes('s')) {
            bh = clamp(bh + dyPct, minSize, 100 - y);
          }

          if (normRatio) {
            // Keep locked aspect ratio cleanly within [0..100]
            if (d.mode === 'n' || d.mode === 's') {
              w = clamp(bh * normRatio, minSize, 100 - x);
              bh = w / normRatio;
            } else {
              let desiredH = w / normRatio;
              if (d.mode.includes('n')) {
                const bottom = d.init.y + d.init.h;
                if (bottom - desiredH < 0) {
                  desiredH = bottom;
                  w = desiredH * normRatio;
                  if (d.mode.includes('w')) x = d.init.x + d.init.w - w;
                }
                y = bottom - desiredH;
              } else if (y + desiredH > 100) {
                desiredH = 100 - y;
                w = desiredH * normRatio;
                if (d.mode.includes('w')) x = d.init.x + d.init.w - w;
              }
              bh = desiredH;
            }
          }
        }

        emit({ x, y, width: w, height: bh });
      };

      const onUp = () => {
        dragRef.current = null;
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onUp);
        window.removeEventListener('pointercancel', onUp);
      };
      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp);
      window.addEventListener('pointercancel', onUp);
    };

    const downloadCropped = () => {
      if (!imgSrc || !nat.w || !nat.h) return;
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        const sx = (parsed.x / 100) * img.naturalWidth;
        const sy = (parsed.y / 100) * img.naturalHeight;
        const sw = (parsed.width / 100) * img.naturalWidth;
        const sh = (parsed.height / 100) * img.naturalHeight;
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(sw));
        canvas.height = Math.max(1, Math.round(sh));
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, sx, sy, sw, sh, 0, 0, canvas.width, canvas.height);
        canvas.toBlob((blob) => {
          if (!blob) return;
          const a = document.createElement('a');
          a.href = URL.createObjectURL(blob);
          const base = (rawPath.split('/').pop() || 'cropped').replace(/\.[^.]+$/, '');
          a.download = `${base}-cropped.webp`;
          a.click();
          setTimeout(() => URL.revokeObjectURL(a.href), 5000);
        }, 'image/webp', 0.92);
      };
      img.src = imgSrc;
    };

    const imgRatio = nat.w && nat.h ? nat.w / nat.h : (parsed.naturalRatio || 1.5);
    const croppedRatio = ((parsed.width / 100) * imgRatio) / (parsed.height / 100);

    if (!rawPath) {
      return h('div', { className: 'lcf', id: forID },
        h('div', { className: 'lcf-card lcf-muted' },
          'Select a featured image above to crop, frame, resize, or add a caption.'
        )
      );
    }

    return h('div', { className: 'lcf', id: forID },
      h('div', { className: 'lcf-card' },
        // Top summary row
        h('div', { className: 'lcf-between' },
          h('div', { className: 'lcf-row' },
            imgSrc && !loadErr && h('div', { className: 'lcf-mini' },
              h('img', {
                src: imgSrc,
                alt: '',
                style: {
                  position: 'absolute',
                  width: `${10000 / parsed.width}%`,
                  height: `${10000 / parsed.height}%`,
                  left: `${-(parsed.x / parsed.width) * 100}%`,
                  top: `${-(parsed.y / parsed.height) * 100}%`,
                  maxWidth: 'none',
                  maxHeight: 'none',
                  margin: 0,
                },
              })
            ),
            h('div', null,
              h('div', { style: { fontWeight: 600 } },
                isCropped
                  ? `Cropped (${parsed.aspect === 'free' ? 'Custom' : parsed.aspect}) · ${Math.round(parsed.width)}% × ${Math.round(parsed.height)}%`
                  : 'Original image (uncropped)'
              ),
              h('div', { className: 'lcf-muted' },
                `${parsed.size} width · ${parsed.align} aligned · ${parsed.radius} corners${parsed.maxHeight ? ` · max ${parsed.maxHeight}px tall` : ''}`
              )
            )
          ),
          h('div', { className: 'lcf-row' },
            (isCropped || hasStyling) && h('button', {
              type: 'button',
              className: 'lcf-btn',
              onClick: () => onChange({ ...DEFAULT_CROP, naturalRatio: nat.w && nat.h ? round2(nat.w / nat.h) : undefined }),
            }, 'Reset'),
            h('button', {
              type: 'button',
              className: `lcf-btn ${open ? '' : 'lcf-btn-primary'}`,
              onClick: () => setOpen(!open),
            }, open ? 'Done' : '✂ Crop & Frame')
          )
        ),

        // Expanded visual cropper
        open && h('div', null,
          // Aspect ratio chips
          h('div', { className: 'lcf-row', style: { marginTop: '10px' } },
            h('span', { className: 'lcf-muted' }, 'Aspect ratio:'),
            ASPECTS.map((a) => h('button', {
              key: a.id,
              type: 'button',
              className: 'lcf-chip',
              'aria-pressed': parsed.aspect === a.id,
              onClick: () => applyAspectPreset(a),
            }, a.label))
          ),

          // Interactive drag/resize stage
          h('div', { className: 'lcf-stage-wrap' },
            loadErr
              ? h('p', { className: 'lcf-muted', style: { color: '#fca5a5', margin: '12px 0' } },
                  'Could not preview this image directly (if it was just uploaded, save or pick a committed image).'
                )
              : h('div', { className: 'lcf-stage', ref: stageRef },
                  h('img', {
                    src: imgSrc,
                    alt: 'Crop source',
                    onLoad: (e) => {
                      const w = e.currentTarget.naturalWidth;
                      const hgt = e.currentTarget.naturalHeight;
                      setNat({ w, h: hgt });
                      if (w && hgt && !parsed.naturalRatio) {
                        onChange({ ...parsed, naturalRatio: round2(w / hgt) });
                      }
                    },
                    onError: () => setLoadErr(true),
                  }),
                  // Darkened areas outside crop box
                  h('div', { className: 'lcf-shade', style: { top: 0, left: 0, right: 0, height: `${parsed.y}%` } }),
                  h('div', { className: 'lcf-shade', style: { top: `${parsed.y + parsed.height}%`, left: 0, right: 0, bottom: 0 } }),
                  h('div', { className: 'lcf-shade', style: { top: `${parsed.y}%`, left: 0, width: `${parsed.x}%`, height: `${parsed.height}%` } }),
                  h('div', { className: 'lcf-shade', style: { top: `${parsed.y}%`, left: `${parsed.x + parsed.width}%`, right: 0, height: `${parsed.height}%` } }),
                  // Draggable crop box
                  h('div', {
                    className: 'lcf-box',
                    style: {
                      left: `${parsed.x}%`,
                      top: `${parsed.y}%`,
                      width: `${parsed.width}%`,
                      height: `${parsed.height}%`,
                    },
                    onPointerDown: startDrag('move'),
                  },
                    h('div', { className: 'lcf-grid-v1' }),
                    h('div', { className: 'lcf-grid-v2' }),
                    h('div', { className: 'lcf-grid-h1' }),
                    h('div', { className: 'lcf-grid-h2' }),
                    ['nw', 'ne', 'sw', 'se', 'n', 's', 'w', 'e'].map((dir) =>
                      h('div', {
                        key: dir,
                        className: `lcf-h lcf-h-${dir}`,
                        onPointerDown: startDrag(dir),
                      })
                    )
                  )
                ),

            // Live Cropped Preview inside stage
            !loadErr && imgSrc && h('div', { className: 'lcf-result-wrap' },
              h('div', { className: 'lcf-result-label' },
                `Live Cropped Result${nat.w ? ` · ${Math.round((parsed.width / 100) * nat.w)} × ${Math.round((parsed.height / 100) * nat.h)} px` : ''}`
              ),
              h('div', {
                style: {
                  position: 'relative',
                  overflow: 'hidden',
                  width: `min(100%, ${Math.min(340, Math.round(140 * croppedRatio))}px)`,
                  aspectRatio: String(croppedRatio),
                  borderRadius: parsed.radius === 'none' ? '0px' : parsed.radius === 'pill' ? '24px' : parsed.radius === 'rounded' ? '14px' : '6px',
                  border: '1px solid rgba(255,255,255,.2)',
                },
              },
                h('img', {
                  src: imgSrc,
                  alt: '',
                  style: {
                    position: 'absolute',
                    width: `${10000 / parsed.width}%`,
                    height: `${10000 / parsed.height}%`,
                    left: `${-(parsed.x / parsed.width) * 100}%`,
                    top: `${-(parsed.y / parsed.height) * 100}%`,
                    maxWidth: 'none',
                    maxHeight: 'none',
                    margin: 0,
                  },
                })
              )
            )
          ),

          // Framing & presentation controls
          h('div', { className: 'lcf-grid-form' },
            h('div', { className: 'lcf-field' },
              h('label', null, 'Image Size'),
              h('select', {
                className: 'lcf-input',
                value: parsed.size,
                onChange: (e) => emit({ size: e.target.value }),
              },
                h('option', { value: 'full' }, 'Full width (100%)'),
                h('option', { value: 'large' }, 'Large (80%)'),
                h('option', { value: 'medium' }, 'Medium (60%)'),
                h('option', { value: 'compact' }, 'Compact (45%)')
              )
            ),
            h('div', { className: 'lcf-field' },
              h('label', null, 'Alignment'),
              h('select', {
                className: 'lcf-input',
                value: parsed.align,
                onChange: (e) => emit({ align: e.target.value }),
              },
                h('option', { value: 'center' }, 'Centered'),
                h('option', { value: 'left' }, 'Left'),
                h('option', { value: 'right' }, 'Right')
              )
            ),
            h('div', { className: 'lcf-field' },
              h('label', null, 'Corner Style'),
              h('select', {
                className: 'lcf-input',
                value: parsed.radius,
                onChange: (e) => emit({ radius: e.target.value }),
              },
                h('option', { value: 'soft' }, 'Soft (Default)'),
                h('option', { value: 'none' }, 'Sharp Square'),
                h('option', { value: 'rounded' }, 'Rounded'),
                h('option', { value: 'pill' }, 'Deep Rounded')
              )
            ),
            h('div', { className: 'lcf-field' },
              h('label', null, `Max Height (${parsed.maxHeight ? `${parsed.maxHeight}px` : 'Auto'})`),
              h('input', {
                type: 'range',
                min: 0,
                max: 900,
                step: 20,
                value: parsed.maxHeight,
                onChange: (e) => emit({ maxHeight: Number(e.target.value) }),
              })
            )
          ),

          h('div', { className: 'lcf-grid-form' },
            h('div', { className: 'lcf-field' },
              h('label', null, 'Image Caption (optional)'),
              h('input', {
                className: 'lcf-input',
                type: 'text',
                placeholder: 'Displayed beneath the image…',
                value: parsed.caption || '',
                onChange: (e) => emit({ caption: e.target.value }),
              })
            ),
            h('div', { className: 'lcf-field' },
              h('label', null, 'Alt Text (accessibility)'),
              h('input', {
                className: 'lcf-input',
                type: 'text',
                placeholder: 'Describe the image for screen readers…',
                value: parsed.alt || '',
                onChange: (e) => emit({ alt: e.target.value }),
              })
            )
          ),

          h('div', { className: 'lcf-between', style: { marginTop: '10px' } },
            h('span', { className: 'lcf-muted' }, 'Drag the corners/edges to crop, or drag inside the box to pan. Non-destructive — original image stays intact.'),
            h('div', { className: 'lcf-row' },
              isCropped && h('button', { type: 'button', className: 'lcf-btn', onClick: downloadCropped }, '↓ Download Cropped WebP')
            )
          )
        )
      )
    );
  }

  /* ========================================================================
   * 2. Drag-and-Drop Page Block Orderer (`widget: block-order`)
   * ======================================================================== */
  function BlockOrderControl({ value, onChange, field, forID }) {
    const rawBlocks = toPlain(field?.get ? field.get('blocks') : field?.blocks) || [];
    const blockMap = useMemo(() => {
      const m = new Map();
      for (const b of rawBlocks) {
        if (b?.id) m.set(b.id, b);
      }
      return m;
    }, [rawBlocks]);

    // Normalize current value and append any newly defined default blocks
    const items = useMemo(() => {
      const cur = toPlain(value);
      const list = Array.isArray(cur) && cur.length > 0
        ? cur
            .map((entry) =>
              typeof entry === 'string'
                ? { id: entry, visible: true }
                : { id: entry?.id, visible: entry?.visible !== false }
            )
            .filter((entry) => entry.id && blockMap.has(entry.id))
        : rawBlocks.map((b) => ({ id: b.id, visible: true }));

      const seen = new Set(list.map((x) => x.id));
      for (const b of rawBlocks) {
        if (b?.id && !seen.has(b.id)) list.push({ id: b.id, visible: true });
      }
      return list;
    }, [value, rawBlocks, blockMap]);

    const [dragIdx, setDragIdx] = useState(null);
    const [overIdx, setOverIdx] = useState(null);

    const move = (from, to) => {
      if (from === to || to < 0 || to >= items.length) return;
      const next = [...items];
      const [moved] = next.splice(from, 1);
      next.splice(to, 0, moved);
      onChange(next);
    };

    const toggleVisible = (idx) => {
      const next = items.map((it, i) => (i === idx ? { ...it, visible: it.visible === false } : it));
      onChange(next);
    };

    const isDefault =
      items.length === rawBlocks.length &&
      items.every((it, idx) => it.id === rawBlocks[idx]?.id && it.visible !== false);

    return h('div', { className: 'lcf', id: forID },
      h('div', { className: 'lcf-between', style: { marginBottom: '8px' } },
        h('span', { className: 'lcf-muted' }, 'Drag sections (or use ↑ / ↓) to reorder this page, or hide any section.'),
        !isDefault && h('button', {
          type: 'button',
          className: 'lcf-btn',
          onClick: () => onChange(rawBlocks.map((b) => ({ id: b.id, visible: true }))),
        }, 'Reset Default Order')
      ),
      h('div', { className: 'lcf-blocks' },
        items.map((item, idx) => {
          const meta = blockMap.get(item.id) || { label: item.id };
          const hidden = item.visible === false;
          return h('div', {
            key: item.id,
            className: `lcf-block${dragIdx === idx ? ' is-dragging' : ''}${overIdx === idx && dragIdx !== idx ? ' is-over' : ''}${hidden ? ' is-hidden' : ''}`,
            draggable: true,
            onDragStart: (e) => {
              setDragIdx(idx);
              e.dataTransfer.effectAllowed = 'move';
              try { e.dataTransfer.setData('text/plain', String(idx)); } catch {}
            },
            onDragOver: (e) => {
              e.preventDefault();
              e.dataTransfer.dropEffect = 'move';
              if (overIdx !== idx) setOverIdx(idx);
            },
            onDrop: (e) => {
              e.preventDefault();
              if (dragIdx !== null && dragIdx !== idx) move(dragIdx, idx);
              setDragIdx(null);
              setOverIdx(null);
            },
            onDragEnd: () => {
              setDragIdx(null);
              setOverIdx(null);
            },
          },
            h('span', { className: 'lcf-grip', title: 'Drag to reorder' }, '⋮⋮'),
            h('span', { className: 'lcf-block-num' }, idx + 1),
            h('div', { className: 'lcf-block-info' },
              h('div', { className: 'lcf-block-title' },
                meta.label,
                hidden && h('span', { className: 'lcf-badge', style: { marginLeft: '6px' } }, 'Hidden')
              ),
              meta.description && h('div', { className: 'lcf-block-desc' }, meta.description)
            ),
            h('div', { className: 'lcf-block-actions' },
              h('button', {
                type: 'button',
                className: 'lcf-icon-btn',
                title: 'Move up',
                disabled: idx === 0,
                onClick: () => move(idx, idx - 1),
              }, '↑'),
              h('button', {
                type: 'button',
                className: 'lcf-icon-btn',
                title: 'Move down',
                disabled: idx === items.length - 1,
                onClick: () => move(idx, idx + 1),
              }, '↓'),
              h('button', {
                type: 'button',
                className: 'lcf-icon-btn',
                title: hidden ? 'Show section' : 'Hide section',
                onClick: () => toggleVisible(idx),
              }, hidden ? '🙈' : '👁')
            )
          );
        })
      )
    );
  }

  CMS.registerFieldType({
    name: 'image-crop',
    controlComponent: ImageCropControl,
    previewComponent: ({ value }) => {
      const p = toPlain(value);
      return h('span', null, p?.aspect ? `Crop: ${p.aspect}` : 'Original');
    },
    schema: {
      properties: {
        sourceField: { type: 'string' },
      },
    },
  });

  CMS.registerFieldType({
    name: 'block-order',
    controlComponent: BlockOrderControl,
    previewComponent: ({ value }) => {
      const arr = toPlain(value);
      return h('span', null, Array.isArray(arr) ? arr.map((x) => (typeof x === 'string' ? x : x?.id)).join(' → ') : 'Default');
    },
    schema: {
      properties: {
        blocks: { type: 'array' },
      },
    },
  });
})();
