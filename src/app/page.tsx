import Header from "@/components/Header";
import Hero from "@/components/sections/Hero";
import TrustBar from "@/components/sections/TrustBar";
import About from "@/components/sections/About";
import Services from "@/components/sections/Services";
import WhyChooseUs from "@/components/sections/WhyChooseUs";
import Testimonials from "@/components/sections/Testimonials";
import ServiceArea from "@/components/sections/ServiceArea";
import Faq from "@/components/sections/Faq";
import CtaBanner from "@/components/sections/CtaBanner";
import Contact from "@/components/sections/Contact";
import Footer from "@/components/sections/Footer";
import MobileCtaBar from "@/components/MobileCtaBar";
import { activePricing } from "@/lib/pricing-config";
import { getPricingConfig } from "@/lib/pricing-data";

export const dynamic = "force-dynamic";

export default async function Home() {
  const pricing = activePricing(await getPricingConfig());

  return (
    <>
      <Header />
      <main>
        <Hero />
        <TrustBar />
        <About />
        <Services pricing={pricing} />
        <WhyChooseUs />
        <Testimonials />
        <ServiceArea />
        <Faq />
        <CtaBanner />
        <Contact />
      </main>
      <Footer />
      <MobileCtaBar />
    </>
  );
}
