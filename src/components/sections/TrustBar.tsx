import {
  TruckIcon,
  LeafIcon,
  SparkleIcon,
  ShieldIcon,
} from "@/components/icons";
import { trustItems } from "@/lib/site";

const iconMap = {
  truck: TruckIcon,
  leaf: LeafIcon,
  sparkle: SparkleIcon,
  shield: ShieldIcon,
};

export default function TrustBar() {
  return (
    <div className="relative z-10 mx-auto -mt-2 max-w-6xl px-4 sm:px-6 lg:-mt-14 lg:px-8">
      <div className="rounded-2xl bg-white p-6 shadow-xl shadow-black/20 sm:p-8">
        <ul className="grid grid-cols-2 gap-6 lg:grid-cols-4">
          {trustItems.map((item) => {
            const Icon = iconMap[item.icon];
            return (
              <li
                key={item.title}
                className="group flex flex-col items-center text-center lg:px-4"
              >
                <span className="grid h-14 w-14 place-items-center rounded-full bg-teal-500 text-white shadow-lg shadow-teal-500/25 transition-transform duration-300 ease-out group-hover:scale-105 motion-reduce:transition-none motion-reduce:group-hover:scale-100">
                  <Icon className="h-7 w-7" />
                </span>
                <h3 className="font-display mt-4 text-sm font-bold uppercase tracking-wide text-navy-900">
                  {item.title}
                </h3>
                <p className="mt-1.5 text-sm text-navy-900/60">{item.body}</p>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
