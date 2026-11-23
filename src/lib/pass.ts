import "server-only";
import QRCode from "qrcode";
import { encodePass } from "./qr";
import { config } from "./config";

export async function passSvg(email: string): Promise<{ payload: string; svg: string }> {
  const payload = encodePass(email, config.qrSecret);
  const svg = await QRCode.toString(payload, { type: "svg", errorCorrectionLevel: "M", margin: 0, color: { dark: "#3A1E10", light: "#00000000" } });
  return { payload, svg };
}
