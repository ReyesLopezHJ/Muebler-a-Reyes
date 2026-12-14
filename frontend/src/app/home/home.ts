import { afterNextRender, ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { Categories, CategoryFilter } from './categories/categories';
import { Collections } from './collections/collections';
import { Featured } from './featured/featured';
import { Hero } from './hero/hero';
import { Nursery } from './nursery/nursery';
import { Story } from './story/story';

@Component({
  selector: 'app-home',
  imports: [Hero, Categories, Featured, Collections, Story, Nursery],
  templateUrl: './home.html',
  styleUrl: './home.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Home {
  protected readonly selectedCategory = signal<CategoryFilter | null>(null);

  private readonly route = inject(ActivatedRoute);

  constructor() {
    afterNextRender(() => {
      const fragment = this.route.snapshot.fragment;
      if (!fragment) return;

      setTimeout(() => {
        document.getElementById(fragment)?.scrollIntoView({ block: 'start' });
      }, 150);
    });
  }
}
