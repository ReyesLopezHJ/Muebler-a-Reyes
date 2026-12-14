import { ChangeDetectionStrategy, Component } from '@angular/core';
import { Reveal } from '../../shared/reveal.directive';
import { Scene } from '../../shared/scene/scene';

@Component({
  selector: 'app-hero',
  imports: [Reveal, Scene],
  templateUrl: './hero.html',
  styleUrl: './hero.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Hero {
  protected readonly words = [
    'Salas',
    'Comedores',
    'Recámaras',
    'Oficina',
    'Terraza',
    'Maderas naturales',
    'Textiles honestos',
  ];
}
