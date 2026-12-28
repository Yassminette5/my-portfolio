/**
 * Living Portrait image set — Yassmine's custom pixel-locked avatar PNGs.
 * Every image shares the exact same alpha mask so blinking, gaze tracking,
 * and winking transition with zero edge shimmer.
 */
export const PORTRAIT_FALLBACK_URL = './avatar/center.png'
export const PORTRAIT_EYE_PLATE_URL = './avatar/eye-plate.png'
export const PORTRAIT_EYE_MASK_URL = './avatar/eye-mask.png'

// Eye expressions only — gaze directions are animated smoothly by the iris rig
// in LivingPortrait (eye-plate.png + eye-mask.png + the iris in center.png).
export const PORTRAIT_IMAGES: Record<string, string> = {
  rest: './avatar/center.png',
  half: './avatar/half.png',
  closed: './avatar/closed.png',
  winkl: './avatar/winkl.png',
  winkr: './avatar/winkr.png',
}

export const ABOUT_DECORS = [
  {
    src: 'https://shrug-person-78902957.figma.site/_components/v2/ebb2b8f25d8e24d5f0a5ca8af4c950de81aa2fd7/moon_icon.11395d36.png',
    alt: 'Moon icon',
    className: 'left-[1%] top-[4%] w-[120px] sm:left-[2%] sm:w-[160px] md:left-[4%] md:w-[210px]',
    x: -80,
    delay: 0.1,
  },
  {
    src: 'https://shrug-person-78902957.figma.site/_components/v2/ebb2b8f25d8e24d5f0a5ca8af4c950de81aa2fd7/p59_1.4659672e.png',
    alt: '3D object',
    className: 'bottom-[8%] left-[3%] w-[100px] sm:left-[6%] sm:w-[140px] md:left-[10%] md:w-[180px]',
    x: -80,
    delay: 0.25,
  },
  {
    src: 'https://shrug-person-78902957.figma.site/_components/v2/ebb2b8f25d8e24d5f0a5ca8af4c950de81aa2fd7/lego_icon-1.703bb594.png',
    alt: 'Lego icon',
    className: 'right-[1%] top-[4%] w-[120px] sm:right-[2%] sm:w-[160px] md:right-[4%] md:w-[210px]',
    x: 80,
    delay: 0.15,
  },
  {
    src: 'https://shrug-person-78902957.figma.site/_components/v2/ebb2b8f25d8e24d5f0a5ca8af4c950de81aa2fd7/Group_134-1.2e04f3ce.png',
    alt: '3D group',
    className: 'bottom-[8%] right-[3%] w-[130px] sm:right-[6%] sm:w-[170px] md:right-[10%] md:w-[220px]',
    x: 80,
    delay: 0.3,
  },
]
