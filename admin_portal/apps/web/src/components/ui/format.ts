const nf = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 2 });
export const fmtNum = (n: number | null | undefined) => (n === null || n === undefined ? "—" : nf.format(n));
export const fmtDate = (iso: string | null | undefined) =>
  iso ? new Date(iso).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" }) : "—";
