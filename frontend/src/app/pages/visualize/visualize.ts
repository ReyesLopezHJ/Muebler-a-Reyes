import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { CatalogService } from '../../core/catalog.service';
import { Product } from '../../core/models';
import { PLAY_STORE_URL } from '../../core/site-config';
import { Reveal } from '../../shared/reveal.directive';
import { Scene } from '../../shared/scene/scene';

interface Step {
  title: string;
  text: string;
}

@Component({
  selector: 'app-visualize',
  imports: [Reveal, RouterLink, Scene],
  templateUrl: './visualize.html',
  styleUrl: './visualize.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Visualize {
  private readonly catalog = inject(CatalogService);


  protected readonly playStoreUrl = PLAY_STORE_URL;

  protected readonly steps: Step[] = [
    {
      title: 'Fotografía tu espacio',
      text: 'Abre la cámara y captura la sala, el comedor o la oficina que quieres transformar.',
    },
    {
      title: 'Coloca la pieza en 3D',
      text: 'Elige un mueble del catálogo y ubícalo en la foto a escala real, con sus medidas y materiales.',
    },
    {
      title: 'Decide con confianza',
      text: 'Gira la pieza, compárala con otras opciones y compra solo lo que de verdad cabe en tu casa.',
    },
  ];

  protected readonly products = toSignal(
    this.catalog.getProducts({ limit: 3, sort: 'price_desc' }),
    { initialValue: [] as Product[] },
  );

  protected dimensions(product: Product): string {
    const parts = [product.width_cm, product.height_cm, product.depth_cm].filter(
      (value): value is number => value !== null,
    );
    return parts.length
      ? `Ancho × alto × fondo: ${parts.join(' × ')} cm`
      : 'Medidas en la ficha del producto';
  }
}
