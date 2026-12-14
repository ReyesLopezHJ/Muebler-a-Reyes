import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

export type SceneKind =
  | 'interior'
  | 'sofa'
  | 'table'
  | 'bed'
  | 'desk'
  | 'outdoor'
  | 'ar'
  | 'planter';

@Component({
  selector: 'app-scene',
  templateUrl: './scene.html',
  styleUrl: './scene.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Scene {
  readonly kind = input.required<SceneKind>();

  protected readonly viewBox = computed(() =>
    this.kind() === 'interior' ? '0 0 420 520' : '0 0 320 260',
  );
}
