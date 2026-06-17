import BeforeAfterSlider from "@/components/BeforeAfterSlider";

const pairs = [
  {
    label: "Red sports sedan exterior",
    beforeSrc: "/gallery/before-1.svg",
    afterSrc: "/gallery/after-1.svg",
  },
  {
    label: "Blue family SUV",
    beforeSrc: "/gallery/before-2.svg",
    afterSrc: "/gallery/after-2.svg",
  },
  {
    label: "Graphite luxury coupe",
    beforeSrc: "/gallery/before-3.svg",
    afterSrc: "/gallery/after-3.svg",
  },
];

export default function Gallery() {
  return (
    <section
      id="gallery"
      className="bg-droplets scroll-mt-24 bg-navy-900 py-20 sm:py-24"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="text-center">
          <p className="font-display text-sm font-semibold uppercase tracking-[0.2em] text-teal-400">
            The Proof
          </p>
          <h2 className="font-display mx-auto mt-3 max-w-2xl text-3xl font-extrabold uppercase leading-tight text-white sm:text-4xl">
            See the transformation
          </h2>
          <p className="mx-auto mt-4 max-w-xl text-white/70">
            Drag the slider on each photo to reveal the before and after.
            Real results from real {`Dr. Shiny`} jobs.
          </p>
        </div>

        <div className="mt-12 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {pairs.map((pair) => (
            <BeforeAfterSlider key={pair.label} {...pair} />
          ))}
        </div>

        <p className="mt-8 text-center text-xs text-white/40">
          Placeholder imagery shown — replace with real before/after photos from
          actual jobs.
        </p>
      </div>
    </section>
  );
}
