import { DISPLAY } from './config/options';
import type { RingConfig } from './config/schema';

export interface SummaryRow {
  label: string;
  value: string;
}

/** Metal reads as one line: "Yellow 18k gold" or simply "Platinum". */
export function metalLabel(config: RingConfig): string {
  if (config.metal.alloy === 'platinum') return DISPLAY.alloy.platinum;
  return `${DISPLAY.metalColor[config.metal.color]} ${DISPLAY.alloy[config.metal.alloy]}`;
}

/** The spec list shown on the result page, the share page, and the admin drawer. */
export function configSummary(config: RingConfig): SummaryRow[] {
  const rows: SummaryRow[] = [
    { label: 'Shape', value: DISPLAY.shape[config.stone.shape] },
    { label: 'Stone', value: DISPLAY.stoneType[config.stone.type] },
    { label: 'Carat', value: DISPLAY.carat[config.stone.caratBand] },
    {
      label: 'Setting',
      value:
        config.setting.style === 'bezel' ||
        config.setting.style === 'half_bezel' ||
        config.setting.style === 'tension'
          ? DISPLAY.setting[config.setting.style]
          : `${DISPLAY.setting[config.setting.style]} · ${DISPLAY.prongStyle[config.setting.prongStyle]}`,
    },
    { label: 'Halo', value: DISPLAY.halo[config.halo] },
    {
      label: 'Shank',
      value: `${DISPLAY.shank[config.shank.style]} · ${DISPLAY.shankWidth[config.shank.widthBand]}`,
    },
    { label: 'Metal', value: metalLabel(config) },
    { label: 'Finish', value: DISPLAY.finish[config.finish] },
  ];

  if (config.engraving) {
    rows.push({ label: 'Engraving', value: `“${config.engraving}”` });
  }

  return rows;
}

/** One-line summary for the leads table and share-link previews. */
export function configOneLine(config: RingConfig): string {
  const halo = config.halo === 'none' ? '' : `, ${DISPLAY.halo[config.halo].toLowerCase()}`;
  return (
    `${DISPLAY.carat[config.stone.caratBand]} ${DISPLAY.shape[config.stone.shape].toLowerCase()} ` +
    `${DISPLAY.stoneType[config.stone.type].toLowerCase()} in ${metalLabel(config).toLowerCase()}, ` +
    `${DISPLAY.setting[config.setting.style].toLowerCase()} setting${halo}, ` +
    `${DISPLAY.shank[config.shank.style].toLowerCase()} band`
  );
}
