import { ChangeDetectionStrategy, Component, output } from '@angular/core';

@Component({
  selector: 'scout-search-hero',
  templateUrl: './search-hero.html',
  styleUrl: './search-hero.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SearchHero {
  readonly browse = output<void>();
}
