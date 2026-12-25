import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  inject,
  Injector,
  signal,
  viewChild,
} from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';

import {
  Condition,
  Listing,
  listingTitle,
  listingUrl,
  localDateStamp,
  SellerType,
} from '../listing';
import { MAX_PRICE, WatchlistStore } from '../watchlist-store';

const YEAR_MAX = new Date().getFullYear() + 2;
const requiredName = [Validators.required, Validators.pattern(/\S/), Validators.maxLength(60)];
const priceLimits = [Validators.min(0.01), Validators.max(MAX_PRICE)];

@Component({
  selector: 'scout-saved-listing-dialog',
  imports: [ReactiveFormsModule],
  templateUrl: './saved-listing-dialog.html',
  styleUrl: './saved-listing-dialog.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SavedListingDialog {
  private readonly fb = inject(FormBuilder).nonNullable;
  private readonly store = inject(WatchlistStore);
  private readonly injector = inject(Injector);
  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');
  private readonly editedListing = signal<Listing | null>(null);

  protected readonly maxPrice = MAX_PRICE;
  protected readonly maxYear = YEAR_MAX;
  protected readonly editedListingTitle = () => {
    const listing = this.editedListing();
    return listing ? listingTitle(listing) : '';
  };
  protected readonly message = signal('');
  protected readonly addForm = this.fb.group({
    url: ['', [Validators.required, Validators.maxLength(2048)]],
    photoUrl: ['', Validators.maxLength(2048)],
    year: this.fb.control<number | null>(null, [
      Validators.required,
      Validators.min(1900),
      Validators.max(YEAR_MAX),
    ]),
    make: ['', requiredName],
    model: ['', requiredName],
    trim: ['', Validators.maxLength(60)],
    asking: this.fb.control<number | null>(null, [Validators.required, ...priceLimits]),
    mileage: this.fb.control<number | null>(null, [Validators.min(0), Validators.max(999_999)]),
    condition: this.fb.control<Condition>('used'),
    sellerType: this.fb.control<SellerType>('private'),
    verified: false,
  });
  protected readonly editForm = this.fb.group({
    asking: this.fb.control<number | null>(null, priceLimits),
    quote: this.fb.control<number | null>(null, priceLimits),
  });

  openAdd(): void {
    this.editedListing.set(null);
    this.addForm.reset();
    this.open();
  }

  openEdit(listing: Listing, quote: number | null): void {
    this.editedListing.set(listing);
    this.editForm.reset({ asking: null, quote });
    this.open();
  }

  protected close(): void {
    this.dialog().nativeElement.close();
  }

  protected saveListing(): void {
    const {
      url,
      photoUrl,
      year,
      make,
      model,
      trim,
      asking,
      mileage,
      condition,
      sellerType,
      verified,
    } = this.addForm.getRawValue();
    const href = listingUrl(url.trim());
    if (
      this.addForm.invalid ||
      year === null ||
      !Number.isInteger(year) ||
      asking === null ||
      (mileage !== null && !Number.isInteger(mileage))
    ) {
      this.message.set(
        'Enter a valid link, model year, make, model, and asking price. Use whole numbers for year and mileage.',
      );
      return;
    }
    if (!href) {
      this.message.set('Enter a listing link beginning with https:// or http://.');
      return;
    }
    const photo = photoUrl.trim() ? listingUrl(photoUrl.trim()) : null;
    if (photoUrl.trim() && !photo) {
      this.message.set('Enter a photo link beginning with https:// or http://, or leave it empty.');
      return;
    }
    const id =
      globalThis.crypto.randomUUID?.() ??
      `manual-${Date.now()}-${Math.random().toString(36).slice(2)}`;
    const date = localDateStamp();
    const saved = this.store.addImported({
      id,
      vehicleId: id,
      year,
      make: make.trim(),
      model: model.trim(),
      trim: trim.trim(),
      body: '',
      condition,
      mileage,
      seller: new URL(href).hostname,
      sellerType,
      city: '',
      distance: null,
      entry: verified ? 'confirmed' : 'unknown',
      listedOn: date,
      history: [{ date, amount: asking }],
      url: href,
      photo: photo ? { src: photo, sample: false } : undefined,
    });
    if (saved) this.close();
    else this.message.set('This link is already saved in your watchlist.');
  }

  protected savePrices(): void {
    const listing = this.editedListing();
    if (!listing) return;
    if (this.editForm.invalid) {
      this.message.set('Enter an amount between $0.01 and $1,000,000, or leave the field empty.');
      return;
    }
    const { asking, quote } = this.editForm.getRawValue();
    this.store.record(listing.id, asking, quote);
    this.close();
  }

  private open(): void {
    this.message.set('');
    afterNextRender(
      () => {
        const dialog = this.dialog().nativeElement;
        if (!dialog.open) dialog.showModal();
      },
      { injector: this.injector },
    );
  }
}
