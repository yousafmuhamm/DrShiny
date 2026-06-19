import Image from "next/image";

type LogoProps = {
  className?: string;
  preload?: boolean;
};

export default function Logo({ className = "w-28", preload = false }: LogoProps) {
  return (
    <Image
      src="/brand/dr-shiny-logo-white.png"
      alt="Dr. Shiny Mobile Car Wash"
      width={1061}
      height={821}
      preload={preload}
      className={`h-auto object-contain ${className}`}
    />
  );
}
