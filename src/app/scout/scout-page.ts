import { CurrencyPipe, DatePipe, DecimalPipe } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  signal,
  viewChild,
} from '@angular/core';
import { RouterLink } from '@angular/router';

import { DEMO_DATE, DEMO_LISTINGS, demoSnapshots } from './demo-inventory';
import { ListingCard } from './listing-card/listing-card';
import { ListingPhoto } from './listing-photo/listing-photo';
import { Condition, listingTitle } from './listing';
import { MarketPanel } from './market-panel/market-panel';
import { RecentActivity } from './recent-activity/recent-activity';
import { SearchHero } from './search-hero/search-hero';
import { askingPrice, comparablePrice, groupOffers, recentActivity } from './market-prices';
import { SavedListingDialog } from './saved-listing-dialog/saved-listing-dialog';
import { WatchlistStore } from './watchlist-store';

const MARKET = demoSnapshots(DEMO_LISTINGS);
const RECENT_ACTIVITY = recentActivity(DEMO_LISTINGS, '2026-12-22', DEMO_DATE);
const BENCHMARKS = new Map(
  DEMO_LISTINGS.map((listing) => [listing.id, comparablePrice(listing, DEMO_LISTINGS)]),
);
const MAX_COMPARISONS = 3;

@Component({
  selector: 'scout-page',
  imports: [
    CurrencyPipe,
    DatePipe,
    DecimalPipe,
    RouterLink,
    ListingCard,
    ListingPhoto,
    MarketPanel,
    SearchHero,
    RecentActivity,
    SavedListingDialog,
  ],
  templateUrl: './scout-page.html',
  styleUrl: './scout-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ScoutPage {
  readonly page = input<'dashboard' | 'watchlist' | 'trends'>('dashboard');

  protected readonly store = inject(WatchlistStore);
  protected readonly listingDialog = viewChild.required(SavedListingDialog);
  protected readonly term = signal('');
  protected readonly condition = signal<'all' | Condition>('all');
  protected readonly sellerType = signal<'all' | 'dealer' | 'private'>('all');
  protected readonly confirmedOnly = signal(false);
  protected readonly compareIds = signal<readonly string[]>([]);
  protected readonly maxComparisons = MAX_COMPARISONS;
  protected readonly snapshots = MARKET;
  protected readonly listingTitle = listingTitle;
  protected readonly askingPrice = askingPrice;
  protected readonly benchmark = (id: string) => BENCHMARKS.get(id) ?? null;
  protected readonly activity = RECENT_ACTIVITY;
  protected readonly dropCount = RECENT_ACTIVITY.filter((item) => item.drop > 0).length;
  protected readonly vehicleCount = new Set(DEMO_LISTINGS.map((listing) => listing.vehicleId)).size;

  protected readonly matches = computed(() => {
    const term = this.term().trim().toLowerCase();
    const condition = this.condition();
    const sellerType = this.sellerType();
    const confirmed = this.confirmedOnly();
    return groupOffers(
      DEMO_LISTINGS.filter((listing) => {
        const searchText =
          `${listingTitle(listing)} ${listing.body} ${listing.seller} ${listing.city}`.toLowerCase();
        return (
          searchText.includes(term) &&
          (condition === 'all' || listing.condition === condition) &&
          (sellerType === 'all' || listing.sellerType === sellerType) &&
          (!confirmed || listing.entry === 'confirmed')
        );
      }),
    );
  });

  protected readonly comparisons = computed(() =>
    this.compareIds().flatMap((id) => {
      const listing = DEMO_LISTINGS.find((item) => item.id === id);
      return listing ? [listing] : [];
    }),
  );

  protected readonly watched = computed(() =>
    this.store.entries().flatMap((record) => {
      const listing = record.imported ?? DEMO_LISTINGS.find(({ id }) => id === record.listingId);
      if (!listing) return [];
      const history = new Map(
        listing.history.map((point) => [point.date, { ...point, manual: !!record.imported }]),
      );
      for (const point of record.priceNotes) history.set(point.date, { ...point, manual: true });
      return [
        {
          listing,
          record,
          history: [...history.values()].sort((a, b) => b.date.localeCompare(a.date)),
        },
      ];
    }),
  );

  protected setCondition(value: string): void {
    if (value === 'all' || value === 'new' || value === 'used') this.condition.set(value);
  }

  protected setSellerType(value: string): void {
    if (value === 'all' || value === 'dealer' || value === 'private') this.sellerType.set(value);
  }

  protected toggleComparison(id: string): void {
    this.compareIds.update((ids) =>
      ids.includes(id)
        ? ids.filter((item) => item !== id)
        : ids.length < MAX_COMPARISONS
          ? [...ids, id]
          : ids,
    );
  }
}
