import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(useGSAP);

let isRegistered = false;
let userCount = 0;

/**
 * Turns ScrollTrigger on and returns the off switch. While on, it keeps a frame
 * loop and a timer going even with no triggers, so only a page that has some
 * should pay for that. Registering the plugin turns it on the first time.
 *
 * Several components can need it at once, so it goes off only when the last one
 * lets go. Otherwise leaving one page would strand the entrances of the next.
 */
export function startScrollTrigger(): () => void {
  userCount += 1;
  if (!isRegistered) gsap.registerPlugin(ScrollTrigger);
  else if (userCount === 1) ScrollTrigger.enable();
  isRegistered = true;

  let isReleased = false;
  return () => {
    if (isReleased) return;
    isReleased = true;
    userCount -= 1;
    if (userCount === 0) ScrollTrigger.disable();
  };
}

export { gsap, ScrollTrigger, useGSAP };
