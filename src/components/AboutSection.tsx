import FadeIn from './FadeIn'
import AnimatedText from './AnimatedText'
import ContactButton from './ContactButton'
import { ABOUT_DECORS } from '../data/portrait'
import { PROFILE } from '../data/profile'

export default function AboutSection() {
  return (
    <section
      id="about"
      className="relative flex min-h-[100svh] flex-col items-center justify-center px-5 py-20 sm:px-8 md:px-10"
      style={{ overflowX: 'clip' }}
    >
      {ABOUT_DECORS.map((decor) => (
        <FadeIn
          key={decor.alt}
          delay={decor.delay}
          x={decor.x}
          y={0}
          duration={0.9}
          className={`pointer-events-none absolute z-0 ${decor.className}`}
        >
          <img src={decor.src} alt={decor.alt} className="h-auto w-full" loading="lazy" />
        </FadeIn>
      ))}

      <div className="relative z-10 flex w-full max-w-4xl flex-col items-center gap-16 sm:gap-20 md:gap-24">
        <div className="flex w-full flex-col items-center gap-10 sm:gap-14 md:gap-16">
          <FadeIn delay={0} y={40}>
            <h2
              className="hero-heading w-full text-center font-black uppercase leading-[0.85] tracking-[-0.02em]"
              style={{ fontSize: 'clamp(3rem, 12vw, 160px)' }}
            >
              {PROFILE.about.heading}
            </h2>
          </FadeIn>

          <AnimatedText
            text={PROFILE.about.text}
            className="max-w-[560px] text-center font-medium leading-[1.7] text-[#D7E2EA]"
            style={{ fontSize: 'clamp(1rem, 2vw, 1.35rem)' }}
          />
        </div>

        <FadeIn delay={0.3} y={20}>
          <ContactButton label={PROFILE.contact.ctaLabel} href="#contact" />
        </FadeIn>
      </div>
    </section>
  )
}
