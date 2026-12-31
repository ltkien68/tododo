import { Barlow_Condensed } from "next/font/google";
import { GymFrame } from "@/components/gym/frame";

const condensed = Barlow_Condensed({ variable: "--font-gym", weight: ["600", "700"], subsets: ["latin", "vietnamese"] });

export default function GymLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className={condensed.variable}>
      <GymFrame>{children}</GymFrame>
    </div>
  );
}
