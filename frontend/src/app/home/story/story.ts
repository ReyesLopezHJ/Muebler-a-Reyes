import { ChangeDetectionStrategy, Component } from '@angular/core';
import { Reveal } from '../../shared/reveal.directive';

@Component({
  selector: 'app-story',
  imports: [Reveal],
  templateUrl: './story.html',
  styleUrl: './story.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Story {}
