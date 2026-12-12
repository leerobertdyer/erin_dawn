import { PiLeaf, PiShootingStarLight } from "react-icons/pi";
import { GiSewingNeedle } from "react-icons/gi";
import { Link } from "react-router-dom";
import { IoIosMail } from "react-icons/io";

const badges = [
  { icon: <PiLeaf size={20} strokeWidth={1} className="inline" />, label: "Sustainably Sourced" },
  { icon: <GiSewingNeedle size={20} strokeWidth={2} className="inline" />, label: "Handcrafted" },
  { icon: <PiShootingStarLight size={20} strokeWidth={2} className="inline" />, label: "One-of-a-kind" },
];

export default function Hero() {
  return (
    <div className="w-full bg-white border-b-4 border-edcYellow-40 border-double flex flex-col sm:flex-row items-center justify-between gap-1 sm:gap-4 px-3 py-2">
      <div className="flex flex-wrap justify-center items-center gap-x-4 gap-y-1 text-xs sm:text-sm text-edcPurple-80">
        {badges.map((b) => (
          <span key={b.label} className="flex items-center gap-1 whitespace-nowrap">
            {b.icon} {b.label}
          </span>
        ))}
      </div>
      <Link
        to="/emailsignup"
        className="flex items-center justify-center gap-2 text-sm font-semibold bg-edcPurple-60 text-white px-4 rounded-lg hover:bg-edcPurple-80 min-h-11 whitespace-nowrap"
      >
        Join My Mailing List
        <IoIosMail size={24} strokeWidth={1} className="inline" />
      </Link>
    </div>
  );
}
