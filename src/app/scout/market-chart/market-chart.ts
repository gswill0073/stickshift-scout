import { CurrencyPipe, DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

import { PricePoint } from '../listing';

const WIDTH = 640;
const HEIGHT = 190;
const PADDED_HEIGHT = HEIGHT - 18;
const MINIMUM_RANGE = 1_000;
const STEP = 500;

@Component({
  selector: 'scout-market-chart',
  imports: [CurrencyPipe, DatePipe],
  templateUrl: './market-chart.html',
  styleUrl: './market-chart.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MarketChart {
  readonly points = input.required<readonly (PricePoint & { count: number })[]>();
  readonly chart = computed(() => {
    const points = this.points();
    if (!points.length) return null;
    const amounts = points.map(({ amount }) => amount);
    const low = Math.floor((Math.min(...amounts) - STEP / 2) / STEP) * STEP;
    const high = Math.max(
      low + MINIMUM_RANGE,
      Math.ceil((Math.max(...amounts) + STEP / 2) / STEP) * STEP,
    );
    const start = Date.parse(points[0].date);
    const duration = Date.parse(points[points.length - 1].date) - start;
    const plot = points.map(({ date, amount }) => ({
      x: duration ? 3 + ((Date.parse(date) - start) / duration) * (WIDTH - 6) : WIDTH / 2,
      y: 6 + ((high - amount) / (high - low)) * PADDED_HEIGHT,
    }));
    const line = plot.map(({ x, y }) => `${x.toFixed(2)},${y.toFixed(2)}`).join(' ');
    const first = plot[0];
    const last = plot[plot.length - 1];
    return {
      line,
      fill: `${first.x},${HEIGHT} ${line} ${last.x},${HEIGHT}`,
      axis: [high, (high + low) / 2, low],
      dates: [
        points[0].date,
        points[Math.floor(points.length / 2)].date,
        points[points.length - 1].date,
      ],
      last,
    };
  });
}
