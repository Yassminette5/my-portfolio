import FadeIn from './FadeIn'
import ContactButton from './ContactButton'
import LivingPortrait from './LivingPortrait'
import { PROFILE } from '../data/profile'

export default function HeroSection() {
  return (
    <section
      id="top"
      className="relative flex h-[100svh] min-h-[540px] flex-col"
      style={{ overflowX: 'clip' }}
    >
      <div className="relative z-0 flex flex-1 flex-col px-2.5 md:px-10">
        <FadeIn as="nav" delay={0} y={-20} className="w-full px-6 pt-6 md:px-10 md:pt-8">
          <div className="flex w-full items-center justify-between gap-4">
            {PROFILE.nav.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="text-xs font-medium uppercase tracking-[0.05em] text-[#D7E2EA] transition-opacity duration-200 hover:opacity-70 sm:text-base md:text-[1.4rem]"
              >
                {item.label}
              </a>
            ))}
          </div>
        </FadeIn>

        <FadeIn delay={0.15} y={40} className="mt-8 overflow-hidden sm:mt-10 md:mt-12 lg:mt-14">
          <h1 className="hero-heading w-full whitespace-nowrap text-center text-[11.5vw] font-black uppercase leading-[0.88] tracking-[-0.02em] sm:text-[12vw] md:text-[11vw] lg:text-[11.8vw]">
            {PROFILE.heroTitle}
          </h1>
        </FadeIn>

        <div className="flex-1" />

        <div className="relative z-20 flex items-end justify-between gap-4 px-4 pb-7 sm:px-6 sm:pb-8 md:px-10 md:pb-10">
          <FadeIn delay={0.35} y={20}>
            <p
              className="max-w-[180px] font-light uppercase leading-[1.4] tracking-[0.05em] text-[#D7E2EA] sm:max-w-[240px] md:max-w-[280px]"
              style={{ fontSize: 'clamp(0.75rem, 1.3vw, 1.25rem)' }}
            >
              {PROFILE.tagline}
            </p>
          </FadeIn>
          <FadeIn delay={0.5} y={20}>
            <ContactButton label={PROFILE.contact.ctaLabel} href="#contact" />
          </FadeIn>
        </div>
      </div>

      <LivingPortrait />
    </section>
  )
}
