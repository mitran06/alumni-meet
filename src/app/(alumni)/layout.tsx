import { Leaves } from "@/components/art/Leaves";
import { RegisterSW } from "@/components/alumni/RegisterSW";
import "./alumni.css";

export default function AlumniLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Leaves />
      <div className="alum">{children}</div>
      <RegisterSW />
    </>
  );
}
