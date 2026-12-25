import { listingUrl, type Listing } from '../src/app/scout/listing';

const INVENTORY_URL = 'https://api.auto.dev/listings';
const ZIP = '40241';
const DISTANCE_MILES = 150;
const PAGE_SIZE = 20;
const PAGES_PER_DOOR_COUNT = 6;
const FETCH_TIMEOUT_MS = 8_000;
const REQUEST_INTERVAL_MS = 250;

interface ProviderListing {
  vin?: string;
  createdAt?: string;
  vehicle?: {
    vin?: string;
    year?: number;
    make?: string;
    model?: string;
    trim?: string;
    doors?: number;
    transmission?: string;
    style?: string;
    type?: string;
  };
  retailListing?: {
    used?: boolean;
    price?: number;
    miles?: number | null;
    dealer?: string;
    dealerId?: string;
    vdp?: string;
    primaryImage?: string;
    city?: string;
    state?: string;
  };
}

interface ProviderPage {
  data: ProviderListing[];
  links?: { next?: string | null };
  total?: number;
}

function vehicleListing(row: ProviderListing, doors: number, day: string): Listing | null {
  const vehicle = row?.vehicle;
  const retail = row?.retailListing;
  const vin = vehicle?.vin ?? row?.vin;
  if (
    !vehicle ||
    !retail ||
    typeof vin !== 'string' ||
    !/^[A-HJ-NPR-Z0-9]{17}$/i.test(vin) ||
    vehicle.doors !== doors ||
    typeof vehicle.transmission !== 'string' ||
    !/\bmanual\b/i.test(vehicle.transmission) ||
    /automated|dual.clutch|\bdct\b/i.test(vehicle.transmission) ||
    typeof vehicle.year !== 'number' ||
    !Number.isInteger(vehicle.year) ||
    typeof vehicle.make !== 'string' ||
    !vehicle.make.trim() ||
    typeof vehicle.model !== 'string' ||
    !vehicle.model.trim() ||
    typeof retail.used !== 'boolean' ||
    typeof retail.price !== 'number' ||
    !Number.isFinite(retail.price) ||
    retail.price <= 0
  )
    return null;

  const url = typeof retail.vdp === 'string' ? listingUrl(retail.vdp) : null;
  const image = typeof retail.primaryImage === 'string' ? listingUrl(retail.primaryImage) : null;
  const photo = image?.startsWith('https://') ? { src: image, sample: false } : undefined;
  const seller =
    typeof retail.dealer === 'string' && retail.dealer.trim() ? retail.dealer.trim() : 'Dealer';
  const city = [retail.city, retail.state]
    .filter((value) => typeof value === 'string' && value.length)
    .join(', ');
  const dealerId =
    typeof retail.dealerId === 'string' && retail.dealerId ? retail.dealerId : `${seller}|${city}`;
  const vehicleId = vin.toUpperCase();
  const listedOn =
    typeof row.createdAt === 'string' && /^\d{4}-\d{2}-\d{2}T/.test(row.createdAt)
      ? row.createdAt.slice(0, 10)
      : day;

  return {
    id: `auto:${vehicleId}:${dealerId.toLowerCase()}`,
    vehicleId,
    year: vehicle.year,
    make: vehicle.make.trim(),
    model: vehicle.model.trim(),
    trim: typeof vehicle.trim === 'string' ? vehicle.trim.trim() : '',
    body: typeof vehicle.type === 'string' ? vehicle.type : '',
    condition: retail.used ? 'used' : 'new',
    mileage:
      typeof retail.miles === 'number' && Number.isFinite(retail.miles) && retail.miles >= 0
        ? retail.miles
        : null,
    seller,
    sellerType: 'dealer',
    city,
    distance: null,
    entry: 'unknown',
    listedOn,
    history: [{ date: day, amount: retail.price }],
    url: url ?? undefined,
    photo,
    seenOn: day,
  };
}

export async function fetchInventory(
  key: string,
  day: string,
  request: typeof fetch = fetch,
): Promise<{ listings: Listing[]; limited: boolean }> {
  const offers = new Map<string, Listing>();
  let limited = false;
  let nextCallAt = 0;
  for (const doors of [4, 5]) {
    for (let page = 1; page <= PAGES_PER_DOOR_COUNT; page += 1) {
      const url = new URL(INVENTORY_URL);
      url.search = new URLSearchParams({
        zip: ZIP,
        distance: String(DISTANCE_MILES),
        'vehicle.transmission': 'manual',
        'vehicle.doors': String(doors),
        limit: String(PAGE_SIZE),
        page: String(page),
        includes: 'total',
      }).toString();
      const wait = nextCallAt - Date.now();
      if (wait > 0) await new Promise((resolve) => setTimeout(resolve, wait));
      nextCallAt = Date.now() + REQUEST_INTERVAL_MS;
      const response = await request(url, {
        headers: { Authorization: `Bearer ${key}`, Accept: 'application/json' },
        signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
        redirect: 'error',
      });
      if (!response.ok) throw new Error(`Auto.dev inventory returned HTTP ${response.status}`);
      const payload = (await response.json()) as ProviderPage;
      if (!Array.isArray(payload?.data) || payload.data.length > PAGE_SIZE) {
        throw new Error('Unexpected Auto.dev inventory response');
      }
      const currentPage = payload.data.flatMap((row) => {
        const listing = vehicleListing(row, doors, day);
        return listing ? [listing] : [];
      });
      if (payload.data.length > 0 && currentPage.length === 0) {
        throw new Error(
          'Auto.dev returned listings without confirmed transmission, doors, or usable pricing',
        );
      }
      for (const listing of currentPage) {
        if (!offers.has(listing.id)) offers.set(listing.id, listing);
      }

      const hasMore =
        typeof payload.total === 'number' && payload.total >= 0
          ? payload.total > page * PAGE_SIZE
          : Boolean(payload.links?.next) ||
            (payload.links?.next === undefined && payload.data.length === PAGE_SIZE);
      if (!hasMore || payload.data.length === 0) break;
      if (page === PAGES_PER_DOOR_COUNT) limited = true;
    }
  }
  return { listings: [...offers.values()], limited };
}
