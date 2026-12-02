import type {
  CaratBand,
  Finish,
  Halo,
  MetalAlloy,
  MetalColor,
  ProngStyle,
  SettingStyle,
  ShankStyle,
  ShankWidth,
  StoneShape,
  StoneType,
} from './schema';

/**
 * The single manifest behind every option card in the wizard, every thumbnail
 * prompt, and every fragment of the render prompt. Nothing about an option is
 * defined anywhere else.
 */

export type StepId =
  | 'shape'
  | 'stone-type'
  | 'carat'
  | 'setting'
  | 'prong-style'
  | 'halo'
  | 'shank'
  | 'shank-width'
  | 'metal'
  | 'finish'
  | 'contact'
  | 'result';

export interface OptionEntry<TId extends string = string> {
  id: TId;
  label: string;
  /** One line, plain language, shown under the label on the card. */
  description: string;
  /** Composed into the render prompt. May contain {prongStyle} or {width} tokens. */
  promptFragment: string;
  /** What the thumbnail should depict, used by scripts/ringbuilder-thumbnail-prompts.ts. */
  thumbnailSubject: string;
}

/** Public path of an option thumbnail. Missing files fall back to an inline SVG tile. */
export function thumbnailPath(step: StepId, optionId: string): string {
  return `/ringbuilder/options/${step}/${optionId}.webp`;
}

export const STONE_SHAPES: OptionEntry<StoneShape>[] = [
  {
    id: 'round',
    label: 'Round',
    description: 'The classic brilliant cut — the most light return of any shape',
    promptFragment: 'round brilliant',
    thumbnailSubject: 'a loose round brilliant cut diamond viewed from directly above',
  },
  {
    id: 'oval',
    label: 'Oval',
    description: 'Elongated brilliant that makes the finger look longer',
    promptFragment: 'oval brilliant',
    thumbnailSubject: 'a loose oval cut diamond viewed from directly above, long axis vertical',
  },
  {
    id: 'cushion',
    label: 'Cushion',
    description: 'Soft square with rounded corners and a warm, antique glow',
    promptFragment: 'cushion',
    thumbnailSubject: 'a loose cushion cut diamond with rounded corners viewed from directly above',
  },
  {
    id: 'princess',
    label: 'Princess',
    description: 'Sharp square corners with brilliant faceting — modern and crisp',
    promptFragment: 'princess',
    thumbnailSubject: 'a loose princess cut square diamond with sharp corners viewed from directly above',
  },
  {
    id: 'emerald',
    label: 'Emerald',
    description: 'Long step cut with clean lines and a hall-of-mirrors flash',
    promptFragment: 'emerald',
    thumbnailSubject:
      'a loose emerald cut rectangular step-cut diamond viewed from directly above, long axis vertical',
  },
  {
    id: 'pear',
    label: 'Pear',
    description: 'Round at one end, pointed at the other — soft and distinctive',
    promptFragment: 'pear',
    thumbnailSubject: 'a loose pear cut diamond viewed from directly above, point facing up',
  },
  {
    id: 'marquise',
    label: 'Marquise',
    description: 'Pointed at both ends, the largest look for its weight',
    promptFragment: 'marquise',
    thumbnailSubject: 'a loose marquise cut diamond viewed from directly above, points top and bottom',
  },
  {
    id: 'radiant',
    label: 'Radiant',
    description: 'Cropped corners with brilliant faceting — the sparkle of a round in a rectangle',
    promptFragment: 'radiant',
    thumbnailSubject: 'a loose radiant cut rectangular diamond with cropped corners viewed from directly above',
  },
  {
    id: 'asscher',
    label: 'Asscher',
    description: 'Square step cut with deep, concentric geometry',
    promptFragment: 'asscher',
    thumbnailSubject: 'a loose asscher cut square step-cut diamond viewed from directly above',
  },
  {
    id: 'heart',
    label: 'Heart',
    description: 'A brilliant cut shaped as a heart, with a defined cleft',
    promptFragment: 'heart',
    thumbnailSubject: 'a loose heart shaped diamond viewed from directly above',
  },
];

export const STONE_TYPES: OptionEntry<StoneType>[] = [
  {
    id: 'natural_diamond',
    label: 'Natural diamond',
    description: 'Mined, certified, and the traditional choice',
    promptFragment: 'colourless natural diamond',
    thumbnailSubject: 'a colourless natural diamond',
  },
  {
    id: 'lab_diamond',
    label: 'Lab-grown diamond',
    description: 'Chemically identical to mined, at a lower price for the same size',
    promptFragment: 'colourless lab-grown diamond',
    thumbnailSubject: 'a colourless lab-grown diamond',
  },
  {
    id: 'moissanite',
    label: 'Moissanite',
    description: 'Bright and hard-wearing, with more fire than a diamond',
    promptFragment: 'near-colourless moissanite with high fire',
    thumbnailSubject: 'a near-colourless moissanite gemstone with visible rainbow fire',
  },
  {
    id: 'blue_sapphire',
    label: 'Blue sapphire',
    description: 'Deep royal blue, second only to diamond in hardness',
    promptFragment: 'deep royal blue sapphire',
    thumbnailSubject: 'a deep royal blue sapphire gemstone',
  },
  {
    id: 'ruby',
    label: 'Ruby',
    description: 'Rich red, the traditional stone of devotion',
    promptFragment: 'rich pigeon-blood red ruby',
    thumbnailSubject: 'a rich red ruby gemstone',
  },
  {
    id: 'green_emerald',
    label: 'Emerald',
    description: 'Vivid green with the soft inclusions natural to the stone',
    promptFragment: 'vivid green emerald gemstone',
    thumbnailSubject: 'a vivid green emerald gemstone',
  },
];

export interface CaratEntry extends OptionEntry<CaratBand> {
  carats: number;
}

export const CARAT_BANDS: CaratEntry[] = [
  {
    id: '0_50',
    carats: 0.5,
    label: '0.50 ct',
    description: 'Delicate and easy to wear every day',
    promptFragment: '0.50',
    thumbnailSubject: '0.50 carat',
  },
  {
    id: '0_75',
    carats: 0.75,
    label: '0.75 ct',
    description: 'A step up in presence, still understated',
    promptFragment: '0.75',
    thumbnailSubject: '0.75 carat',
  },
  {
    id: '1_00',
    carats: 1,
    label: '1.00 ct',
    description: 'The most requested size — reads clearly across a room',
    promptFragment: '1.00',
    thumbnailSubject: '1.00 carat',
  },
  {
    id: '1_50',
    carats: 1.5,
    label: '1.50 ct',
    description: 'Noticeably larger while staying in proportion',
    promptFragment: '1.50',
    thumbnailSubject: '1.50 carat',
  },
  {
    id: '2_00',
    carats: 2,
    label: '2.00 ct',
    description: 'A statement stone with real width across the finger',
    promptFragment: '2.00',
    thumbnailSubject: '2.00 carat',
  },
  {
    id: '3_00',
    carats: 3,
    label: '3.00 ct',
    description: 'Full coverage of the finger — the boldest of the six',
    promptFragment: '3.00',
    thumbnailSubject: '3.00 carat',
  },
];

export const SETTINGS: OptionEntry<SettingStyle>[] = [
  {
    id: 'prong_4',
    label: '4-prong',
    description: 'Four slim claws hold the stone and let the most light in',
    promptFragment: 'secured by four {prongStyle} prongs',
    thumbnailSubject: 'a four-prong solitaire head holding a round diamond, seen at a three-quarter angle',
  },
  {
    id: 'prong_6',
    label: '6-prong',
    description: 'Six claws — more secure, and rounds the outline of the stone',
    promptFragment: 'secured by six {prongStyle} prongs',
    thumbnailSubject: 'a six-prong solitaire head holding a round diamond, seen at a three-quarter angle',
  },
  {
    id: 'bezel',
    label: 'Bezel',
    description: 'Metal rim wraps the stone fully — the most secure, most modern look',
    promptFragment: 'fully enclosed in a smooth continuous bezel rim of metal',
    thumbnailSubject: 'a full bezel setting where a smooth metal rim wraps the entire edge of a round diamond',
  },
  {
    id: 'half_bezel',
    label: 'Half-bezel',
    description: 'Metal on two sides, open on the others — secure but lighter',
    promptFragment: 'held in a half bezel that wraps two opposing sides of the stone and leaves the others open',
    thumbnailSubject: 'a half bezel setting with metal wrapping two sides of a round diamond',
  },
  {
    id: 'cathedral',
    label: 'Cathedral',
    description: 'Arches sweep up from the band to lift the stone',
    promptFragment: 'raised on cathedral arches sweeping up from the band into {prongStyle} prongs',
    thumbnailSubject: 'a cathedral setting with arched shoulders rising to hold a round diamond',
  },
  {
    id: 'basket',
    label: 'Basket',
    description: 'An open cage under the stone that sits lower on the finger',
    promptFragment: 'seated in an open woven basket head with {prongStyle} prongs',
    thumbnailSubject: 'an open basket setting head holding a round diamond, seen at a three-quarter angle',
  },
  {
    id: 'tension',
    label: 'Tension',
    description: 'The band alone grips the stone, so it appears to float',
    promptFragment: 'suspended between the two ends of the band by tension alone, with no prongs',
    thumbnailSubject: 'a tension setting where a round diamond appears suspended between two open ends of the band',
  },
  {
    id: 'vintage_filigree',
    label: 'Vintage filigree',
    description: 'Fine scrollwork and milgrain beading under the stone',
    promptFragment: 'set in a vintage filigree gallery with fine scrollwork and milgrain beading, and {prongStyle} prongs',
    thumbnailSubject: 'a vintage filigree setting with scrollwork and milgrain detail holding a round diamond',
  },
];

export const PRONG_STYLES: OptionEntry<ProngStyle>[] = [
  {
    id: 'claw',
    label: 'Claw',
    description: 'Tapered to a point over the stone',
    promptFragment: 'pointed claw',
    thumbnailSubject: 'a close macro of pointed claw prongs gripping the edge of a diamond',
  },
  {
    id: 'rounded',
    label: 'Rounded',
    description: 'Softly domed tips — the everyday standard',
    promptFragment: 'rounded',
    thumbnailSubject: 'a close macro of rounded dome-tipped prongs gripping the edge of a diamond',
  },
  {
    id: 'flat',
    label: 'Flat',
    description: 'Squared-off tips for a crisp, geometric line',
    promptFragment: 'flat tab',
    thumbnailSubject: 'a close macro of flat squared-off tab prongs gripping the edge of a diamond',
  },
  {
    id: 'v_tip',
    label: 'V-tip',
    description: 'A V that shields the point of a pear or marquise',
    promptFragment: 'V-tip',
    thumbnailSubject: 'a close macro of a V-tip prong protecting the point of a pear cut diamond',
  },
  {
    id: 'double_claw',
    label: 'Double claw',
    description: 'Two fine claws at each position, for an antique look',
    promptFragment: 'double claw',
    thumbnailSubject: 'a close macro of paired double claw prongs gripping the edge of a diamond',
  },
];

export const HALOS: OptionEntry<Halo>[] = [
  {
    id: 'none',
    label: 'None',
    description: 'The stone stands on its own',
    promptFragment: 'no halo',
    thumbnailSubject: 'a solitaire diamond ring head with no surrounding accent stones',
  },
  {
    id: 'single',
    label: 'Single halo',
    description: 'One ring of small stones makes the centre look larger',
    promptFragment: 'a single halo of pavé-set round accent stones encircling the centre stone',
    thumbnailSubject: 'a single halo of small pavé diamonds encircling a round centre diamond, seen from above',
  },
  {
    id: 'double',
    label: 'Double halo',
    description: 'Two rings of small stones for maximum spread',
    promptFragment: 'a double halo of two concentric rows of pavé-set accent stones',
    thumbnailSubject: 'a double halo of two concentric rows of small pavé diamonds around a round centre diamond',
  },
  {
    id: 'hidden',
    label: 'Hidden halo',
    description: 'Accent stones tucked under the centre, seen only from the side',
    promptFragment: 'a hidden halo of accent stones set beneath the centre stone, visible only in profile',
    thumbnailSubject:
      'a hidden halo of small diamonds set under the centre stone, photographed from the side so the halo is visible',
  },
];

export const SHANKS: OptionEntry<ShankStyle>[] = [
  {
    id: 'plain',
    label: 'Plain',
    description: 'A clean unbroken band — nothing competes with the stone',
    promptFragment: 'a plain {width} band with no accent stones',
    thumbnailSubject: 'a plain smooth metal ring band with no stones',
  },
  {
    id: 'pave',
    label: 'Pavé',
    description: 'Small stones set along the top of the band',
    promptFragment: 'a {width} band pavé-set with round accent stones along the top',
    thumbnailSubject: 'a ring band pavé set with a single row of small round diamonds along the top',
  },
  {
    id: 'micro_pave',
    label: 'Micro-pavé',
    description: 'Very fine stones for a continuous line of light',
    promptFragment: 'a {width} band micro-pavé set with very small closely spaced accent stones',
    thumbnailSubject: 'a ring band micro-pavé set with very small tightly packed diamonds',
  },
  {
    id: 'channel',
    label: 'Channel-set',
    description: 'Stones sunk between two metal walls, flush and snag-free',
    promptFragment: 'a {width} band with square accent stones channel-set flush between two metal walls',
    thumbnailSubject: 'a ring band with square diamonds channel set flush between two metal walls',
  },
  {
    id: 'twisted',
    label: 'Twisted',
    description: 'Two strands wound around each other',
    promptFragment: 'a {width} twisted rope band of two intertwined strands',
    thumbnailSubject: 'a ring band of two metal strands twisted around each other like rope',
  },
  {
    id: 'split',
    label: 'Split shank',
    description: 'The band divides in two as it reaches the stone',
    promptFragment: 'a {width} split shank that divides into two strands as it meets the head',
    thumbnailSubject: 'a ring band that splits into two strands as it approaches the setting',
  },
  {
    id: 'knife_edge',
    label: 'Knife-edge',
    description: 'A sharp central ridge that catches light along the band',
    promptFragment: 'a {width} knife-edge band with a sharp central ridge running its length',
    thumbnailSubject: 'a ring band with a sharp knife-edge ridge running along its centre',
  },
  {
    id: 'three_stone',
    label: 'Three-stone',
    description: 'A tapered stone on each side of the centre',
    promptFragment:
      'a {width} band carrying one tapered baguette accent stone on each side of the centre stone',
    thumbnailSubject: 'a three stone ring band with a tapered baguette diamond on each side of the centre stone',
  },
];

export const SHANK_WIDTHS: OptionEntry<ShankWidth>[] = [
  {
    id: 'thin',
    label: 'Thin',
    description: 'Around 1.6 mm — delicate on the finger',
    promptFragment: 'slim',
    thumbnailSubject: 'a very slim 1.6mm wide plain metal ring band',
  },
  {
    id: 'standard',
    label: 'Standard',
    description: 'Around 2.0 mm — the usual proportion',
    promptFragment: 'classic-width',
    thumbnailSubject: 'a standard 2mm wide plain metal ring band',
  },
  {
    id: 'bold',
    label: 'Bold',
    description: 'Around 2.8 mm — substantial and squared',
    promptFragment: 'broad',
    thumbnailSubject: 'a broad 2.8mm wide plain metal ring band',
  },
];

export interface MetalEntry {
  alloy: MetalAlloy;
  color: MetalColor;
  id: string;
  label: string;
  description: string;
  promptFragment: string;
  /** Rendered as a swatch tile rather than a photographic thumbnail. */
  swatch: { base: string; highlight: string };
}

const GOLD_SWATCHES: Record<MetalColor, { base: string; highlight: string }> = {
  yellow: { base: '#C9A227', highlight: '#EAD08A' },
  white: { base: '#C9C9CE', highlight: '#EFEFF2' },
  rose: { base: '#C08A6E', highlight: '#E7B79E' },
};

const ALLOY_LABEL: Record<MetalAlloy, string> = {
  gold_14k: '14k gold',
  gold_18k: '18k gold',
  gold_22k: '22k gold',
  platinum: 'Platinum',
};

const COLOR_LABEL: Record<MetalColor, string> = {
  yellow: 'Yellow',
  white: 'White',
  rose: 'Rose',
};

const ALLOY_NOTE: Record<MetalAlloy, string> = {
  gold_14k: 'Hardest of the golds, best for daily wear',
  gold_18k: 'Richer colour, the international standard for fine jewellery',
  gold_22k: 'Deepest colour, softer — favoured across India and the Gulf',
  platinum: 'Naturally white, dense, and never needs re-plating',
};

export const METALS: MetalEntry[] = [
  ...(['gold_14k', 'gold_18k', 'gold_22k'] as const).flatMap((alloy) =>
    (['yellow', 'white', 'rose'] as const).map((color) => ({
      alloy,
      color,
      id: `${alloy}__${color}`,
      label: `${COLOR_LABEL[color]} ${ALLOY_LABEL[alloy]}`,
      description: ALLOY_NOTE[alloy],
      promptFragment: `${color} ${ALLOY_LABEL[alloy].toLowerCase()}`,
      swatch: GOLD_SWATCHES[color],
    }))
  ),
  {
    alloy: 'platinum',
    color: 'white',
    id: 'platinum__white',
    label: 'Platinum',
    description: ALLOY_NOTE.platinum,
    promptFragment: 'platinum',
    swatch: { base: '#B9BCC2', highlight: '#E4E6EA' },
  },
];

export const FINISHES: OptionEntry<Finish>[] = [
  {
    id: 'polished',
    label: 'Polished',
    description: 'Mirror bright — the standard finish',
    promptFragment: 'high polished mirror',
    thumbnailSubject: 'a mirror-polished metal ring band surface',
  },
  {
    id: 'matte',
    label: 'Matte',
    description: 'Soft and non-reflective',
    promptFragment: 'matte',
    thumbnailSubject: 'a matte non-reflective metal ring band surface',
  },
  {
    id: 'brushed',
    label: 'Brushed',
    description: 'Fine parallel lines with a satin sheen',
    promptFragment: 'brushed satin',
    thumbnailSubject: 'a brushed satin metal ring band surface with fine parallel grain lines',
  },
  {
    id: 'hammered',
    label: 'Hammered',
    description: 'Dimpled by hand, so light scatters across the band',
    promptFragment: 'hand-hammered dimpled',
    thumbnailSubject: 'a hand-hammered dimpled metal ring band surface',
  },
];

/** Display strings used by the summary, the share page, and the admin table. */
export const DISPLAY = {
  shape: Object.fromEntries(STONE_SHAPES.map((o) => [o.id, o.label])) as Record<StoneShape, string>,
  stoneType: Object.fromEntries(STONE_TYPES.map((o) => [o.id, o.label])) as Record<StoneType, string>,
  carat: Object.fromEntries(CARAT_BANDS.map((o) => [o.id, o.label])) as Record<CaratBand, string>,
  setting: Object.fromEntries(SETTINGS.map((o) => [o.id, o.label])) as Record<SettingStyle, string>,
  prongStyle: Object.fromEntries(PRONG_STYLES.map((o) => [o.id, o.label])) as Record<ProngStyle, string>,
  halo: Object.fromEntries(HALOS.map((o) => [o.id, o.label])) as Record<Halo, string>,
  shank: Object.fromEntries(SHANKS.map((o) => [o.id, o.label])) as Record<ShankStyle, string>,
  shankWidth: Object.fromEntries(SHANK_WIDTHS.map((o) => [o.id, o.label])) as Record<ShankWidth, string>,
  alloy: ALLOY_LABEL,
  metalColor: COLOR_LABEL,
  finish: Object.fromEntries(FINISHES.map((o) => [o.id, o.label])) as Record<Finish, string>,
};
