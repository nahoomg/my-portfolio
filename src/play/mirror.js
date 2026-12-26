// A mirror made of pins: each one rises with the brightness of its spot in the
// camera picture. Frames are read into a tiny canvas here and never leave the page.
export default function createMirror({ tall, onChange }) {
  const [w, h] = tall ? [68, 92] : [108, 74];
  const video = document.createElement('video');
  video.muted = true;
  video.playsInline = true;
  const pad = document.createElement('canvas');
  pad.width = w;
  pad.height = h;
  const c = pad.getContext('2d', { willReadFrequently: true });
  const light = new Float32Array(w * h);
  let stream = null;
  let request = 0;
  let low = 0;
  let high = 1;

  const read = () => {
    const { videoWidth: vw, videoHeight: vh } = video;
    if (!stream || !vw) return;
    // Fill the frame, flipped like a mirror.
    const k = Math.max(w / vw, h / vh);
    c.setTransform(-1, 0, 0, 1, w, 0);
    c.drawImage(video, (w - vw * k) / 2, (h - vh * k) / 2, vw * k, vh * k);
    const px = c.getImageData(0, 0, w, h).data;
    let min = 1;
    let max = 0;
    for (let i = 0, j = 0; i < light.length; i++, j += 4) {
      const l = (0.3 * px[j] + 0.59 * px[j + 1] + 0.11 * px[j + 2]) / 255;
      light[i] += (l - light[i]) * 0.6; // calms camera noise
      if (l < min) min = l;
      if (l > max) max = l;
    }
    // Stretch the contrast slowly, so dim rooms still give a clear picture.
    low += (min - low) * 0.1;
    high += (Math.max(max, min + 0.2) - high) * 0.1;
  };

  const stop = () => {
    request++;
    stream?.getTracks().forEach((t) => t.stop());
    stream = null;
    video.srcObject = null;
    onChange({ on: false, error: '' });
  };

  return {
    form: {
      box: [w, h],
      fps: 24,
      live: true,
      fill({ height, shade, cols, rows }) {
        read();
        const x0 = (cols - w) >> 1;
        const y0 = (rows - h) >> 1;
        for (let y = 0; y < h; y++) {
          for (let x = 0; x < w; x++) {
            const l = Math.min(1, Math.max(0, (light[y * w + x] - low) / (high - low)));
            const i = (y + y0) * cols + x + x0;
            height[i] = l * 9;
            shade[i] = l;
          }
        }
      },
    },
    async start() {
      const mine = ++request;
      if (!navigator.mediaDevices?.getUserMedia) {
        onChange({ on: false, error: 'This browser doesn’t give pages a camera.' });
        return;
      }
      try {
        const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 640 } }, audio: false });
        if (mine !== request) {
          s.getTracks().forEach((t) => t.stop()); // left while the browser was still asking
          return;
        }
        stream = s;
        video.srcObject = s;
        await video.play();
        onChange({ on: true, error: '' });
      } catch (error) {
        if (mine !== request) return;
        stop();
        onChange({
          on: false,
          error:
            error.name === 'NotAllowedError'
              ? 'The camera is blocked. Allow it in your browser’s site settings, then try again.'
              : 'No camera could be started. It may be missing or in use by another app.',
        });
      }
    },
    stop,
    hide: stop,
  };
}
