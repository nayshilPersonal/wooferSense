/**
 * Simple FFT implementation for real-valued input
 */

export function fft(real: Float32Array): { magnitude: Float32Array } {
  const n = real.length;
  if (n <= 1) return { magnitude: new Float32Array([0]) };

  // This is a very basic implementation. For production, a more optimized one would be better.
  // However, for small buffers (e.g. 256 or 512), this is fine.
  
  const outReal = new Float32Array(n);
  const outImag = new Float32Array(n);

  // Bit-reversal permutation
  let j = 0;
  for (let i = 0; i < n; i++) {
    if (i < j) {
      const temp = real[i];
      real[i] = real[j];
      real[j] = temp;
    }
    let m = n >> 1;
    while (m >= 1 && j >= m) {
      j -= m;
      m >>= 1;
    }
    j += m;
  }

  // Cooley-Tukey Radix-2 FFT
  for (let len = 2; len <= n; len <<= 1) {
    const ang = (2 * Math.PI) / len;
    const wlenReal = Math.cos(ang);
    const wlenImag = -Math.sin(ang);
    for (let i = 0; i < n; i += len) {
      let wReal = 1;
      let wImag = 0;
      for (let k = 0; k < len / 2; k++) {
        const uReal = real[i + k];
        const uImag = outImag[i + k];
        const vReal = real[i + k + len / 2] * wReal - outImag[i + k + len / 2] * wImag;
        const vImag = real[i + k + len / 2] * wImag + outImag[i + k + len / 2] * wReal;
        real[i + k] = uReal + vReal;
        outImag[i + k] = uImag + vImag;
        real[i + k + len / 2] = uReal - vReal;
        outImag[i + k + len / 2] = uImag - vImag;
        const nextWReal = wReal * wlenReal - wImag * wlenImag;
        wImag = wReal * wlenImag + wImag * wlenReal;
        wReal = nextWReal;
      }
    }
  }

  // Calculate magnitude (only first half due to symmetry)
  const magnitude = new Float32Array(n / 2);
  for (let i = 0; i < n / 2; i++) {
    magnitude[i] = Math.sqrt(real[i] * real[i] + outImag[i] * outImag[i]);
  }

  return { magnitude };
}
