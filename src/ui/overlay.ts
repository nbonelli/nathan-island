import { CRITTER_TOTAL, CRITTERS, type CritterDef } from "../data/critters";
import type { MonumentDef } from "../data/monuments";
import { CONTACT_LINKS, NPCS, type NpcDefinition } from "../data/npcs";

export type PlayerEmote = "wave" | "joy" | "clap" | "think";
export type ToolSlot = 0 | 1 | 2;

export type OverlayHandles = {
  setPrompt: (text: string | null) => void;
  openDialogue: (npc: NpcDefinition) => void;
  closeDialogue: () => void;
  openMonument: (monument: MonumentDef) => void;
  closeMonument: () => void;
  openInspect: (title: string, line: string) => void;
  openCapture: (critter: CritterDef) => void;
  closeCapture: () => void;
  isDialogueOpen: () => boolean;
  isMonumentOpen: () => boolean;
  isCaptureOpen: () => boolean;
  isDrawerOpen: () => boolean;
  isEmoteWheelOpen: () => boolean;
  isEncyclopediaOpen: () => boolean;
  toggleEmoteWheel: () => void;
  closeEmoteWheel: () => void;
  consumePlayerEmote: () => PlayerEmote | null;
  setTool: (slot: ToolSlot) => void;
  getTool: () => ToolSlot;
  onToolChange: (cb: (slot: ToolSlot) => void) => void;
  markCaught: (id: string) => void;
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
  const encyclopediaBtn = el("button", "btn cream", "Encyclopédie");
  encyclopediaBtn.type = "button";
  top.append(title, portfolioBtn, encyclopediaBtn);

  const prompt = el("div", "prompt hidden");
  const hint = el(
    "p",
    "hint",
    "WASD · 1/2/3 outils · E agir · R émotes · C courbure",
  );
  const perf = el("p", "perf", "");

  const toolbar = el("div", "toolbar");
  const toolLabels = ["1 Mains", "2 Filet", "3 Canne"] as const;
  const toolButtons: HTMLButtonElement[] = [];
  let toolSlot: ToolSlot = 0;
  let toolListener: ((slot: ToolSlot) => void) | null = null;
  toolLabels.forEach((label, i) => {
    const btn = el("button", "btn cream tool-btn", label);
    btn.type = "button";
    if (i === 0) btn.classList.add("active");
    btn.addEventListener("click", () => {
      toolSlot = i as ToolSlot;
      toolButtons.forEach((b, j) => b.classList.toggle("active", j === i));
      toolListener?.(toolSlot);
    });
    toolButtons.push(btn);
    toolbar.append(btn);
  });

  const dialogue = el("div", "dialogue hidden");
  dialogue.setAttribute("role", "dialog");
  dialogue.setAttribute("aria-modal", "true");
  const card = el("div", "dialogue-card");
  const nameEl = el("p", "dialogue-name");
  const topicEl = el("p", "dialogue-topic");
  const lineEl = el("p", "dialogue-line");
  const choicesEl = el("div", "dialogue-choices");
  const linksEl = el("div", "dialogue-links");
  const nextBtn = el("button", "btn leaf", "Suite");
  nextBtn.type = "button";
  card.append(nameEl, topicEl, lineEl, choicesEl, linksEl, nextBtn);
  dialogue.append(card);

  const monumentPanel = el("div", "dialogue hidden");
  monumentPanel.setAttribute("role", "dialog");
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

  const capturePanel = el("div", "dialogue hidden");
  capturePanel.setAttribute("role", "dialog");
  const captureCard = el("div", "dialogue-card capture-card");
  const captureBadge = el("div", "capture-badge");
  const captureName = el("p", "dialogue-name");
  const capturePun = el("p", "dialogue-topic");
  const captureAnecdote = el("p", "dialogue-line");
  const captureClose = el("button", "btn leaf", "Ranger dans le carnet");
  captureClose.type = "button";
  captureCard.append(
    captureBadge,
    captureName,
    capturePun,
    captureAnecdote,
    captureClose,
  );
  capturePanel.append(captureCard);

  const encyclopedia = el("aside", "drawer encyclopedia hidden");
  encyclopedia.setAttribute("aria-label", "Encyclopédie de l'île");
  const encHead = el("div", "drawer-head");
  const encTitle = el("h2", undefined, "Encyclopédie de l'île");
  const encCount = el("span", "enc-count", "0/12");
  const encClose = el("button", "btn cream", "Fermer");
  encClose.type = "button";
  encHead.append(encTitle, encCount, encClose);
  const encBody = el("div", "drawer-body");
  const caught = new Set<string>();
  const encEntries = new Map<string, HTMLElement>();
  for (const critter of CRITTERS) {
    const article = el("article", "portfolio-card enc-locked");
    article.append(el("h3", undefined, "???"));
    article.append(el("p", undefined, "Pas encore rencontré sur l'île."));
    encBody.append(article);
    encEntries.set(critter.id, article);
  }
  encyclopedia.append(encHead, encBody);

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
      "Diplômé de l’EPITA · Software Engineer chez Theodo FinTech · Claude Certified Architect (CCAR-F) · LegalPlace & Cetelem.",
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

  hud.append(
    top,
    prompt,
    hint,
    perf,
    toolbar,
    emoteToggle,
    emoteWheel,
    dialogue,
    monumentPanel,
    capturePanel,
    encyclopedia,
    drawer,
  );
  root.append(hud);

  let active: NpcDefinition | null = null;
  let lineIndex = 0;
  let dialogueOpen = false;
  let monumentOpen = false;
  let captureOpen = false;
  let showingChoices = false;
  let replyQueue: string[] = [];
  let replyIndex = 0;
  let pendingBye = false;

  const syncPerfVisibility = () => {
    const blocked =
      dialogueOpen ||
      monumentOpen ||
      captureOpen ||
      !drawer.classList.contains("hidden") ||
      !encyclopedia.classList.contains("hidden") ||
      !emoteWheel.classList.contains("hidden");
    perf.classList.toggle("hidden", blocked);
  };

  const refreshEncyclopedia = () => {
    encCount.textContent = `${caught.size}/${CRITTER_TOTAL}`;
    for (const critter of CRITTERS) {
      const article = encEntries.get(critter.id);
      if (!article) continue;
      if (!caught.has(critter.id)) continue;
      article.classList.remove("enc-locked");
      article.replaceChildren();
      article.append(el("h3", undefined, critter.name));
      article.append(el("p", undefined, critter.pun));
      article.append(el("p", undefined, critter.anecdote));
    }
  };

  const renderChoices = () => {
    if (!active) return;
    showingChoices = true;
    replyQueue = [];
    replyIndex = 0;
    pendingBye = false;
    choicesEl.replaceChildren();
    linksEl.replaceChildren();
    nextBtn.classList.add("hidden");
    lineEl.textContent = "Que veux-tu savoir ?";
    for (const choice of active.choices) {
      const btn = el("button", "btn cream dialogue-choice", choice.label);
      btn.type = "button";
      btn.addEventListener("click", () => {
        if (choice.id === "bye") {
          pendingBye = true;
        }
        replyQueue = [...choice.reply];
        replyIndex = 0;
        showingChoices = false;
        choicesEl.replaceChildren();
        lineEl.textContent = replyQueue[0] ?? "";
        nextBtn.classList.remove("hidden");
        nextBtn.textContent =
          replyQueue.length <= 1
            ? pendingBye
              ? "Fermer"
              : "Autres questions"
            : "Suite";
        if (pendingBye && replyQueue.length <= 1) {
          linksEl.replaceChildren();
          for (const link of active!.links) {
            const a = el("a", "btn cream", link.label);
            a.href = link.href;
            a.target = "_blank";
            a.rel = "noreferrer";
            linksEl.append(a);
          }
        }
      });
      choicesEl.append(btn);
    }
  };

  const renderLine = () => {
    if (!active) return;
    nameEl.textContent = active.name;
    topicEl.textContent = `${active.role} · ${active.topic}`;
    choicesEl.replaceChildren();
    linksEl.replaceChildren();
    showingChoices = false;
    pendingBye = false;
    const lastIntro = lineIndex >= active.lines.length - 1;
    if (!lastIntro) {
      lineEl.textContent = active.lines[lineIndex] ?? "";
      nextBtn.classList.remove("hidden");
      nextBtn.textContent = "Suite";
      return;
    }
    // After intro → interactive Q&A.
    renderChoices();
  };

  const closeDialogue = () => {
    dialogueOpen = false;
    active = null;
    showingChoices = false;
    replyQueue = [];
    choicesEl.replaceChildren();
    dialogue.classList.add("hidden");
    hint.classList.remove("hidden");
    syncPerfVisibility();
  };

  const closeMonument = () => {
    monumentOpen = false;
    monumentPanel.classList.add("hidden");
    hint.classList.remove("hidden");
    syncPerfVisibility();
  };

  const closeCapture = () => {
    captureOpen = false;
    capturePanel.classList.add("hidden");
    hint.classList.remove("hidden");
    syncPerfVisibility();
  };

  nextBtn.addEventListener("click", () => {
    if (!active) return;
    // Advancing a choice reply.
    if (replyQueue.length > 0) {
      if (replyIndex < replyQueue.length - 1) {
        replyIndex += 1;
        lineEl.textContent = replyQueue[replyIndex] ?? "";
        nextBtn.textContent =
          replyIndex >= replyQueue.length - 1
            ? pendingBye
              ? "Fermer"
              : "Autres questions"
            : "Suite";
        if (pendingBye && replyIndex >= replyQueue.length - 1) {
          linksEl.replaceChildren();
          for (const link of active.links) {
            const a = el("a", "btn cream", link.label);
            a.href = link.href;
            a.target = "_blank";
            a.rel = "noreferrer";
            linksEl.append(a);
          }
        }
        return;
      }
      if (pendingBye) {
        closeDialogue();
        return;
      }
      renderChoices();
      return;
    }
    if (lineIndex >= active.lines.length - 1) {
      if (showingChoices) return;
      renderChoices();
      return;
    }
    lineIndex += 1;
    renderLine();
  });

  portfolioBtn.addEventListener("click", () => {
    encyclopedia.classList.add("hidden");
    drawer.classList.toggle("hidden");
    syncPerfVisibility();
  });
  closeDrawer.addEventListener("click", () => {
    drawer.classList.add("hidden");
    syncPerfVisibility();
  });
  encyclopediaBtn.addEventListener("click", () => {
    drawer.classList.add("hidden");
    encyclopedia.classList.toggle("hidden");
    syncPerfVisibility();
  });
  encClose.addEventListener("click", () => {
    encyclopedia.classList.add("hidden");
    syncPerfVisibility();
  });
  emoteToggle.addEventListener("click", () => {
    emoteWheel.classList.toggle("hidden");
    syncPerfVisibility();
  });
  monumentClose.addEventListener("click", closeMonument);
  captureClose.addEventListener("click", closeCapture);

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
      closeMonument();
      closeCapture();
      active = npc;
      lineIndex = 0;
      replyQueue = [];
      replyIndex = 0;
      showingChoices = false;
      pendingBye = false;
      dialogueOpen = true;
      dialogue.classList.remove("hidden");
      hint.classList.add("hidden");
      syncPerfVisibility();
      renderLine();
    },
    closeDialogue,
    openMonument: (monument) => {
      closeDialogue();
      closeCapture();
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
    openInspect: (title, line) => {
      closeDialogue();
      closeCapture();
      monumentOpen = true;
      monumentName.textContent = title;
      monumentLine.textContent = line;
      monumentLinks.replaceChildren();
      const ok = el("button", "btn leaf", "Compris");
      ok.type = "button";
      ok.addEventListener("click", () => closeMonument());
      monumentLinks.append(ok);
      monumentPanel.classList.remove("hidden");
      hint.classList.add("hidden");
      syncPerfVisibility();
    },
    openCapture: (critter) => {
      closeDialogue();
      closeMonument();
      captureOpen = true;
      captureBadge.style.background = critter.color;
      captureBadge.textContent = critter.kind === "bug" ? "Insecte" : "Poisson";
      captureName.textContent = critter.name;
      capturePun.textContent = critter.pun;
      captureAnecdote.textContent = critter.anecdote;
      capturePanel.classList.remove("hidden");
      hint.classList.add("hidden");
      caught.add(critter.id);
      refreshEncyclopedia();
      syncPerfVisibility();
    },
    closeCapture,
    isDialogueOpen: () => dialogueOpen || monumentOpen || captureOpen,
    isMonumentOpen: () => monumentOpen,
    isCaptureOpen: () => captureOpen,
    isDrawerOpen: () => !drawer.classList.contains("hidden"),
    isEmoteWheelOpen: () => !emoteWheel.classList.contains("hidden"),
    isEncyclopediaOpen: () => !encyclopedia.classList.contains("hidden"),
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
    setTool: (slot) => {
      toolSlot = slot;
      toolButtons.forEach((b, j) => b.classList.toggle("active", j === slot));
      toolListener?.(toolSlot);
    },
    getTool: () => toolSlot,
    onToolChange: (cb) => {
      toolListener = cb;
    },
    markCaught: (id) => {
      caught.add(id);
      refreshEncyclopedia();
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
