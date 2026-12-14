import { ChangeDetectionStrategy, Component, computed, inject, output } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { CatalogService } from '../../core/catalog.service';
import { Category } from '../../core/models';
import { Reveal } from '../../shared/reveal.directive';
import { Scene, SceneKind } from '../../shared/scene/scene';

export interface CategoryFilter {
  slug: string;
  name: string;
}

interface CategoryCard extends Category {
  total: number;
  scene: SceneKind;
  caption: string;
}

const ORDER = ['salas', 'comedores', 'recamaras', 'oficina', 'terraza'];

const SCENES: Record<string, SceneKind> = {
  salas: 'sofa',
  comedores: 'table',
  recamaras: 'bed',
  oficina: 'desk',
  terraza: 'outdoor',
};

const CAPTIONS: Record<string, string> = {
  salas: 'Sofás, sillones y mesas de centro',
  comedores: 'Mesas y sillas para compartir',
  recamaras: 'Camas y roperos para descansar',
  oficina: 'Escritorios y sillas para crear',
  terraza: 'Piezas para el aire libre',
};

@Component({
  selector: 'app-categories',
  imports: [Reveal, Scene],
  templateUrl: './categories.html',
  styleUrl: './categories.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Categories {
  private readonly catalog = inject(CatalogService);

  readonly selected = output<CategoryFilter>();

  private readonly roots = toSignal(this.catalog.getCategories(), {
    initialValue: [] as Category[],
  });

  protected readonly categories = computed<CategoryCard[]>(() => {
    const roots = this.roots();
    return ORDER.map((slug) => roots.find((category) => category.slug === slug))
      .filter((category): category is Category => !!category)
      .map((category) => ({
        ...category,
        total: this.totalProducts(category),
        scene: SCENES[category.slug] ?? 'sofa',
        caption: CAPTIONS[category.slug] ?? category.description ?? '',
      }));
  });

  private totalProducts(category: Category): number {
    return (category.children ?? []).reduce(
      (sum, child) => sum + this.totalProducts(child),
      category.product_count ?? 0,
    );
  }

  protected select(category: CategoryCard): void {
    this.selected.emit({ slug: category.slug, name: category.name });
  }
}
