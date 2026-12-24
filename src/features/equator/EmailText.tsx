/** An address that breaks before the @ when it does not fit on one line. */
export function EmailText({ of }: { of: string }) {
  const at = of.indexOf('@');
  return <span>{of.slice(0, at)}<wbr />{of.slice(at)}</span>;
}
