import type { MonumentDef } from "../data/monuments";
import { CONTACT_LINKS, NPCS, type NpcDefinition } from "../data/npcs";

export type PlayerEmote = "wave" | "joy" | "clap" | "think";

export type OverlayHandles = {
  setPrompt: (text: string | null) => void;
  openDialogue: (npc: NpcDefinition) => void;
  closeDialogue: () => void;
  openMonument: (monument: MonumentDef) => void;
  closeMonument: () => void;
  isDialogueOpen: () => boolean;
  isMonumentOpen: () => boolean;
  isDrawerOpen: () => boolean;
  isEmoteWheelOpen: () => boolean;
  toggleEmoteWheel: () => void;
  closeEmoteWheel: () => void;
  consumePlayerEmote: () => PlayerEmote | null;
  setCurveLabel: (enabled: boolean) => void;
  setPerf: (calls: number, fps: number) => void;
  root: HTMLElement;
};

function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className?: string,
  text?: string,
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
}

export function mountOverlay(root: HTMLElement): OverlayHandles {
  const hud = el("div", "hud");

  const top = el("div", "hud-top");
  const title = el("div", "brand");
  title.append(el("strong", undefined, "Île de Nathan"), el("span", undefined, "Portfolio 3D"));
  const portfolioBtn = el("button", "btn cream", "Quick Portfolio");
  portfolioBtn.type = "button";
  top.append(title, portfolioBtn);

  const prompt = el("div", "prompt hidden");
  const hint = el(
    "p",
    "hint",
    "WASD marcher · clic sol · E parler · R émotes · C courbure",
  );
  const perf = el("p", "perf", "");

  const dialogue = el("div", "dialogue hidden");
  dialogue.setAttribute("role", "dialog");
  dialogue.setAttribute("aria-modal", "true");
  const card = el("div", "dialogue-card");
  const nameEl = el("p", "dialogue-name");
  const topicEl = el("p", "dialogue-topic");
  const lineEl = el("p", "dialogue-line");
  const linksEl = el("div", "dialogue-links");
  const nextBtn = el("button", "btn leaf", "Suite");
  nextBtn.type = "button";
  card.append(nameEl, topicEl, lineEl, linksEl, nextBtn);
  dialogue.append(card);

  const drawer = el("aside", "drawer hidden");
  drawer.setAttribute("aria-label", "Quick Portfolio");
  const drawerHead = el("div", "drawer-head");
  drawerHead.append(el("h2", undefined, "Quick Portfolio"));
  const closeDrawer = el("button", "btn cream", "Fermer");
  closeDrawer.type = "button";
  drawerHead.append(closeDrawer);
  const drawerBody = el("div", "drawer-body");
  drawerBody.append(
    el(
      "p",
      undefined,
      "Nathan Bonelli — software engineer chez Theodo FinTech, certifié Claude Certified Architect – Foundations (CCAR-F).",
    ),
  );
  for (const npc of NPCS) {
    const article = el("article", "portfolio-card");
    article.append(el("h3", undefined, `${npc.name} · ${npc.topic}`));
    for (const line of npc.lines) {
      article.append(el("p", undefined, line));
    }
    if (npc.links.length > 0) {
      const list = el("p", "link-row");
      for (const link of npc.links) {
        const a = el("a", undefined, link.label);
        a.href = link.href;
        a.target = "_blank";
        a.rel = "noreferrer";
        list.append(a);
      }
      article.append(list);
    }
    drawerBody.append(article);
  }
  const contact = el("article", "portfolio-card");
  contact.append(el("h3", undefined, "Contact / Links"));
  const contactRow = el("p", "link-row");
  for (const link of CONTACT_LINKS) {
    const a = el("a", undefined, link.label);
    a.href = link.href;
    a.target = "_blank";
    a.rel = "noreferrer";
    contactRow.append(a);
  }
  contact.append(contactRow);
  drawerBody.append(contact);
  drawer.append(drawerHead, drawerBody);

  const emoteWheel = el("div", "emote-wheel hidden");
  const emoteChoices: Array<{ id: PlayerEmote; label: string }> = [
    { id: "wave", label: "Saluer" },
    { id: "joy", label: "Joie" },
    { id: "clap", label: "Applaudir" },
    { id: "think", label: "Réfléchir" },
  ];
  let pendingEmote: PlayerEmote | null = null;
  for (const choice of emoteChoices) {
    const btn = el("button", "btn cream emote-btn", choice.label);
    btn.type = "button";
    btn.addEventListener("click", () => {
      pendingEmote = choice.id;
      emoteWheel.classList.add("hidden");
    });
    emoteWheel.append(btn);
  }
  const emoteToggle = el("button", "btn cream emote-toggle", "Émotes (R)");
  emoteToggle.type = "button";

  const monumentPanel = el("div", "dialogue hidden");
  monumentPanel.setAttribute("role", "dialog");
  monumentPanel.setAttribute("aria-modal", "true");
  const monumentCard = el("div", "dialogue-card");
  const monumentName = el("p", "dialogue-name");
  const monumentTopic = el("p", "dialogue-topic", "Sanctuaire des Projets");
  const monumentLine = el("p", "dialogue-line");
  const monumentLinks = el("div", "dialogue-links");
  const monumentClose = el("button", "btn leaf", "Fermer");
  monumentClose.type = "button";
  monumentCard.append(
    monumentName,
    monumentTopic,
    monumentLine,
    monumentLinks,
    monumentClose,
  );
  monumentPanel.append(monumentCard);

  hud.append(
    top,
    prompt,
    hint,
    perf,
    emoteToggle,
    emoteWheel,
    dialogue,
    monumentPanel,
    drawer,
  );
  root.append(hud);

  let active: NpcDefinition | null = null;
  let lineIndex = 0;
  let dialogueOpen = false;
  let monumentOpen = false;

  const syncPerfVisibility = () => {
    const blocked =
      dialogueOpen ||
      monumentOpen ||
      !drawer.classList.contains("hidden") ||
      !emoteWheel.classList.contains("hidden");
    perf.classList.toggle("hidden", blocked);
  };

  const renderLine = () => {
    if (!active) return;
    nameEl.textContent = active.name;
    topicEl.textContent = active.topic;
    lineEl.textContent = active.lines[lineIndex] ?? "";
    linksEl.replaceChildren();
    const last = lineIndex >= active.lines.length - 1;
    nextBtn.textContent = last ? "Fermer" : "Suite";
    if (last) {
      for (const link of active.links) {
        const a = el("a", "btn cream", link.label);
        a.href = link.href;
        a.target = "_blank";
        a.rel = "noreferrer";
        linksEl.append(a);
      }
    }
  };

  const closeDialogue = () => {
    dialogueOpen = false;
    active = null;
    dialogue.classList.add("hidden");
    hint.classList.remove("hidden");
    syncPerfVisibility();
  };

  nextBtn.addEventListener("click", () => {
    if (!active) return;
    if (lineIndex >= active.lines.length - 1) {
      closeDialogue();
      return;
    }
    lineIndex += 1;
    renderLine();
  });

  portfolioBtn.addEventListener("click", () => {
    drawer.classList.toggle("hidden");
    syncPerfVisibility();
  });
  closeDrawer.addEventListener("click", () => {
    drawer.classList.add("hidden");
    syncPerfVisibility();
  });

  emoteToggle.addEventListener("click", () => {
    emoteWheel.classList.toggle("hidden");
    syncPerfVisibility();
  });

  const closeMonument = () => {
    monumentOpen = false;
    monumentPanel.classList.add("hidden");
    syncPerfVisibility();
  };
  monumentClose.addEventListener("click", closeMonument);

  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    drawer.classList.remove("hidden");
  }
  syncPerfVisibility();

  return {
    root: hud,
    setPrompt: (text) => {
      if (!text) {
        prompt.classList.add("hidden");
        prompt.textContent = "";
        return;
      }
      prompt.textContent = text;
      prompt.classList.remove("hidden");
    },
    openDialogue: (npc) => {
      active = npc;
      lineIndex = 0;
      dialogueOpen = true;
      dialogue.classList.remove("hidden");
      hint.classList.add("hidden");
      syncPerfVisibility();
      renderLine();
    },
    closeDialogue,
    openMonument: (monument) => {
      dialogueOpen = false;
      dialogue.classList.add("hidden");
      monumentOpen = true;
      monumentName.textContent = monument.title;
      monumentLine.textContent = monument.blurb;
      monumentLinks.replaceChildren();
      const a = el("a", "btn cream", "Ouvrir le projet");
      a.href = monument.href;
      a.target = "_blank";
      a.rel = "noreferrer";
      monumentLinks.append(a);
      monumentPanel.classList.remove("hidden");
      hint.classList.add("hidden");
      syncPerfVisibility();
    },
    closeMonument,
    isDialogueOpen: () => dialogueOpen || monumentOpen,
    isMonumentOpen: () => monumentOpen,
    isDrawerOpen: () => !drawer.classList.contains("hidden"),
    isEmoteWheelOpen: () => !emoteWheel.classList.contains("hidden"),
    toggleEmoteWheel: () => {
      emoteWheel.classList.toggle("hidden");
      syncPerfVisibility();
    },
    closeEmoteWheel: () => {
      emoteWheel.classList.add("hidden");
      syncPerfVisibility();
    },
    consumePlayerEmote: () => {
      const value = pendingEmote;
      pendingEmote = null;
      return value;
    },
    setCurveLabel: (enabled) => {
      hint.dataset.curve = enabled ? "on" : "off";
    },
    setPerf: (calls, fps) => {
      syncPerfVisibility();
      if (perf.classList.contains("hidden")) return;
      perf.textContent = `${Math.round(fps)} FPS · ${calls} draw calls`;
    },
  };
}
