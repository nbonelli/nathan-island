import { CONTACT_LINKS, NPCS, type NpcDefinition } from "../data/npcs";

export type OverlayHandles = {
  setPrompt: (text: string | null) => void;
  openDialogue: (npc: NpcDefinition) => void;
  closeDialogue: () => void;
  isDialogueOpen: () => boolean;
  isDrawerOpen: () => boolean;
  setCurveLabel: (enabled: boolean) => void;
  setPerf: (calls: number, fps: number) => void;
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
    "WASD / flèches pour marcher · clic au sol · E ou Espace pour parler · C courbure",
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

  hud.append(top, prompt, hint, perf, dialogue, drawer);
  root.append(hud);

  let active: NpcDefinition | null = null;
  let lineIndex = 0;
  let dialogueOpen = false;

  const syncPerfVisibility = () => {
    const blocked =
      dialogueOpen || !drawer.classList.contains("hidden");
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

  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    drawer.classList.remove("hidden");
  }
  syncPerfVisibility();

  return {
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
    isDialogueOpen: () => dialogueOpen,
    isDrawerOpen: () => !drawer.classList.contains("hidden"),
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
