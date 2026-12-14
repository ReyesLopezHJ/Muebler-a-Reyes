import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  effect,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { CatalogService } from '../../core/catalog.service';
import { CartService } from '../../core/cart.service';
import { Product } from '../../core/models';
import { UiService } from '../../core/ui.service';
import { Usd } from '../../shared/usd.pipe';
import { Reveal } from '../../shared/reveal.directive';
import { Scene, SceneKind } from '../../shared/scene/scene';
import { CategoryFilter } from '../categories/categories';

const SCENES: Record<string, SceneKind> = {
  salas: 'sofa',
  comedores: 'table',
  recamaras: 'bed',
  oficina: 'desk',
  terraza: 'outdoor',
};

const TONES = ['arena', 'marfil', 'bosque', 'nogal'] as const;

@Component({
  selector: 'app-featured',
  imports: [Usd, Reveal, Scene],
  templateUrl: './featured.html',
  styleUrl: './featured.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Featured {
  private readonly catalog = inject(CatalogService);
  private readonly cart = inject(CartService);
  private readonly ui = inject(UiService);


  readonly filter = input<CategoryFilter | null>(null);
  readonly clear = output<void>();

  protected readonly products = signal<Product[]>([]);
  protected readonly loading = signal(true);
  protected readonly skeletons = [1, 2, 3];
  protected readonly imageErrors = signal<ReadonlySet<number>>(new Set());

  private readonly track = viewChild.required<ElementRef<HTMLDivElement>>('track');

  constructor() {
    effect((onCleanup) => {
      const filter = this.filter();
      this.loading.set(true);

      const sub = this.catalog
        .getProducts({ category: filter?.slug, limit: 8, sort: 'price_desc' })
        .subscribe((products) => {
          this.products.set(products);
          this.loading.set(false);
        });

      onCleanup(() => sub.unsubscribe());
    });
  }

  protected sceneFor(product: Product): SceneKind {
    return SCENES[product.category_slug] ?? 'sofa';
  }

  protected toneFor(index: number): string {
    return TONES[index % TONES.length];
  }

  protected scrollBy(direction: number): void {
    const el = this.track().nativeElement;
    el.scrollBy({ left: direction * el.clientWidth * 0.72, behavior: 'smooth' });
  }

  protected addToCart(product: Product): void {
    this.cart.add(product);
    this.ui.openCart();
  }


  protected photoFor(product: Product): string | null {
    const url = product.main_image;
    if (!url || !url.startsWith('/uploads/')) return null;
    return this.imageErrors().has(product.id) ? null : url;
  }

  protected onImageError(productId: number): void {
    this.imageErrors.update((errors) => new Set(errors).add(productId));
  }
}
