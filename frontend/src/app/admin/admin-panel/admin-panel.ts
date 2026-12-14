import { ChangeDetectionStrategy, Component, HostListener, effect, inject, signal } from '@angular/core';
import { AdminImage, AdminProduct, AdminService, AdminVariant, ProductChanges, ProductInput } from '../../core/admin.service';
import { AuthService } from '../../core/auth.service';
import { CatalogService } from '../../core/catalog.service';
import { Category } from '../../core/models';
import { UiService } from '../../core/ui.service';
import { Usd } from '../../shared/usd.pipe';

interface CategoryOption {
  id: number;
  label: string;
}

@Component({
  selector: 'app-admin-panel',
  imports: [Usd],
  templateUrl: './admin-panel.html',
  styleUrl: './admin-panel.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AdminPanel {
  private readonly admin = inject(AdminService);
  private readonly catalog = inject(CatalogService);
  protected readonly auth = inject(AuthService);
  protected readonly ui = inject(UiService);

  protected readonly products = signal<AdminProduct[]>([]);
  protected readonly categoryOptions = signal<CategoryOption[]>([]);
  protected readonly loading = signal(false);
  protected readonly error = signal('');
  protected readonly notice = signal('');
  protected readonly formOpen = signal(false);
  protected readonly savingId = signal<number | null>(null);
  protected readonly expandedId = signal<number | null>(null);
  protected readonly expandedVariantsId = signal<number | null>(null);
  protected readonly uploadingId = signal<number | null>(null);

  private categoriesLoaded = false;

  constructor() {
    effect(() => {
      if (!this.ui.adminOpen()) return;

      this.loadProducts();

      if (!this.categoriesLoaded) {
        this.categoriesLoaded = true;
        this.catalog
          .getCategories()
          .subscribe((tree) => this.categoryOptions.set(this.flatten(tree)));
      }
    });
  }

  @HostListener('document:keydown.escape')
  protected close(): void {
    this.ui.closeAdmin();
  }

  protected loadProducts(): void {
    this.loading.set(true);
    this.error.set('');
    this.admin.list().subscribe({
      next: (products) => {
        this.products.set(products);
        this.loading.set(false);
      },
      error: (err) => {
        this.loading.set(false);
        this.error.set(err.error?.error ?? 'No se pudo cargar la lista de productos');
      },
    });
  }

  protected changeStock(product: AdminProduct, delta: number): void {
    const stock = Math.max(0, product.stock + delta);
    if (stock === product.stock) return;
    this.patch(product.id, { stock });
  }

  protected setStock(product: AdminProduct, value: string): void {
    const stock = Number(value);
    if (!Number.isInteger(stock) || stock < 0 || stock === product.stock) return;
    this.patch(product.id, { stock });
  }

  protected toggleActive(product: AdminProduct): void {
    this.patch(product.id, { is_active: product.is_active !== 1 });
  }


  protected discountPercent(product: AdminProduct): number | null {
    if (!product.compare_at_price || product.compare_at_price <= product.price) return null;
    return Math.round((1 - product.price / product.compare_at_price) * 100);
  }


  protected applyDiscount(product: AdminProduct, value: string): void {
    const percent = Number(value);

    if (!value || !Number.isFinite(percent) || percent <= 0) {
      this.clearDiscount(product);
      return;
    }
    if (percent >= 90) {
      this.error.set('El descuento debe ser menor a 90%');
      return;
    }

    const compareAt = Math.round((product.price / (1 - percent / 100)) * 100) / 100;
    this.patch(product.id, { compare_at_price: compareAt });
  }

  protected clearDiscount(product: AdminProduct): void {
    this.patch(product.id, { compare_at_price: null });
  }

  private patch(id: number, changes: ProductChanges): void {
    this.savingId.set(id);
    this.error.set('');
    this.notice.set('');

    this.admin.update(id, changes).subscribe({
      next: (updated) => {
        this.products.update((list) => list.map((p) => (p.id === updated.id ? updated : p)));
        this.savingId.set(null);
      },
      error: (err) => {
        this.savingId.set(null);
        this.error.set(err.error?.error ?? 'No se pudo guardar el cambio');
      },
    });
  }

  protected create(
    event: Event,
    form: { name: string; category: string; price: string; stock: string; discount: string; material: string; color: string; description: string },
  ): void {
    event.preventDefault();
    this.error.set('');
    this.notice.set('');

    const input: ProductInput = {
      name: form.name.trim(),
      category_id: Number(form.category),
      price: Number(form.price),
      stock: Number(form.stock || 0),
      material: form.material.trim() || null,
      color: form.color.trim() || null,
      description: form.description.trim() || null,
    };

    if (input.name.length < 2) return this.error.set('El nombre del producto es obligatorio');
    if (!input.category_id) return this.error.set('Elige una categoría');
    if (!Number.isFinite(input.price) || input.price < 0) return this.error.set('Precio inválido');
    if (!Number.isInteger(input.stock) || input.stock < 0) return this.error.set('Stock inválido');

    const discount = Number(form.discount);
    if (form.discount && (!Number.isFinite(discount) || discount <= 0 || discount >= 90)) {
      return this.error.set('Descuento inválido (debe ser mayor a 0 y menor a 90%)');
    }
    input.compare_at_price =
      discount > 0 ? Math.round((input.price / (1 - discount / 100)) * 100) / 100 : null;

    this.admin.create(input).subscribe({
      next: (product) => {
        this.products.update((list) => [product, ...list]);
        this.formOpen.set(false);
        this.notice.set(`"${product.name}" se agregó al catálogo`);
      },
      error: (err) => this.error.set(err.error?.error ?? 'No se pudo crear el producto'),
    });
  }

  protected logout(): void {
    this.auth.logout();
    this.ui.closeAdmin();
  }

  protected togglePhotos(productId: number): void {
    this.expandedId.update((current) => (current === productId ? null : productId));
  }

  protected async uploadImage(productId: number, event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;

    this.error.set('');
    this.uploadingId.set(productId);

    try {
      const dataUrl = await this.readAsDataUrl(file);
      this.admin.addImage(productId, dataUrl, file.name).subscribe({
        next: (images) => {
          this.updateImages(productId, images);
          this.uploadingId.set(null);
          input.value = '';
        },
        error: (err) => {
          this.uploadingId.set(null);
          this.error.set(err.error?.error ?? 'No se pudo subir la imagen');
        },
      });
    } catch {
      this.uploadingId.set(null);
      this.error.set('No se pudo leer el archivo');
    }
  }

  protected setMainImage(productId: number, imageId: number): void {
    this.admin.updateImage(productId, imageId, { is_main: true }).subscribe({
      next: (images) => this.updateImages(productId, images),
      error: (err) => this.error.set(err.error?.error ?? 'No se pudo actualizar la foto'),
    });
  }

  protected deleteImage(productId: number, imageId: number): void {
    if (!window.confirm('¿Eliminar esta foto del producto?')) return;

    this.admin.deleteImage(productId, imageId).subscribe({
      next: (images) => this.updateImages(productId, images),
      error: (err) => this.error.set(err.error?.error ?? 'No se pudo eliminar la foto'),
    });
  }

  protected hideBrokenImage(event: Event): void {
    (event.target as HTMLImageElement).style.display = 'none';
  }

  private updateImages(productId: number, images: AdminImage[]): void {
    this.products.update((list) =>
      list.map((product) => (product.id === productId ? { ...product, images } : product)),
    );
  }

  private readAsDataUrl(file: File): Promise<string> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = () => reject(reader.error);
      reader.readAsDataURL(file);
    });
  }

  protected toggleVariants(productId: number): void {
    this.expandedVariantsId.update((current) => (current === productId ? null : productId));
  }

  protected addVariant(
    productId: number,
    name: string,
    color: string,
    price: string,
    stock: string,
  ): void {
    this.error.set('');

    const cleanName = name.trim();
    if (cleanName.length < 2) {
      this.error.set('El nombre de la variante es obligatorio');
      return;
    }

    const stockNum = stock === '' ? 0 : Number(stock);
    if (!Number.isInteger(stockNum) || stockNum < 0) {
      this.error.set('Stock de la variante inválido');
      return;
    }

    const priceNum = price === '' ? null : Number(price);
    if (priceNum !== null && (!Number.isFinite(priceNum) || priceNum < 0)) {
      this.error.set('Precio de la variante inválido');
      return;
    }

    this.admin
      .addVariant(productId, { name: cleanName, color: color || null, price: priceNum, stock: stockNum })
      .subscribe({
        next: (variants) => this.updateVariants(productId, variants),
        error: (err) => this.error.set(err.error?.error ?? 'No se pudo agregar la variante'),
      });
  }

  protected deleteVariant(productId: number, variantId: number): void {
    if (!window.confirm('¿Eliminar esta variante?')) return;

    this.admin.deleteVariant(productId, variantId).subscribe({
      next: (variants) => this.updateVariants(productId, variants),
      error: (err) => this.error.set(err.error?.error ?? 'No se pudo eliminar la variante'),
    });
  }

  private updateVariants(productId: number, variants: AdminVariant[]): void {
    this.products.update((list) =>
      list.map((product) => (product.id === productId ? { ...product, variants } : product)),
    );
  }

  private flatten(tree: Category[], parent = ''): CategoryOption[] {
    return tree.flatMap((category) => {
      const label = parent ? `${parent} · ${category.name}` : category.name;
      return [{ id: category.id, label }, ...this.flatten(category.children ?? [], label)];
    });
  }
}
