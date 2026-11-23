export function formatTime(iso: string): string {
  return new Date(iso).toLocaleTimeString("en-IN", { timeZone: "Asia/Kolkata", hour: "numeric", minute: "2-digit", hour12: true }).toUpperCase().replace(/\s+/g, " ");
}

export function firstName(name: string): string {
  return name.trim().split(/\s+/)[0] ?? name;
}

export function shortYear(batch: string): string {
  return /^\d{4}$/.test(batch) ? `’${batch.slice(2)}` : batch;
}
