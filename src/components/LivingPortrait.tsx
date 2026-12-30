import { PORTRAIT_IMAGE_URL } from '../data/portrait'
import { PROFILE } from '../data/profile'

export default function LivingPortrait() {
  return (
    <div className="pointer-events-none absolute left-1/2 top-[56%] z-10 w-[400px] -translate-x-1/2 -translate-y-1/2 sm:w-[500px] md:w-[600px] lg:w-[clamp(620px,74vh,44vw)]">
      <img
        src={PORTRAIT_IMAGE_URL}
        alt={`Avatar de ${PROFILE.name}`}
        draggable={false}
        className="block h-auto w-full select-none object-contain"
      />
    </div>
  )
}
