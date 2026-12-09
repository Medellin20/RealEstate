import { z } from 'zod';

const invalidPhoneMessage = 'Vul een geldig telefoonnummer in. Gebruik voor een internationaal nummer uw eigen landcode.';

export const phoneSchema = z
  .string()
  .trim()
  .max(40, invalidPhoneMessage)
  .refine((value) => {
    if (!/^\+?[\d\s().-]+$/.test(value)) return false;

    const digits = value.replace(/\D/g, '');
    const number = value.startsWith('00') ? digits.slice(2) : digits;
    return number.length >= 6 && number.length <= 15;
  }, invalidPhoneMessage);

export const optionalPhoneSchema = z.string().trim().pipe(phoneSchema.or(z.literal(''))).optional();
