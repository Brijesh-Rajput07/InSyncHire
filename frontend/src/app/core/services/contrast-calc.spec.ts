describe('Contrast Calculation Algorithm', () => {
  function hexToRgb(hex: string) {
    const cleanHex = hex.replace('#', '');
    const bigint = parseInt(cleanHex, 16);
    return {
      r: (bigint >> 16) & 255,
      g: (bigint >> 8) & 255,
      b: bigint & 255,
    };
  }

  function getLuminance(rgb: { r: number; g: number; b: number }) {
    const a = [rgb.r, rgb.g, rgb.b].map((v) => {
      v /= 255;
      return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
    });
    return 0.2126 * a[0] + 0.7152 * a[1] + 0.0722 * a[2];
  }

  function getContrastRatio(hex1: string, hex2: string) {
    const lum1 = getLuminance(hexToRgb(hex1));
    const lum2 = getLuminance(hexToRgb(hex2));
    const brightest = Math.max(lum1, lum2);
    const darkest = Math.min(lum1, lum2);
    return (brightest + 0.05) / (darkest + 0.05);
  }

  it('should calculate 21:1 for pure black and white', () => {
    const ratio = getContrastRatio('#000000', '#ffffff');
    expect(ratio).toBeCloseTo(21.0, 1);
  });

  it('should calculate 1:1 for identical colors', () => {
    const ratio = getContrastRatio('#555555', '#555555');
    expect(ratio).toBeCloseTo(1.0, 1);
  });

  it('should correctly validate WCAG AA normal text threshold (>= 4.5:1)', () => {
    const passRatio = getContrastRatio('#ffffff', '#1e3a5f');
    expect(passRatio).toBeGreaterThanOrEqual(4.5);

    const failRatio = getContrastRatio('#f87171', '#ffffff');
    expect(failRatio).toBeLessThan(4.5);
  });

  it('should correctly validate high contrast threshold (>= 7:1)', () => {
    const ratio = getContrastRatio('#f0f0f0', '#000000');
    expect(ratio).toBeGreaterThanOrEqual(7.0);
  });
});
