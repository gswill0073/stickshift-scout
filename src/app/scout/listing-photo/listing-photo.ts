import { ChangeDetectionStrategy, Component, input, signal } from '@angular/core';

import { Listing, listingTitle } from '../listing';

@Component({
  selector: 'scout-listing-photo',
  templateUrl: './listing-photo.html',
  styleUrl: './listing-photo.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ListingPhoto {
  readonly listing = input.required<Listing>();
  protected readonly failedPhoto = signal<string | null>(null);
  protected readonly listingTitle = listingTitle;
}
