import { OfferType } from '../core/models';

type Query = Record<string, string | undefined>;

export function bookingParams(type: OfferType, q: Query): Record<string, string> {
  const out: Record<string, string | undefined> = {};
  switch (type) {
    case 'CAR':
      out['startDate'] = q['pickupAt']?.slice(0, 10);
      out['startTime'] = q['pickupAt']?.slice(11, 16);
      out['endDate'] = q['dropoffAt']?.slice(0, 10);
      out['endTime'] = q['dropoffAt']?.slice(11, 16);
      out['pickupCode'] = q['location'];
      out['returnCode'] = q['returnLocation'];
      break;
    case 'HOTEL':
      out['startDate'] = q['checkIn'];
      out['endDate'] = q['checkOut'];
      out['guests'] = String((Number(q['adults']) || 2) + (Number(q['children']) || 0));
      out['rooms'] = q['rooms'];
      break;
    case 'RENTAL':
      out['startDate'] = q['checkIn'];
      out['endDate'] = q['checkOut'];
      out['guests'] = q['guests'];
      break;
    case 'ACTIVITY':
      out['startDate'] = q['date'];
      out['guests'] = q['participants'];
      break;
  }
  return Object.fromEntries(Object.entries(out).filter(([, v]) => v !== undefined && v !== '')) as Record<string, string>;
}
