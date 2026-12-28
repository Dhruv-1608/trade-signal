import { z } from 'zod';

export const ohlcvSchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Invalid date format (YYYY-MM-DD)'),
  open: z.number().positive('Open price must be positive'),
  high: z.number().positive('High price must be positive'),
  low: z.number().positive('Low price must be positive'),
  close: z.number().positive('Close price must be positive'),
  volume: z.number().nonnegative('Volume cannot be negative'),
  adjustedClose: z.number().positive().optional(),
});

export const stockDatasetSchema = z.object({
  symbol: z.string().min(1, 'Symbol is required'),
  name: z.string().min(1, 'Name is required'),
  exchange: z.string().default('NSE'),
  sector: z.string().optional(),
  dataSource: z.string().min(1, 'Data source is required'),
  downloadDate: z.string(),
  adjustmentMethodology: z.string(),
  isLive: z.boolean().optional(),
  currency: z.string().optional(),
  previousClose: z.number().positive().optional(),
  candles: z.array(ohlcvSchema).min(50, 'At least 50 historical candles required for indicator warm-up'),
});

export function validateDataset(data: unknown) {
  const result = stockDatasetSchema.safeParse(data);
  if (!result.success) {
    const errorMessages = result.error.errors.map((e: z.ZodIssue) => e.message).join(', ');
    throw new Error(`Dataset validation failed: ${errorMessages}`);
  }
  for (const candle of result.data.candles) {
    if (candle.high < candle.low) {
      throw new Error(`Invalid candle on ${candle.date}: High (${candle.high}) is less than Low (${candle.low})`);
    }
    if (candle.high < Math.max(candle.open, candle.close)) {
      throw new Error(`Invalid candle on ${candle.date}: High is less than Open or Close`);
    }
    if (candle.low > Math.min(candle.open, candle.close)) {
      throw new Error(`Invalid candle on ${candle.date}: Low is greater than Open or Close`);
    }
  }
  return result.data;
}
