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

import { InventoryData } from './inventory-data';
import { ListingCard } from './listing-card/listing-card';
import { ListingPhoto } from './listing-photo/listing-photo';
import { Condition, listingTitle } from './listing';
import { MarketPanel } from './market-panel/market-panel';
import { RecentActivity } from './recent-activity/recent-activity';
import { SearchHero } from './search-hero/search-hero';
import { askingPrice, comparablePrice, groupOffers, recentActivity } from './market-prices';
import { SavedListingDialog } from './saved-listing-dialog/saved-listing-dialog';
import { WatchlistStore } from './watchlist-store';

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

  protected readonly inventory = inject(InventoryData);
  protected readonly store = inject(WatchlistStore);
  protected readonly listingDialog = viewChild.required(SavedListingDialog);
  protected readonly term = signal('');
  protected readonly condition = signal<'all' | Condition>('all');
  protected readonly sellerType = signal<'all' | 'dealer' | 'private'>('all');
  protected readonly confirmedOnly = signal(false);
  protected readonly compareIds = signal<readonly string[]>([]);
  protected readonly maxComparisons = MAX_COMPARISONS;
  private readonly listings = this.inventory.listings;
  private readonly byId = new Map(this.listings.map((listing) => [listing.id, listing]));
  private readonly benchmarks = new Map(
    this.listings.map((listing) => [listing.id, comparablePrice(listing, this.listings)]),
  );
  protected readonly listingTitle = listingTitle;
  protected readonly askingPrice = askingPrice;
  protected readonly benchmark = (id: string) => this.benchmarks.get(id) ?? null;
  protected readonly activity = recentActivity(
    this.listings,
    this.inventory.activityFrom,
    this.inventory.activityThrough,
  );
  protected readonly dropCount = this.activity.filter((item) => item.drop > 0).length;
  protected readonly vehicleCount = new Set(this.listings.map((listing) => listing.vehicleId)).size;

  protected readonly matches = computed(() => {
    const term = this.term().trim().toLowerCase();
    const condition = this.condition();
    const sellerType = this.sellerType();
    const confirmed = this.confirmedOnly();
    return groupOffers(
      this.listings.filter((listing) => {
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
      const listing = this.byId.get(id);
      return listing ? [listing] : [];
    }),
  );

  protected readonly watched = computed(() =>
    this.store.entries().flatMap((record) => {
      const listing =
        record.imported ??
        this.byId.get(record.listingId) ??
        (this.inventory.capturedAt ? record.lastSeen : undefined);
      if (!listing) return [];
      const history = new Map(
        [...(record.lastSeen?.history ?? []), ...listing.history].map((point) => [
          point.date,
          { ...point, manual: !!record.imported },
        ]),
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

  constructor() {
    if (this.inventory.capturedAt) this.store.updateSaved(this.byId);
  }

  protected watchListing(id: string): void {
    const listing = this.byId.get(id);
    this.store.toggle(id, listing?.seenOn ? listing : undefined);
  }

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
