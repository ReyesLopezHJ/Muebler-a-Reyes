import { Pipe, PipeTransform } from '@angular/core';

@Pipe({ name: 'usd' })
export class Usd implements PipeTransform {
  private readonly format = new Intl.NumberFormat('es-EC', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  });

  transform(value: number | null | undefined): string {
    if (value === null || value === undefined) return '';
    return this.format.format(value);
  }
}
