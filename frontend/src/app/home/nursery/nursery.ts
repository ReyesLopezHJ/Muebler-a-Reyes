import { ChangeDetectionStrategy, Component } from '@angular/core';
import { Reveal } from '../../shared/reveal.directive';
import { Scene } from '../../shared/scene/scene';

@Component({
  selector: 'app-nursery',
  imports: [Reveal, Scene],
  templateUrl: './nursery.html',
  styleUrl: './nursery.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Nursery {
  protected readonly nurseryUrl = 'https://viverocampoverde.netlify.app/';
}
