import { CurrencyPipe, DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';

import { ListingPhoto } from '../listing-photo/listing-photo';
import { Listing, listingTitle } from '../listing';
import { askingPrice, PriceBenchmark } from '../market-prices';

@Component({
  selector: 'scout-listing-card',
  imports: [CurrencyPipe, DecimalPipe, ListingPhoto],
  templateUrl: './listing-card.html',
  styleUrl: './listing-card.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ListingCard {
  readonly listing = input.required<Listing>();
  readonly saved = input.required<boolean>();
  readonly selected = input(false);
  readonly compareDisabled = input(false);
  readonly benchmark = input<PriceBenchmark | null>(null);
  readonly alternatives = input<readonly Listing[]>([]);
  readonly saveListing = output<string>();
  readonly compareListing = output<string>();

  protected readonly title = computed(() => listingTitle(this.listing()));
  protected readonly price = computed(() => askingPrice(this.listing()));
  protected readonly askingPrice = askingPrice;
  protected readonly difference = computed(() => {
    const benchmark = this.benchmark();
    if (!benchmark || benchmark.count < 3) return null;
    return Math.round(this.price() - benchmark.amount);
  });
  protected readonly magnitude = (amount: number) => Math.abs(amount);
}
