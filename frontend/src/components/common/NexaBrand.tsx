import Image from "next/image";

interface NexaBrandProps {
  className?: string;
  iconSize?: number;
}

export default function NexaBrand({ className = "", iconSize = 46 }: NexaBrandProps) {
  // Wordmark aspect ratio is 556.29 / 172.2 ≈ 3.23
  const wordmarkHeight = Math.round(iconSize * 0.72);
  const wordmarkWidth = Math.round(wordmarkHeight * 3.23);

  return (
    <div className={`flex items-center justify-center gap-3.5 select-none ${className}`}>
      {/* Nexa Icon */}
      <div className="relative flex items-center justify-center">
        <Image
          src="/logo-icon.svg"
          alt="Nexa Icon"
          width={iconSize}
          height={iconSize}
          priority
          className="h-auto w-auto"
          style={{ width: `${iconSize}px`, height: "auto" }}
        />
      </div>

      {/* Nexa Wordmark */}
      <div className="relative flex items-center">
        <Image
          src="/logo-wordmark.svg"
          alt="Nexa"
          width={wordmarkWidth}
          height={wordmarkHeight}
          priority
          className="h-auto"
          style={{ height: `${wordmarkHeight}px`, width: "auto" }}
        />
      </div>
    </div>
  );
}
