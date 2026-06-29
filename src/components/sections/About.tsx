import Button from "@/components/ui/Button";
import { site } from "@/lib/site";

export default function About() {
  return (
    <section id="about" className="scroll-mt-24 bg-cloud py-20 sm:py-24">
      <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-2 lg:px-8">
        <div className="order-2 lg:order-1">
          <p className="font-display text-sm font-semibold uppercase tracking-[0.2em] text-teal-600">
            About Us
          </p>
          <h2 className="font-display mt-3 text-3xl font-extrabold uppercase leading-tight text-navy-900 sm:text-4xl">
            A higher standard
            <br className="hidden sm:block" /> of clean
          </h2>

          <p className="mt-6 leading-relaxed text-navy-900/70">
            At {site.name.replace(" Car Wash & Detailing", " Mobile Car Wash")},
            we&rsquo;re passionate about cars and perfection. Our mission is
            simple — to deliver a luxury car wash experience at your doorstep.
          </p>
          <p className="mt-4 leading-relaxed text-navy-900/70">
            We use the best products, techniques, and attention to detail to
            make your vehicle look its absolute best, every single time.
          </p>

          <div className="mt-8">
            <Button href="#services" variant="light">
              Learn More
            </Button>
          </div>
        </div>

        {/* Detail imagery */}
        <div className="order-1 lg:order-2">
          <div className="relative aspect-video overflow-hidden rounded-2xl shadow-2xl shadow-black/30 ring-1 ring-navy-900/10">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/images/about-detailing.jpg"
              alt="A detailer hand-finishing a freshly cleaned car with a microfibre cloth"
              loading="lazy"
              className="h-full w-full object-cover"
            />
          </div>
        </div>
      </div>
    </section>
  );
}
