import {
  AVATAR_BORDER_RADIUS_PERCENT,
  AVATAR_MAX_DATA_URL_LENGTH,
  POST_IMAGE_MAX_DATA_URL_LENGTH,
  AVATAR_MIN_ZOOM,
  AVATAR_MAX_ZOOM,
  computeCropLayout,
  compressImageFileToDataUrl,
  compressPostImageFileToDataUrl,
  readImageFileAsDataUrl,
  renderCroppedAvatarDataUrl,
  generatePromptAvatarSvg,
} from '../../src/utils/avatarGenerator.ts';

function assertClose(assert: any, actual: number, expected: number, eps: number = 1e-6, label: string = ''): void {
  assert.ok(
    Math.abs(actual - expected) <= eps,
    `${label ? label + ': ' : ''}Expected ~${expected}, got ${actual}`
  );
}

function assertAllFinite(assert: any, obj: Record<string, number>, label: string): void {
  for (const [k, v] of Object.entries(obj)) {
    assert.ok(typeof v === 'number' && Number.isFinite(v), `${label}.${k} must be finite, got ${v}`);
  }
}

export function register(test: any, assert: any): void {
  test('avatar crop constants match site-wide 20% rounded-square and D1 size limit', () => {
    assert.equal(AVATAR_BORDER_RADIUS_PERCENT, 20);
    assert.equal(AVATAR_MAX_DATA_URL_LENGTH, 250000);
    assert.equal(AVATAR_MIN_ZOOM, 1);
    assert.equal(AVATAR_MAX_ZOOM, 3);
  });

  test('computeCropLayout computes cover scaling for wide (1600x900), tall (900x1600), and square (512x512) inputs across 1x, 1.75x, and 3x zoom', () => {
    const cropSize = 240;

    // 1. Wide 1600x900
    for (const zoom of [1, 1.75, 3]) {
      const layout = computeCropLayout({
        imageWidth: 1600,
        imageHeight: 900,
        cropSize,
        zoom,
        panX: 0,
        panY: 0,
      });
      assertAllFinite(assert, layout as any, `wide@${zoom}`);
      const expectedBase = 240 / 900;
      const expectedTotal = expectedBase * zoom;
      assertClose(assert, layout.zoom, zoom, 1e-9, `wide@${zoom} zoom`);
      assertClose(assert, layout.baseScale, expectedBase, 1e-9, `wide@${zoom} baseScale`);
      assertClose(assert, layout.totalScale, expectedTotal, 1e-9, `wide@${zoom} totalScale`);
      assertClose(assert, layout.renderedWidth, 1600 * expectedTotal, 1e-6, `wide@${zoom} renderedWidth`);
      assertClose(assert, layout.renderedHeight, 900 * expectedTotal, 1e-6, `wide@${zoom} renderedHeight`);
      assert.ok(layout.renderedWidth >= cropSize - 1e-9 && layout.renderedHeight >= cropSize - 1e-9);
      assertClose(assert, layout.sWidth, cropSize / expectedTotal, 1e-6, `wide@${zoom} sWidth`);
      assertClose(assert, layout.sHeight, cropSize / expectedTotal, 1e-6, `wide@${zoom} sHeight`);
      assertClose(assert, layout.sx, (1600 - layout.sWidth) / 2, 1e-6, `wide@${zoom} centered sx`);
      assertClose(assert, layout.sy, (900 - layout.sHeight) / 2, 1e-6, `wide@${zoom} centered sy`);
      if (zoom === 1) {
        assertClose(assert, layout.maxPanY, 0, 1e-9, 'wide@1x maxPanY');
        assert.ok(layout.maxPanX > 0, 'wide@1x must allow horizontal pan');
      } else {
        assert.ok(layout.maxPanX > 0 && layout.maxPanY > 0);
      }
    }

    // 2. Tall 900x1600
    for (const zoom of [1, 1.75, 3]) {
      const layout = computeCropLayout({
        imageWidth: 900,
        imageHeight: 1600,
        cropSize,
        zoom,
        panX: 0,
        panY: 0,
      });
      assertAllFinite(assert, layout as any, `tall@${zoom}`);
      const expectedBase = 240 / 900;
      const expectedTotal = expectedBase * zoom;
      assertClose(assert, layout.baseScale, expectedBase, 1e-9, `tall@${zoom} baseScale`);
      assertClose(assert, layout.totalScale, expectedTotal, 1e-9, `tall@${zoom} totalScale`);
      assertClose(assert, layout.renderedWidth, 900 * expectedTotal, 1e-6, `tall@${zoom} renderedWidth`);
      assertClose(assert, layout.renderedHeight, 1600 * expectedTotal, 1e-6, `tall@${zoom} renderedHeight`);
      assertClose(assert, layout.sWidth, cropSize / expectedTotal, 1e-6, `tall@${zoom} sWidth`);
      assertClose(assert, layout.sHeight, cropSize / expectedTotal, 1e-6, `tall@${zoom} sHeight`);
      if (zoom === 1) {
        assertClose(assert, layout.maxPanX, 0, 1e-9, 'tall@1x maxPanX');
        assert.ok(layout.maxPanY > 0, 'tall@1x must allow vertical pan');
      } else {
        assert.ok(layout.maxPanX > 0 && layout.maxPanY > 0);
      }
    }

    // 3. Square 512x512
    for (const zoom of [1, 1.75, 3]) {
      const layout = computeCropLayout({
        imageWidth: 512,
        imageHeight: 512,
        cropSize,
        zoom,
        panX: 0,
        panY: 0,
      });
      assertAllFinite(assert, layout as any, `square@${zoom}`);
      const expectedBase = 240 / 512;
      const expectedTotal = expectedBase * zoom;
      assertClose(assert, layout.baseScale, expectedBase, 1e-9, `square@${zoom} baseScale`);
      assertClose(assert, layout.totalScale, expectedTotal, 1e-9, `square@${zoom} totalScale`);
      assertClose(assert, layout.sWidth, 512 / zoom, 1e-6, `square@${zoom} sWidth`);
      assertClose(assert, layout.sHeight, 512 / zoom, 1e-6, `square@${zoom} sHeight`);
      if (zoom === 1) {
        assertClose(assert, layout.maxPanX, 0, 1e-9);
        assertClose(assert, layout.maxPanY, 0, 1e-9);
        assertClose(assert, layout.sx, 0, 1e-9);
        assertClose(assert, layout.sy, 0, 1e-9);
      }
    }
  });

  test('computeCropLayout clamps extreme pan values with zero edge gaps and valid source rect bounds', () => {
    const cases = [
      { imageWidth: 1600, imageHeight: 900, cropSize: 240, zoom: 1.5, panX: 99999, panY: -99999 },
      { imageWidth: 1600, imageHeight: 900, cropSize: 240, zoom: 1.5, panX: -99999, panY: 99999 },
      { imageWidth: 900, imageHeight: 1600, cropSize: 240, zoom: 2.25, panX: 99999, panY: 99999 },
      { imageWidth: 900, imageHeight: 1600, cropSize: 240, zoom: 1, panX: -99999, panY: -99999 },
    ];

    for (const c of cases) {
      const layout = computeCropLayout(c);
      assertAllFinite(assert, layout as any, 'extremePan');
      assert.ok(layout.panX >= -layout.maxPanX - 1e-9 && layout.panX <= layout.maxPanX + 1e-9);
      assert.ok(layout.panY >= -layout.maxPanY - 1e-9 && layout.panY <= layout.maxPanY + 1e-9);

      // Rendered image must completely cover [0..cropSize, 0..cropSize] with zero blank edges
      assert.ok(layout.offsetX <= 1e-6, `Expected offsetX <= 0, got ${layout.offsetX}`);
      assert.ok(layout.offsetY <= 1e-6, `Expected offsetY <= 0, got ${layout.offsetY}`);
      assert.ok(
        layout.offsetX + layout.renderedWidth >= c.cropSize - 1e-6,
        `Expected right edge >= ${c.cropSize}, got ${layout.offsetX + layout.renderedWidth}`
      );
      assert.ok(
        layout.offsetY + layout.renderedHeight >= c.cropSize - 1e-6,
        `Expected bottom edge >= ${c.cropSize}, got ${layout.offsetY + layout.renderedHeight}`
      );

      // Source rectangle must stay strictly inside [0..imageWidth, 0..imageHeight]
      assert.ok(layout.sx >= 0 && layout.sy >= 0);
      assert.ok(layout.sWidth > 0 && layout.sHeight > 0);
      assert.ok(layout.sx + layout.sWidth <= c.imageWidth + 1e-6);
      assert.ok(layout.sy + layout.sHeight <= c.imageHeight + 1e-6);
    }
  });

  test('computeCropLayout clamps out-of-range zoom and guards invalid or zero dimensions without NaN', () => {
    const lowZoom = computeCropLayout({
      imageWidth: 800,
      imageHeight: 600,
      cropSize: 240,
      zoom: 0.2,
      panX: 0,
      panY: 0,
    });
    assert.equal(lowZoom.zoom, AVATAR_MIN_ZOOM);

    const highZoom = computeCropLayout({
      imageWidth: 800,
      imageHeight: 600,
      cropSize: 240,
      zoom: 9.5,
      panX: 0,
      panY: 0,
    });
    assert.equal(highZoom.zoom, AVATAR_MAX_ZOOM);

    const invalidCases = [
      { imageWidth: 0, imageHeight: 500, cropSize: 240, zoom: 2, panX: 10, panY: -10 },
      { imageWidth: 500, imageHeight: -100, cropSize: 240, zoom: 0, panX: 10, panY: 10 },
      { imageWidth: 500, imageHeight: 500, cropSize: 0, zoom: 5, panX: 10, panY: 10 },
      { imageWidth: Number.NaN, imageHeight: 500, cropSize: 240, zoom: Number.NaN, panX: Number.NaN, panY: Number.NaN },
    ];
    for (const c of invalidCases) {
      const res = computeCropLayout(c);
      assertAllFinite(assert, res as any, 'invalidDim');
      assert.equal(res.renderedWidth, 0);
      assert.equal(res.renderedHeight, 0);
      assert.equal(res.sWidth, 0);
      assert.equal(res.sHeight, 0);
      assert.ok(res.zoom >= AVATAR_MIN_ZOOM && res.zoom <= AVATAR_MAX_ZOOM);
    }
  });

  test('generatePromptAvatarSvg uses full-bleed square fill and rounded-square rx="24" frame without circular clip', () => {
    const dataUrl = generatePromptAvatarSvg('Midnight Prism');
    assert.ok(dataUrl.startsWith('data:image/svg+xml;utf8,'), 'Expected utf8 SVG data URL');
    const decoded = decodeURIComponent(dataUrl.slice('data:image/svg+xml;utf8,'.length));

    assert.ok(decoded.includes('<rect width="128" height="128" fill="url(#bg)"'), 'Expected full-bleed square bg rect');
    assert.ok(
      decoded.includes('<rect x="2" y="2" width="124" height="124" rx="24"'),
      'Expected rounded-square stroke rect with rx="24"'
    );
    assert.equal(decoded.includes('rx="64"'), false, 'Circular bg rx="64" must be removed');
    assert.equal(/<circle[^>]*\br="62"/.test(decoded), false, 'Circular outer stroke r="62" must be removed');
  });

  test('readImageFileAsDataUrl rejects non-image files cleanly and reads image Blobs', async () => {
    let rejectedNull = false;
    try {
      await readImageFileAsDataUrl(null);
    } catch (err: any) {
      rejectedNull = true;
      assert.equal(err.message, 'Please choose a valid PNG, JPG, or WebP image file.');
    }
    assert.ok(rejectedNull, 'Expected null file to reject');

    let rejectedText = false;
    try {
      await readImageFileAsDataUrl(new Blob(['hello'], { type: 'text/plain' }));
    } catch (err: any) {
      rejectedText = true;
      assert.equal(err.message, 'Please choose a valid PNG, JPG, or WebP image file.');
    }
    assert.ok(rejectedText, 'Expected text/plain Blob to reject');

    const svgBlob = new Blob(['<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16"></svg>'], {
      type: 'image/svg+xml',
    });
    const url = await readImageFileAsDataUrl(svgBlob);
    assert.ok(url.startsWith('data:image/svg+xml;base64,'), `Expected base64 image data URL, got ${url.slice(0, 32)}`);
  });

  test('renderCroppedAvatarDataUrl exports square image within AVATAR_MAX_DATA_URL_LENGTH', async () => {
    const srcCanvas = document.createElement('canvas');
    srcCanvas.width = 400;
    srcCanvas.height = 200;
    const sctx = srcCanvas.getContext('2d');
    assert.ok(sctx, 'Source 2D canvas context expected');
    if (!sctx) throw new Error('Source 2D canvas context expected');
    sctx.fillStyle = '#8B75C9';
    sctx.fillRect(0, 0, 200, 200);
    sctx.fillStyle = '#65BFA5';
    sctx.fillRect(200, 0, 200, 200);

    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Failed to load test canvas image'));
      el.src = srcCanvas.toDataURL('image/png');
    });

    const leftLayout = computeCropLayout({
      imageWidth: 400,
      imageHeight: 200,
      cropSize: 240,
      zoom: 1,
      panX: 99999,
      panY: 0,
    });
    const outUrl = renderCroppedAvatarDataUrl(img, leftLayout, 256);
    assert.ok(
      outUrl.startsWith('data:image/webp') || outUrl.startsWith('data:image/jpeg'),
      `Expected WebP or JPEG data URL, got ${outUrl.slice(0, 30)}`
    );
    assert.ok(outUrl.length <= AVATAR_MAX_DATA_URL_LENGTH, `Expected length <= ${AVATAR_MAX_DATA_URL_LENGTH}`);

    // Verify rendered dimensions and left-clamped crop color (#8B75C9)
    const outImg = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Failed to decode cropped output image'));
      el.src = outUrl;
    });
    assert.equal(outImg.naturalWidth, 256);
    assert.equal(outImg.naturalHeight, 256);

    const probeCanvas = document.createElement('canvas');
    probeCanvas.width = 256;
    probeCanvas.height = 256;
    const pctx = probeCanvas.getContext('2d');
    if (!pctx) throw new Error('Probe 2D canvas context expected');
    pctx.drawImage(outImg, 0, 0);
    const leftPixel = pctx.getImageData(128, 128, 1, 1).data;
    assert.ok(
      leftPixel[0] > 120 && leftPixel[2] > 180,
      `Expected purple left half (#8B75C9), got rgb(${leftPixel[0]}, ${leftPixel[1]}, ${leftPixel[2]})`
    );

    // Right-clamped pan (-99999) must capture teal right half (#65BFA5)
    const rightLayout = computeCropLayout({
      imageWidth: 400,
      imageHeight: 200,
      cropSize: 240,
      zoom: 1,
      panX: -99999,
      panY: 0,
    });
    const rightUrl = renderCroppedAvatarDataUrl(img, rightLayout, 256);
    const rightImg = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Failed to decode right cropped output image'));
      el.src = rightUrl;
    });
    pctx.clearRect(0, 0, 256, 256);
    pctx.drawImage(rightImg, 0, 0);
    const rightPixel = pctx.getImageData(128, 128, 1, 1).data;
    assert.ok(
      rightPixel[1] > 170 && rightPixel[0] < 120,
      `Expected teal right half (#65BFA5), got rgb(${rightPixel[0]}, ${rightPixel[1]}, ${rightPixel[2]})`
    );

    // compressImageFileToDataUrl reuses pipeline and respects AVATAR_MAX_DATA_URL_LENGTH
    const svgBlob = new Blob(
      ['<svg xmlns="http://www.w3.org/2000/svg" width="320" height="160"><rect width="320" height="160" fill="#E0AF68"/></svg>'],
      { type: 'image/svg+xml' }
    );
    const compressedUrl = await compressImageFileToDataUrl(svgBlob, 256);
    assert.ok(compressedUrl.startsWith('data:image/webp') || compressedUrl.startsWith('data:image/jpeg'));
    assert.ok(compressedUrl.length <= AVATAR_MAX_DATA_URL_LENGTH);

    // compressPostImageFileToDataUrl preserves natural 2:1 aspect ratio and stays within POST_IMAGE_MAX_DATA_URL_LENGTH
    assert.equal(POST_IMAGE_MAX_DATA_URL_LENGTH, 500000);
    const postImgUrl = await compressPostImageFileToDataUrl(svgBlob, 240);
    assert.ok(postImgUrl.length <= POST_IMAGE_MAX_DATA_URL_LENGTH);
    const postDecodedImg = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Failed to decode compressed post image'));
      el.src = postImgUrl;
    });
    assert.equal(postDecodedImg.naturalWidth, 240);
    assert.equal(postDecodedImg.naturalHeight, 120);
  });
}
