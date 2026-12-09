import { isValidPhoneNumber } from 'react-phone-number-input/max';
import { z } from 'zod';

const invalidPhoneMessage = 'Vul een geldig telefoonnummer in. Gebruik voor een internationaal nummer uw eigen landcode.';

export const phoneSchema = z
  .string()
  .trim()
  .max(40, invalidPhoneMessage)
  .refine((value) => {
    if (!/^\+?[\d\s().-]+$/.test(value)) return false;

    const number = value.replace(/^00/, '+');
    return isValidPhoneNumber(number, 'NL');
  }, invalidPhoneMessage);

export const optionalPhoneSchema = z.string().trim().pipe(phoneSchema.or(z.literal(''))).optional();
