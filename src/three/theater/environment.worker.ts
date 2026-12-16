import { RGBELoader } from 'three/examples/jsm/loaders/RGBELoader.js';
import { gunzipSync } from 'three/examples/jsm/libs/fflate.module.js';

// The development server supplies plain HDR. A static host may also decompress
// .gz itself, so inspect the header instead of relying on a URL suffix.
self.onmessage = ({data}: MessageEvent<ArrayBuffer>) => {
  try {
    const bytes = new Uint8Array(data);
    const rgb = bytes[0] === 31 && bytes[1] === 139 ? gunzipSync(bytes).buffer : data;
    const image = new RGBELoader().parse(rgb);
    self.postMessage(image, {transfer: [image.data.buffer]});
  } catch {
    self.postMessage(null);
  }
};
