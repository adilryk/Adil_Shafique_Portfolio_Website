"use client";

import { gsap, useGSAP } from "@/components/providers/gsap";
import { useTheme } from "@/components/providers/ThemeProvider";

/** Share of the pointer's distance from the center that a button follows, and its limit in pixels. */
const MAGNET_PULL = 0.28;
const MAGNET_REACH = 8;

const MAX_TILT_DEGREES = 3;
/** Farthest a card's edge may move, in pixels. Keeps a tall panel from swinging. */
const MAX_TILT_TRAVEL = 12;
const CARD_FOLLOW_PER_SECOND = 14;

const SCRAMBLE_MS = 180;
const GLYPHS = "ABCDEFGHKLMNPRSTUVXYZ0123456789/#<>";

interface Box {
  readonly left: number;
  readonly top: number;
  readonly width: number;
  readonly height: number;
}

interface Card {
  readonly element: HTMLElement;
  /** Where the untilted card lies on the page, scroll included. */
  readonly box: Box;
  x: number;
  y: number;
  tiltX: number;
  tiltY: number;
  target: { x: number; y: number; tiltX: number; tiltY: number };
  isLeaving: boolean;
}

interface Magnet {
  readonly element: HTMLElement;
  readonly box: Box;
  readonly moveX: (value: number) => void;
  readonly moveY: (value: number) => void;
}

const clamp = (value: number, limit: number) => Math.min(limit, Math.max(-limit, value));

function pageBox(element: HTMLElement): Box {
  const { left, top, width, height } = element.getBoundingClientRect();
  return { left: left + window.scrollX, top: top + window.scrollY, width, height };
}

/** Largest angle that keeps the edge `half` pixels from the axis within its travel. */
const tiltLimit = (half: number) =>
  Math.min(MAX_TILT_DEGREES, (Math.atan(MAX_TILT_TRAVEL / half) * 180) / Math.PI);

function firstText(element: HTMLElement): Text | null {
  return document.createTreeWalker(element, NodeFilter.SHOW_TEXT).nextNode() as Text | null;
}

/**
 * Every effect that follows a mouse or pen, from one set of listeners. An element
 * opts in with an attribute, so the page around it stays server-rendered:
 *
 * - data-magnetic: the button leans toward the pointer
 * - data-glow: the card tilts, and its edge lights up near the pointer
 * - data-scramble: the label runs through random characters once
 */
export function PointerEffects() {
  const { motion } = useTheme();

  useGSAP(
    () => {
      if (motion === "reduced" || !window.matchMedia("(any-hover: hover)").matches) return;

      /* ----------------------------------------------------------- magnets */

      let magnet: Magnet | null = null;

      const grabMagnet = (element: HTMLElement): Magnet => {
        gsap.killTweensOf(element);
        const box = pageBox(element);
        return {
          element,
          // It may still be on its way back from the last visit.
          box: {
            ...box,
            left: box.left - Number(gsap.getProperty(element, "x")),
            top: box.top - Number(gsap.getProperty(element, "y")),
          },
          moveX: gsap.quickTo(element, "x", { duration: 0.35, ease: "power3.out" }),
          moveY: gsap.quickTo(element, "y", { duration: 0.35, ease: "power3.out" }),
        };
      };

      const moveMagnet = ({ box, moveX, moveY }: Magnet, pageX: number, pageY: number) => {
        moveX(clamp((pageX - box.left - box.width / 2) * MAGNET_PULL, MAGNET_REACH));
        moveY(clamp((pageY - box.top - box.height / 2) * MAGNET_PULL, MAGNET_REACH));
      };

      const releaseMagnet = ({ element }: Magnet) => {
        gsap.killTweensOf(element);
        gsap.to(element, { x: 0, y: 0, duration: 0.6, ease: "elastic.out(1, 0.55)" });
      };

      /* ------------------------------------------------------------- cards */

      /** The one under the pointer, and any still settling back. */
      const cards = new Map<HTMLElement, Card>();
      let activeCard: Card | null = null;

      const drawCards = (_time: number, deltaMs: number) => {
        const follow = 1 - Math.exp((-CARD_FOLLOW_PER_SECOND * Math.min(deltaMs, 50)) / 1000);
        for (const card of cards.values()) {
          const { element, target } = card;
          card.x += (target.x - card.x) * follow;
          card.y += (target.y - card.y) * follow;
          card.tiltX += (target.tiltX - card.tiltX) * follow;
          card.tiltY += (target.tiltY - card.tiltY) * follow;
          const isLevel = Math.abs(card.tiltX) < 0.01 && Math.abs(card.tiltY) < 0.01;
          if (card.isLeaving && isLevel) {
            element.style.removeProperty("--tilt-x");
            element.style.removeProperty("--tilt-y");
            delete element.dataset.active;
            cards.delete(element);
            continue;
          }
          element.style.setProperty("--mouse-x", `${card.x.toFixed(1)}px`);
          element.style.setProperty("--mouse-y", `${card.y.toFixed(1)}px`);
          element.style.setProperty("--tilt-x", `${card.tiltX.toFixed(3)}deg`);
          element.style.setProperty("--tilt-y", `${card.tiltY.toFixed(3)}deg`);
        }
        if (cards.size === 0) gsap.ticker.remove(drawCards);
      };

      const aimCard = (card: Card, pageX: number, pageY: number) => {
        const { box, target } = card;
        target.x = pageX - box.left;
        target.y = pageY - box.top;
        const acrossX = clamp((target.x / box.width) * 2 - 1, 1);
        const acrossY = clamp((target.y / box.height) * 2 - 1, 1);
        target.tiltX = -acrossY * tiltLimit(box.height / 2);
        target.tiltY = acrossX * tiltLimit(box.width / 2);
      };

      const enterCard = (element: HTMLElement, pageX: number, pageY: number): Card => {
        const settling = cards.get(element);
        const card: Card = settling ?? {
          element,
          box: pageBox(element),
          x: 0,
          y: 0,
          tiltX: 0,
          tiltY: 0,
          target: { x: 0, y: 0, tiltX: 0, tiltY: 0 },
          isLeaving: false,
        };
        card.isLeaving = false;
        aimCard(card, pageX, pageY);
        // The light starts under the pointer. Only the tilt has to catch up.
        card.x = card.target.x;
        card.y = card.target.y;
        if (cards.size === 0) gsap.ticker.add(drawCards);
        cards.set(element, card);
        element.dataset.active = "";
        return card;
      };

      const leaveCard = (card: Card) => {
        card.isLeaving = true;
        card.target.tiltX = 0;
        card.target.tiltY = 0;
      };

      /* ------------------------------------------------------------ labels */

      const restorers = new Map<Text, () => void>();

      const scramble = (element: HTMLElement) => {
        const text = firstText(element);
        const label = text?.nodeValue;
        if (!text || !label || restorers.has(text)) return;
        const start = performance.now();
        const restore = () => {
          gsap.ticker.remove(tick);
          restorers.delete(text);
          text.nodeValue = label;
        };
        const tick = () => {
          const progress = (performance.now() - start) / SCRAMBLE_MS;
          if (progress >= 1) return restore();
          const settled = Math.floor(progress * label.length);
          text.nodeValue = Array.from(label, (character, index) =>
            index < settled || character === " "
              ? character
              : GLYPHS[Math.floor(Math.random() * GLYPHS.length)],
          ).join("");
        };
        restorers.set(text, restore);
        gsap.ticker.add(tick);
      };

      /* --------------------------------------------------------- listeners */

      const release = () => {
        if (magnet) releaseMagnet(magnet);
        if (activeCard) leaveCard(activeCard);
        magnet = null;
        activeCard = null;
      };

      const onPointerOver = (event: PointerEvent) => {
        if (event.pointerType === "touch" || !(event.target instanceof Element)) return;
        const { target, relatedTarget, pageX, pageY } = event;

        const label = target.closest<HTMLElement>("[data-scramble]");
        if (label && !(relatedTarget instanceof Node && label.contains(relatedTarget))) {
          scramble(label);
        }

        const magnetic = target.closest<HTMLElement>("[data-magnetic]");
        if (magnetic !== (magnet?.element ?? null)) {
          if (magnet) releaseMagnet(magnet);
          magnet = magnetic ? grabMagnet(magnetic) : null;
        }

        const glowing = target.closest<HTMLElement>("[data-glow]");
        if (glowing !== (activeCard?.element ?? null)) {
          if (activeCard) leaveCard(activeCard);
          activeCard = glowing ? enterCard(glowing, pageX, pageY) : null;
        }
      };

      const onPointerMove = ({ pageX, pageY }: PointerEvent) => {
        if (magnet) moveMagnet(magnet, pageX, pageY);
        if (activeCard) aimCard(activeCard, pageX, pageY);
      };

      const root = document.documentElement;
      document.addEventListener("pointerover", onPointerOver, { passive: true });
      document.addEventListener("pointermove", onPointerMove, { passive: true });
      root.addEventListener("pointerleave", release);
      return () => {
        document.removeEventListener("pointerover", onPointerOver);
        document.removeEventListener("pointermove", onPointerMove);
        root.removeEventListener("pointerleave", release);
        gsap.ticker.remove(drawCards);
        for (const restore of [...restorers.values()]) restore();
        if (magnet) gsap.set(magnet.element, { x: 0, y: 0 });
        for (const { element } of cards.values()) {
          delete element.dataset.active;
          for (const name of ["--mouse-x", "--mouse-y", "--tilt-x", "--tilt-y"]) {
            element.style.removeProperty(name);
          }
        }
      };
    },
    { dependencies: [motion], revertOnUpdate: true },
  );

  return null;
}
