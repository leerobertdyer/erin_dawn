import { useEffect, useState } from "react";

const messages = [
  "Loading the van...",
  "Ironing out the kinks...",
  "Catching the threads...",
  "Knitting the brow...",
  "Hunting for vintage treasures...",
  "Pinning it all in place...",
  "Untangling the madness...",
  "Chasing the cat...",
];

function randomMessage(except?: string) {
  const choices = messages.filter((m) => m !== except);
  return choices[Math.floor(Math.random() * choices.length)];
}

export default function LoadingSpinner() {
  const [message, setMessage] = useState(() => randomMessage());

  useEffect(() => {
    const timer = setInterval(
      () => setMessage((current) => randomMessage(current)),
      1800,
    );
    return () => clearInterval(timer);
  }, []);

  return (
    <div className="flex flex-col items-center justify-center gap-3 py-16 px-4 text-center">
      <div className="relative h-16 w-16">
        <div className="absolute inset-0 rounded-full border-4 border-edcPurple-10" />
        <div className="absolute inset-0 rounded-full border-4 border-transparent border-t-edcPurple-60 border-r-edcYellow-60 animate-spin" />
        <img
          src="/images/card.jpg"
          alt=""
          className="absolute inset-2 h-12 w-12 rounded-full object-cover"
        />
      </div>
      <p className="font-retro text-xl text-edcPurple-80">Erin Dawn Campbell</p>
      <p className="text-sm text-edcPurple-80">{message}</p>
    </div>
  );
}
