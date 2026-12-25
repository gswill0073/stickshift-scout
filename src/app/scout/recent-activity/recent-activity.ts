import { CurrencyPipe, DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, input } from '@angular/core';

import { listingTitle } from '../listing';
import type { ListingActivity } from '../market-prices';

@Component({
  selector: 'scout-recent-activity',
  imports: [CurrencyPipe, DatePipe],
  templateUrl: './recent-activity.html',
  styleUrl: './recent-activity.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RecentActivity {
  readonly activity = input.required<readonly ListingActivity[]>();
  protected readonly listingTitle = listingTitle;
}
