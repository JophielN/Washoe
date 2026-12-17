import { BadRequestException } from '@nestjs/common';

/** 'YYYY-MM-DD' → Date tengah malam UTC (cocok untuk kolom `date`). */
export function parseDay(value: string | undefined, label: string) {
  const date = new Date(`${value}T00:00:00Z`);
  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(value ?? '') ||
    Number.isNaN(date.getTime()) ||
    date.toISOString().slice(0, 10) !== value
  ) {
    throw new BadRequestException(`${label} belum benar`);
  }
  return date;
}

export const dayKey = (date: Date) => date.toISOString().slice(0, 10);
