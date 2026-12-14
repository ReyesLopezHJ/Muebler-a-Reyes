import { ChangeDetectionStrategy, Component } from '@angular/core';
import { Reveal } from '../../shared/reveal.directive';
import { Scene } from '../../shared/scene/scene';

@Component({
  selector: 'app-collections',
  imports: [Reveal, Scene],
  templateUrl: './collections.html',
  styleUrl: './collections.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Collections {}
