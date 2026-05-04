export interface ColorStop {
  value: number;
  color: string;
}

export interface RGBA {
  r: number;
  g: number;
  b: number;
  a: number;
}

export type ColorPaletteType = 'temperature' | 'pressure' | 'danger' | 'rainbow';

const DEFAULT_COLOR_PALETTES: Record<ColorPaletteType, ColorStop[]> = {
  temperature: [
    { value: 0, color: '#313695' },
    { value: 0.2, color: '#4575b4' },
    { value: 0.4, color: '#abd9e9' },
    { value: 0.5, color: '#ffffbf' },
    { value: 0.6, color: '#fee090' },
    { value: 0.8, color: '#fdae61' },
    { value: 1, color: '#a50026' },
  ],
  pressure: [
    { value: 0, color: '#1a5f7a' },
    { value: 0.3, color: '#419197' },
    { value: 0.5, color: '#78d6c6' },
    { value: 0.7, color: '#00cba9' },
    { value: 1, color: '#00dfa2' },
  ],
  danger: [
    { value: 0, color: '#00ff00' },
    { value: 0.5, color: '#ffff00' },
    { value: 0.75, color: '#ff8800' },
    { value: 1, color: '#ff0000' },
  ],
  rainbow: [
    { value: 0, color: '#ff0000' },
    { value: 0.17, color: '#ff8800' },
    { value: 0.33, color: '#ffff00' },
    { value: 0.5, color: '#00ff00' },
    { value: 0.67, color: '#00ffff' },
    { value: 0.83, color: '#0000ff' },
    { value: 1, color: '#8800ff' },
  ],
};

export class ColorInterpolator {
  private colorStops: ColorStop[];
  private gradientCache: Map<number, RGBA> = new Map();
  private cacheSize = 256;

  constructor(palette: ColorPaletteType | ColorStop[] = 'temperature') {
    if (Array.isArray(palette)) {
      this.colorStops = [...palette].sort((a, b) => a.value - b.value);
    } else {
      this.colorStops = DEFAULT_COLOR_PALETTES[palette];
    }
    this.buildCache();
  }

  private buildCache(): void {
    this.gradientCache.clear();
    for (let i = 0; i < this.cacheSize; i++) {
      const value = i / (this.cacheSize - 1);
      this.gradientCache.set(i, this.calculateRGBA(value));
    }
  }

  private calculateRGBA(value: number): RGBA {
    value = Math.max(0, Math.min(1, value));

    let lowerIndex = 0;
    let upperIndex = this.colorStops.length - 1;

    for (let i = 0; i < this.colorStops.length - 1; i++) {
      if (value >= this.colorStops[i].value && value <= this.colorStops[i + 1].value) {
        lowerIndex = i;
        upperIndex = i + 1;
        break;
      }
    }

    const lowerStop = this.colorStops[lowerIndex];
    const upperStop = this.colorStops[upperIndex];

    const range = upperStop.value - lowerStop.value;
    const t = range === 0 ? 0 : (value - lowerStop.value) / range;

    const lowerColor = this.parseColor(lowerStop.color);
    const upperColor = this.parseColor(upperStop.color);

    return {
      r: Math.round(this.interpolate(lowerColor.r, upperColor.r, t)),
      g: Math.round(this.interpolate(lowerColor.g, upperColor.g, t)),
      b: Math.round(this.interpolate(lowerColor.b, upperColor.b, t)),
      a: this.interpolate(lowerColor.a, upperColor.a, t),
    };
  }

  private parseColor(color: string): RGBA {
    if (color.startsWith('#')) {
      return this.parseHex(color);
    }
    if (color.startsWith('rgb')) {
      return this.parseRGB(color);
    }
    return { r: 0, g: 0, b: 0, a: 1 };
  }

  private parseHex(hex: string): RGBA {
    hex = hex.replace('#', '');
    
    const fullHex = hex.length === 3
      ? hex.split('').map(c => c + c).join('')
      : hex.length === 4
      ? hex.split('').map(c => c + c).join('')
      : hex;

    return {
      r: parseInt(fullHex.substring(0, 2), 16),
      g: parseInt(fullHex.substring(2, 4), 16),
      b: parseInt(fullHex.substring(4, 6), 16),
      a: fullHex.length >= 8 ? parseInt(fullHex.substring(6, 8), 16) / 255 : 1,
    };
  }

  private parseRGB(rgb: string): RGBA {
    const match = rgb.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/);
    if (!match) {
      return { r: 0, g: 0, b: 0, a: 1 };
    }
    return {
      r: parseInt(match[1], 10),
      g: parseInt(match[2], 10),
      b: parseInt(match[3], 10),
      a: match[4] ? parseFloat(match[4]) : 1,
    };
  }

  private interpolate(a: number, b: number, t: number): number {
    return a + (b - a) * t;
  }

  getRGBA(value: number): RGBA {
    const cacheIndex = Math.round(value * (this.cacheSize - 1));
    const cached = this.gradientCache.get(cacheIndex);
    if (cached) {
      return cached;
    }
    return this.calculateRGBA(value);
  }

  getColor(value: number, alpha = 1): string {
    const rgba = this.getRGBA(value);
    return `rgba(${rgba.r}, ${rgba.g}, ${rgba.b}, ${rgba.a * alpha})`;
  }

  getColorStops(): ColorStop[] {
    return [...this.colorStops];
  }

  static getBuiltInPalette(palette: ColorPaletteType): ColorStop[] {
    return [...DEFAULT_COLOR_PALETTES[palette]];
  }
}
