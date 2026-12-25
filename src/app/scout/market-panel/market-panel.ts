import { CurrencyPipe, DatePipe, DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, input, signal } from '@angular/core';

import { Condition, Snapshot } from '../listing';
import { MarketChart } from '../market-chart/market-chart';
import { marketSeries } from '../market-prices';

@Component({
  selector: 'scout-market-panel',
  imports: [CurrencyPipe, DatePipe, DecimalPipe, MarketChart],
  templateUrl: './market-panel.html',
  styleUrl: './market-panel.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MarketPanel {
  readonly snapshots = input.required<readonly Snapshot[]>();
  protected readonly trendCondition = signal<Condition>('used');
  protected readonly series = computed(() => marketSeries(this.snapshots(), this.trendCondition()));
  protected readonly latestMarketPrice = computed(() => this.series().at(-1));
  protected readonly marketChange = computed(() => {
    const prices = this.series();
    const first = prices[0]?.amount;
    const last = prices.at(-1)?.amount;
    return prices.length > 1 && first && last !== undefined ? ((last - first) / first) * 100 : null;
  });
}
