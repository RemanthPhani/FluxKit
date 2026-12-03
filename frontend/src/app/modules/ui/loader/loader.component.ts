import { ChangeDetectionStrategy, Component, Input } from '@angular/core';

@Component({
  selector: 'fk-loader',
  standalone: true,
  imports: [],
  templateUrl: './loader.component.html',
  styleUrl: './loader.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LoaderComponent {
  @Input() message: string = 'Loading…';
}
