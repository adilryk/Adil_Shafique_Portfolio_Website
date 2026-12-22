import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(useGSAP);

let isRegistered = false;

/**
 * Turns ScrollTrigger on and returns the off switch. While on, it keeps a frame
 * loop and a timer going even with no triggers, so only a page that has some
 * should pay for that. Registering the plugin turns it on the first time.
 */
export function startScrollTrigger(): () => void {
  if (isRegistered) ScrollTrigger.enable();
  else gsap.registerPlugin(ScrollTrigger);
  isRegistered = true;
  return () => ScrollTrigger.disable();
}

export { gsap, ScrollTrigger, useGSAP };
