import { DOCUMENT } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { catchError, of } from 'rxjs';
import { ThemeColors } from './models';

export const DEFAULT_COLORS: ThemeColors = {
  carbon: '#292722',
  nogal: '#69452F',
  bosque: '#35483B',
  marfil: '#E8DDC9',
  arena: '#B89B70',
};

export interface PaletteSwatch {
  name: string;
  value: string;
}

@Injectable({ providedIn: 'root' })
export class ThemeService {
  private readonly http = inject(HttpClient);
  private readonly document = inject(DOCUMENT);

  readonly colors = signal<ThemeColors>({ ...DEFAULT_COLORS });


  readonly palette = computed<PaletteSwatch[]>(() => {
    const colors = this.colors();
    return [
      { name: 'Carbón', value: colors.carbon },
      { name: 'Nogal', value: colors.nogal },
      { name: 'Bosque', value: colors.bosque },
      { name: 'Marfil', value: colors.marfil },
      { name: 'Arena', value: colors.arena },
    ];
  });

  load(): void {
    this.http
      .get<{ data: { colors: ThemeColors } }>('/api/theme')
      .pipe(catchError(() => of(null)))
      .subscribe((res) => {
        if (!res) return;

        const colors = { ...DEFAULT_COLORS, ...res.data.colors };
        this.colors.set(colors);

        const root = this.document.documentElement;
        for (const [token, value] of Object.entries(colors)) {
          root.style.setProperty(`--color-${token}`, value);
        }
      });
  }
}
