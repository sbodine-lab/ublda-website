import logoSource from "../../../public/logo-symbol.svg?raw";

const logoPaths =
  logoSource.match(/<path[\s\S]*?<\/svg>/)?.[0].replace("</svg>", "") || "";

export function AnimatedMark({ className = "" }: { className?: string }) {
  return (
    <svg
      className={`eq-mark ${className}`}
      viewBox="275 285 460 460"
      role="img"
      aria-label="UBLDA logo"
    >
      <g dangerouslySetInnerHTML={{ __html: logoPaths }} />
    </svg>
  );
}
