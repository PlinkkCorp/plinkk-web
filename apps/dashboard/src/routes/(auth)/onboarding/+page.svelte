<script lang="ts">
  import { onMount } from "svelte";
  import { toast } from "$lib/stores/toast.svelte";
  import type { PageData } from "./$types";

  let { data }: { data: PageData } = $props();

  const CATEGORIES = [
    { v: "créateur", l: "Créateur" },
    { v: "pro", l: "Pro" },
    { v: "perso", l: "Perso" },
    { v: "musique", l: "Musique" },
    { v: "tech", l: "Tech" },
    { v: "sport", l: "Sport" }
  ] as const;

  const PLINKK_THEMES = [
    { name: "Grey", btn: "#7289DA" },
    { name: "Doré", btn: "#FFA500" },
    { name: "Vert", btn: "#00FF00" },
    { name: "Bleu", btn: "#00A0DC" },
    { name: "Rouge", btn: "#FF0000" },
    { name: "Ciel", btn: "#87CEFA" },
    { name: "Corail", btn: "#FF4500" },
    { name: "Orange", btn: "#E6950A" },
    { name: "Gris 2", btn: "#A9A9A9" },
    { name: "Vert gris", btn: "#3CB371" },
    { name: "Bleu clair", btn: "#ADD8E6" },
    { name: "Brun", btn: "#A0522D" },
    { name: "Rose", btn: "#FF69B4" },
    { name: "Violet", btn: "#800080" },
    { name: "Neptune", btn: "#8a7272" }
  ] as const;

  const LINK_ICONS = [
    { name: "GitHub", url: "https://cdn.jsdelivr.net/npm/simple-icons@11/icons/github.svg" },
    { name: "Twitter", url: "https://cdn.jsdelivr.net/npm/simple-icons@11/icons/twitter.svg" },
    { name: "Instagram", url: "https://cdn.jsdelivr.net/npm/simple-icons@11/icons/instagram.svg" },
    { name: "LinkedIn", url: "https://cdn.jsdelivr.net/npm/simple-icons@11/icons/linkedin.svg" },
    { name: "YouTube", url: "https://cdn.jsdelivr.net/npm/simple-icons@11/icons/youtube.svg" },
    { name: "TikTok", url: "https://cdn.jsdelivr.net/npm/simple-icons@11/icons/tiktok.svg" },
    { name: "Discord", url: "https://cdn.jsdelivr.net/npm/simple-icons@11/icons/discord.svg" },
    { name: "Twitch", url: "https://cdn.jsdelivr.net/npm/simple-icons@11/icons/twitch.svg" }
  ] as const;

  const TOUR_STEPS = [
    {
      target: "#field-displayName",
      title: "Nom d'affichage",
      body: "C'est le nom visible par tous tes visiteurs. Utilise ton prénom, ton pseudo ou ton nom de marque.",
      stepTo: 1
    },
    {
      target: "#field-slug",
      title: "Ton URL unique",
      body: "Chaque Plinkk a une adresse courte : plinkk.fr/ton-slug. Choisis quelque chose de simple et mémorable, sans accents.",
      stepTo: 1
    },
    {
      target: "#field-category",
      title: "Catégorie",
      body: "La catégorie contextualise ton profil. Elle s'affiche sous ton nom comme un badge coloré avec la couleur accent choisie.",
      stepTo: 1
    },
    {
      target: "#field-avatar",
      title: "Ton avatar",
      body: "Upload une photo depuis ton appareil ou colle une URL d'image. L'aperçu se met à jour instantanément.",
      stepTo: 2
    },
    {
      target: "#field-bio",
      title: "Ta bio",
      body: "Une courte description qui apparaît sous ton nom sur ton profil public. 160 caractères maximum.",
      stepTo: 2
    },
    {
      target: "#field-color",
      title: "Thème Plinkk",
      body: "Choisis un thème Plinkk pour personnaliser les couleurs de tes boutons et badges. Tu pourras le changer à tout moment depuis le dashboard.",
      stepTo: 2
    }
  ] as const;

  let currentStep = $state(1);
  let displayName = $state("");
  let slug = $state("");
  let slugManual = $state(false);
  let category = $state("");
  let avatarUrl = $state("");
  let avatarLoadError = $state(false);
  let bio = $state("");
  let themeIndex = $state(0);
  let accentColor = $state("#7289DA");
  let firstLinkTitle = $state("");
  let firstLinkUrl = $state("");
  let firstLinkIcon = $state("");
  let firstLinkIconName = $state("");

  let slugStatus = $state<"idle" | "checking" | "valid" | "invalid">("idle");
  let slugMsg = $state("");
  let slugOk = $state(false);

  let savedIndicator = $state(false);
  let avatarUploading = $state(false);
  let avatarUploadStatus = $state("");
  let submitting = $state(false);
  let completedSuccess = $state(false);

  let shakeDisplayName = $state(false);
  let shakeSlug = $state(false);

  let avatarFileInput = $state<HTMLInputElement | null>(null);
  let linkIconFileInput = $state<HTMLInputElement | null>(null);

  // Guided tour state
  let tourIdx = $state(-1);
  let tourRect = $state<{ top: number; left: number; width: number; height: number } | null>(null);
  let tourCardPos = $state<{ top: number; left: number }>({ top: 100, left: 20 });

  let saveTimer: ReturnType<typeof setTimeout> | null = null;
  let slugTimer: ReturnType<typeof setTimeout> | null = null;

  let initials = $derived(
    displayName
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0]?.toUpperCase() || "")
      .join("") || "?"
  );

  let previewSlug = $derived(
    (slug || "ton-nom").slice(0, 16) + ((slug || "").length > 16 ? "…" : "")
  );

  let selectedCategoryLabel = $derived(
    CATEGORIES.find((c) => c.v === category)?.l || ""
  );

  let progressWidth = $derived(
    currentStep === 1 ? "33%" : currentStep === 2 ? "66%" : "100%"
  );

  function toSlug(val: string): string {
    return val
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "");
  }

  $effect(() => {
    const d = data.draft || {};
    currentStep = data.step || 1;
    displayName = d.displayName || "";
    slug = d.slug || "";
    slugManual = Boolean(d.slug);
    category = d.category || "";
    avatarUrl = d.avatarUrl || "";
    bio = d.bio || "";
    themeIndex = typeof d.themeIndex === "number" ? d.themeIndex : 0;
    accentColor = d.accentColor || PLINKK_THEMES[themeIndex]?.btn || "#7289DA";
    firstLinkTitle = d.firstLinkTitle || "";
    firstLinkUrl = d.firstLinkUrl || "";
    firstLinkIcon = d.firstLinkIcon || "";

    if (firstLinkIcon) {
      const match = LINK_ICONS.find((i) => i.url === firstLinkIcon);
      firstLinkIconName = match
        ? match.name
        : firstLinkIcon.includes("/")
          ? firstLinkIcon.split("/").pop() || "Icône custom"
          : "Icône custom";
    }
  });

  onMount(() => {
    if (slug) {
      void checkSlugAvailability(slug);
    }

    const onVisChange = () => {
      if (document.visibilityState === "hidden") {
        void saveDraft();
      }
    };
    const onResize = () => {
      if (tourIdx >= 0 && tourIdx < TOUR_STEPS.length) {
        positionTour(TOUR_STEPS[tourIdx]);
      }
    };

    document.addEventListener("visibilitychange", onVisChange);
    window.addEventListener("resize", onResize);
    return () => {
      document.removeEventListener("visibilitychange", onVisChange);
      window.removeEventListener("resize", onResize);
      if (saveTimer) clearTimeout(saveTimer);
      if (slugTimer) clearTimeout(slugTimer);
    };
  });

  async function checkSlugAvailability(val: string) {
    if (!val || val.length < 2) {
      slugStatus = "idle";
      slugMsg = val.length === 1 ? "Trop court (2 caractères min)" : "";
      slugOk = false;
      return;
    }

    slugStatus = "checking";
    try {
      const r = await fetch(`/onboarding/check-slug?slug=${encodeURIComponent(val)}`);
      const d = await r.json();
      if (d.available) {
        slugStatus = "valid";
        slugMsg = "";
        slugOk = true;
      } else {
        slugStatus = "invalid";
        slugOk = false;
        const msgs: Record<string, string> = {
          too_short: "Trop court",
          too_long: "Trop long (max 30)",
          reserved: "URL réservée",
          taken: "Déjà pris — essaie une variante"
        };
        slugMsg = msgs[d.reason] || "Indisponible";
      }
    } catch {
      slugStatus = "idle";
      slugOk = false;
    }
  }

  function handleDisplayNameInput() {
    if (!slugManual) {
      const generated = toSlug(displayName);
      slug = generated;
      slugOk = false;
      if (slugTimer) clearTimeout(slugTimer);
      slugTimer = setTimeout(() => {
        void checkSlugAvailability(generated);
      }, 300);
    }
    scheduleSave();
  }

  function handleSlugInput() {
    slugManual = true;
    slugOk = false;
    if (slugTimer) clearTimeout(slugTimer);
    slugTimer = setTimeout(() => {
      void checkSlugAvailability(slug);
    }, 480);
    scheduleSave();
  }

  function regenerateSlug() {
    const trimmed = displayName.trim();
    if (!trimmed) {
      toast.show("Remplis d'abord le nom d'affichage.", "error");
      return;
    }
    const generated = toSlug(trimmed);
    slug = generated;
    slugManual = false;
    slugOk = false;
    void checkSlugAvailability(generated);
    scheduleSave();
    toast.show("URL régénérée !", "success");
  }

  function scheduleSave() {
    if (saveTimer) clearTimeout(saveTimer);
    saveTimer = setTimeout(() => {
      void saveDraft();
    }, 900);
  }

  async function saveDraft() {
    try {
      await fetch("/onboarding/draft", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          step: currentStep,
          displayName,
          slug,
          category,
          bio,
          accentColor,
          themeIndex,
          avatarUrl,
          firstLinkTitle,
          firstLinkUrl,
          firstLinkIcon
        })
      });
      savedIndicator = true;
      setTimeout(() => {
        savedIndicator = false;
      }, 2200);
    } catch {
      // ignore background draft save error
    }
  }

  function validateStep(n: number): boolean {
    if (n === 1) {
      if (!displayName.trim()) {
        shakeDisplayName = true;
        setTimeout(() => (shakeDisplayName = false), 600);
        toast.show("Le nom d'affichage est requis.", "error");
        return false;
      }
      if (!slug.trim() || !slugOk) {
        shakeSlug = true;
        setTimeout(() => (shakeSlug = false), 600);
        toast.show("Choisis une URL disponible.", "error");
        return false;
      }
    }
    return true;
  }

  function goStep(n: number) {
    if (n < 1 || n > 3) return;
    if (n > currentStep && !validateStep(currentStep)) return;
    currentStep = n;
    scheduleSave();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function handleAvatarUpload(e: Event) {
    const input = e.currentTarget as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    avatarUploading = true;
    avatarUploadStatus = "Envoi…";
    try {
      const fd = new FormData();
      fd.append("file", file);
      const r = await fetch("/api/me/upload?field=profileImage", {
        method: "POST",
        body: fd
      });
      const d = await r.json();
      if (!r.ok || !d.url) throw new Error(d.error || "upload_failed");
      avatarUrl = d.url;
      avatarLoadError = false;
      avatarUploadStatus = "Uploadé";
      scheduleSave();
      setTimeout(() => {
        avatarUploadStatus = "";
      }, 2500);
    } catch {
      avatarUploadStatus = "";
      toast.show("Erreur lors de l'upload de l'image.", "error");
    } finally {
      avatarUploading = false;
      input.value = "";
    }
  }

  function selectLinkIcon(name: string, url: string) {
    firstLinkIcon = url;
    firstLinkIconName = name;
    scheduleSave();
  }

  function handleLinkIconUpload(e: Event) {
    const input = e.currentTarget as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toast.show("Veuillez sélectionner une image.", "error");
      return;
    }
    const reader = new FileReader();
    reader.onload = (ev) => {
      const result = ev.target?.result;
      if (typeof result === "string") {
        firstLinkIcon = result;
        firstLinkIconName = file.name;
        scheduleSave();
      }
    };
    reader.readAsDataURL(file);
    input.value = "";
  }

  function clearLinkIcon() {
    firstLinkIcon = "";
    firstLinkIconName = "";
    scheduleSave();
  }

  async function completeOnboarding() {
    if (!displayName.trim()) {
      toast.show("Le nom d'affichage est requis.", "error");
      goStep(1);
      return;
    }
    if (!slug.trim() || slug.trim().length < 2) {
      toast.show("L'URL est trop courte (2 caractères min).", "error");
      goStep(1);
      return;
    }

    submitting = true;
    try {
      const res = await fetch("/onboarding/complete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          displayName,
          slug,
          category,
          bio,
          accentColor,
          themeIndex,
          avatarUrl,
          firstLinkTitle,
          firstLinkUrl,
          firstLinkIcon
        })
      });
      const json = await res.json();
      if (!res.ok) {
        submitting = false;
        const msgs: Record<string, string> = {
          slug_invalid: "Slug invalide.",
          slug_reserved: "URL réservée.",
          slug_taken: "URL déjà prise.",
          name_required: "Le nom d'affichage est requis.",
          email_not_verified: "Vérifie ton email avant de publier ton Plinkk."
        };
        toast.show(msgs[json.error] || "Une erreur est survenue.", "error");
        return;
      }

      completedSuccess = true;
      setTimeout(() => {
        window.location.href = json.redirect || "/?welcome=1";
      }, 2200);
    } catch {
      submitting = false;
      toast.show("Erreur réseau. Vérifie ta connexion.", "error");
    }
  }

  function startTour() {
    tourIdx = -1;
    nextTour();
  }

  function nextTour() {
    tourIdx += 1;
    if (tourIdx >= TOUR_STEPS.length) {
      endTour();
      return;
    }
    const step = TOUR_STEPS[tourIdx];
    if (step.stepTo !== currentStep) {
      currentStep = step.stepTo;
      setTimeout(() => positionTour(step), 120);
    } else {
      positionTour(step);
    }
  }

  function prevTour() {
    if (tourIdx <= 0) {
      endTour();
      return;
    }
    tourIdx -= 2;
    nextTour();
  }

  function endTour() {
    tourIdx = -1;
    tourRect = null;
  }

  function positionTour(step: (typeof TOUR_STEPS)[number]) {
    const target = document.querySelector(step.target);
    if (!target) {
      nextTour();
      return;
    }
    target.scrollIntoView({ behavior: "smooth", block: "nearest" });
    setTimeout(() => {
      const r = target.getBoundingClientRect();
      const pad = 8;
      tourRect = {
        top: r.top - pad,
        left: r.left - pad,
        width: r.width + pad * 2,
        height: r.height + pad * 2
      };

      const cardW = 288;
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      if (r.right + cardW + 24 < vw) {
        tourCardPos = {
          left: r.right + 16,
          top: Math.max(12, Math.min(r.top + r.height / 2 - 80, vh - 190))
        };
      } else if (r.top - 190 > 0) {
        tourCardPos = {
          left: Math.max(12, Math.min(r.left + r.width / 2 - cardW / 2, vw - cardW - 12)),
          top: r.top - 180
        };
      } else {
        tourCardPos = {
          left: Math.max(12, Math.min(r.left + r.width / 2 - cardW / 2, vw - cardW - 12)),
          top: Math.min(r.bottom + 16, vh - 190)
        };
      }
    }, 140);
  }
</script>

<svelte:head>
  <title>Bienvenue sur Plinkk ! — Configuration de votre profil</title>
</svelte:head>

<div class="fixed inset-0 pointer-events-none overflow-hidden">
  <div class="blob absolute -top-60 -left-60 w-150 h-150 bg-violet-700/10 rounded-full blur-3xl"></div>
  <div class="blob-delayed absolute -bottom-60 -right-60 w-150 h-150 bg-indigo-700/10 rounded-full blur-3xl"></div>
</div>

<div class="relative min-h-screen bg-slate-950 text-white flex flex-col lg:flex-row">
  <!-- Left: Form -->
  <div class="flex-1 flex flex-col items-center justify-center px-4 py-8 sm:py-12 lg:py-16">
    <div class="w-full max-w-md">
      <!-- Header -->
      <div class="flex items-center gap-2.5 mb-7">
        <img
          src="https://cdn.plinkk.fr/plinkk-image/logo.svg"
          alt="Plinkk"
          class="w-8 h-8 rounded-xl"
        />
        <span class="font-bold text-lg">Plinkk</span>
        <span
          class="ml-auto text-xs text-emerald-400 flex items-center gap-1 transition-opacity duration-300 {savedIndicator
            ? 'opacity-100'
            : 'opacity-0'}"
        >
          ✓ Sauvegardé
        </span>
      </div>

      <!-- Progress -->
      <div class="mb-6">
        <div class="flex items-center justify-between mb-2">
          <span class="text-xs font-medium text-slate-400">Étape {currentStep} sur 3</span>
          <button
            type="button"
            onclick={startTour}
            class="text-xs text-violet-400 hover:text-violet-300 flex items-center gap-1 transition-colors"
          >
            <svg class="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            Guide
          </button>
        </div>
        <div class="h-1 bg-slate-800 rounded-full overflow-hidden">
          <div
            class="h-full rounded-full bg-linear-to-r from-violet-500 to-indigo-500 transition-all duration-300"
            style="width: {progressWidth}"
          ></div>
        </div>
      </div>

      <!-- Card -->
      <div class="bg-slate-900/80 backdrop-blur border border-slate-800 rounded-2xl shadow-2xl p-6">
        {#if currentStep === 1}
          <div class="space-y-4">
            <div class="mb-4">
              <h1 class="text-xl font-bold mb-1">Qui es-tu ? 👋</h1>
              <p class="text-sm text-slate-400">Nomme ton espace et choisis ton URL unique.</p>
            </div>

            <div id="field-displayName">
              <label for="displayName" class="block text-sm font-medium text-slate-300 mb-1.5">
                Nom d'affichage <span class="text-rose-400">*</span>
              </label>
              <input
                id="displayName"
                type="text"
                maxlength="50"
                placeholder="Ex : Sophie Martin"
                autocomplete="name"
                bind:value={displayName}
                oninput={handleDisplayNameInput}
                class="w-full bg-slate-800/70 border {shakeDisplayName
                  ? 'border-rose-500 animate-shake'
                  : 'border-slate-600/60 focus:border-violet-500'} text-white placeholder-slate-500 rounded-xl px-4 py-2.5 text-sm outline-none transition-colors"
              />
            </div>

            <div id="field-slug">
              <label for="slugInput" class="block text-sm font-medium text-slate-300 mb-1.5">
                Ton URL Plinkk <span class="text-rose-400">*</span>
              </label>
              <div
                class="flex items-center bg-slate-800/70 border rounded-xl overflow-hidden transition-colors {shakeSlug
                  ? 'border-rose-500 animate-shake'
                  : slugStatus === 'valid'
                    ? 'border-emerald-500'
                    : slugStatus === 'invalid'
                      ? 'border-rose-500'
                      : 'border-slate-600/60 focus-within:border-violet-500'}"
              >
                <span class="pl-3.5 pr-1 text-slate-500 text-sm select-none shrink-0">
                  plinkk.fr/
                </span>
                <input
                  id="slugInput"
                  type="text"
                  maxlength="30"
                  placeholder="mon-nom"
                  bind:value={slug}
                  oninput={handleSlugInput}
                  class="min-w-0 flex-1 bg-transparent py-2.5 pr-2 text-sm text-white font-mono placeholder-slate-500 outline-none"
                />
                <div class="flex items-center gap-1.5 pr-2.5 shrink-0">
                  {#if slugStatus === "checking"}
                    <svg class="w-4 h-4 text-slate-400 animate-spin" viewBox="0 0 24 24" fill="none">
                      <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4" />
                      <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                    </svg>
                  {:else if slugStatus === "valid"}
                    <span class="text-emerald-400 text-sm font-bold">✓</span>
                  {:else if slugStatus === "invalid"}
                    <span class="text-rose-400 text-sm font-bold">✕</span>
                  {/if}
                  <button
                    type="button"
                    onclick={regenerateSlug}
                    title="Régénérer le slug depuis le nom"
                    class="px-2 py-1 rounded text-xs font-medium bg-violet-600/20 hover:bg-violet-600/35 text-violet-300 transition-colors"
                  >
                    ↻
                  </button>
                </div>
              </div>
              <p class="text-xs mt-1.5 min-h-[16px] {slugStatus === 'invalid' ? 'text-rose-400' : 'text-slate-500'}">
                {slugMsg}
              </p>
            </div>

            <div id="field-category">
              <p class="block text-sm font-medium text-slate-300 mb-2">Catégorie</p>
              <div class="grid grid-cols-3 gap-2">
                {#each CATEGORIES as cat}
                  <button
                    type="button"
                    onclick={() => {
                      category = category === cat.v ? "" : cat.v;
                      scheduleSave();
                    }}
                    class="rounded-xl p-2.5 text-left border transition-colors {category === cat.v
                      ? 'border-violet-500 bg-violet-500/15 text-white'
                      : 'border-slate-700 bg-slate-800/60 text-slate-300 hover:border-slate-500'}"
                  >
                    <span class="block text-xs font-medium">{cat.l}</span>
                  </button>
                {/each}
              </div>
            </div>

            <button
              type="button"
              onclick={() => goStep(2)}
              class="w-full bg-violet-600 hover:bg-violet-500 text-white font-semibold rounded-xl py-3 text-sm transition-colors flex items-center justify-center gap-2 mt-2"
            >
              Suivant
              <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7" />
              </svg>
            </button>
          </div>
        {:else if currentStep === 2}
          <div class="space-y-4">
            <div class="mb-4">
              <h1 class="text-xl font-bold mb-1">Ton style ✨</h1>
              <p class="text-sm text-slate-400">Personnalise l'apparence de ton profil.</p>
            </div>

            <div id="field-avatar">
              <label for="avatarUrl" class="block text-sm font-medium text-slate-300 mb-2">
                Avatar
              </label>
              <div class="flex items-center gap-3">
                <div
                  class="w-14 h-14 rounded-2xl bg-slate-800 border-2 overflow-hidden flex items-center justify-center shrink-0"
                  style="border-color: {accentColor}"
                >
                  {#if avatarUrl && !avatarLoadError}
                    <img
                      src={avatarUrl}
                      alt="Avatar"
                      class="w-full h-full object-cover"
                      onerror={() => (avatarLoadError = true)}
                    />
                  {:else}
                    <span class="text-lg font-bold text-slate-400">{initials}</span>
                  {/if}
                </div>
                <div class="flex-1 min-w-0 flex flex-col gap-2">
                  <div class="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={avatarUploading}
                      onclick={() => avatarFileInput?.click()}
                      class="px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 hover:border-violet-500 text-xs font-medium text-slate-300 hover:text-white transition-all whitespace-nowrap disabled:opacity-50"
                    >
                      {avatarUploading ? "Upload..." : "Uploader"}
                    </button>
                    <input
                      bind:this={avatarFileInput}
                      type="file"
                      accept="image/*"
                      class="hidden"
                      onchange={handleAvatarUpload}
                    />
                    {#if avatarUploadStatus}
                      <span class="text-xs text-emerald-400">{avatarUploadStatus}</span>
                    {/if}
                  </div>
                  <input
                    id="avatarUrl"
                    type="url"
                    placeholder="ou colle une URL…"
                    bind:value={avatarUrl}
                    oninput={() => {
                      avatarLoadError = false;
                      scheduleSave();
                    }}
                    class="w-full bg-slate-800/70 border border-slate-600/60 focus:border-violet-500 text-white placeholder-slate-500 rounded-xl px-3 py-2 text-sm outline-none"
                  />
                </div>
              </div>
            </div>

            <div id="field-bio">
              <label for="bioInput" class="block text-sm font-medium text-slate-300 mb-1.5">
                Bio <span class="text-slate-500 font-normal">(optionnel)</span>
              </label>
              <textarea
                id="bioInput"
                rows="3"
                maxlength="160"
                placeholder="Dis quelque chose sur toi…"
                bind:value={bio}
                oninput={scheduleSave}
                class="w-full bg-slate-800/70 border border-slate-600/60 focus:border-violet-500 text-white placeholder-slate-500 rounded-xl px-4 py-2.5 text-sm outline-none resize-none"
              ></textarea>
              <p class="text-right text-xs text-slate-500 mt-1">{bio.length}/160</p>
            </div>

            <div id="field-color">
              <p class="block text-sm font-medium text-slate-300 mb-2">Thème Plinkk</p>
              <div class="grid grid-cols-5 gap-1.5">
                {#each PLINKK_THEMES as t, i}
                  <button
                    type="button"
                    onclick={() => {
                      themeIndex = i;
                      accentColor = t.btn;
                      scheduleSave();
                    }}
                    class="flex flex-col items-center gap-1 py-2 px-1 rounded-xl border transition-all {themeIndex === i
                      ? 'border-violet-500 bg-violet-500/15'
                      : 'border-slate-700 hover:border-slate-500'}"
                  >
                    <div class="w-5 h-5 rounded-full" style="background: {t.btn}"></div>
                    <span class="text-[10px] text-slate-400 truncate w-full text-center leading-tight">
                      {t.name}
                    </span>
                  </button>
                {/each}
              </div>
            </div>

            <div class="flex gap-3 pt-1">
              <button
                type="button"
                onclick={() => goStep(1)}
                class="flex-1 border border-slate-700 hover:border-slate-600 text-slate-300 font-medium rounded-xl py-3 text-sm transition-colors"
              >
                Retour
              </button>
              <button
                type="button"
                onclick={() => goStep(3)}
                class="flex-1 bg-violet-600 hover:bg-violet-500 text-white font-semibold rounded-xl py-3 text-sm transition-colors flex items-center justify-center gap-2"
              >
                Suivant
                <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7" />
                </svg>
              </button>
            </div>
          </div>
        {:else}
          <div class="space-y-4">
            <div class="mb-4">
              <h1 class="text-xl font-bold mb-1">Ton premier lien 🔗</h1>
              <p class="text-sm text-slate-400">
                Ajoute un lien vers tes réseaux ou ton site (optionnel).
              </p>
            </div>

            <div>
              <label for="firstLinkTitle" class="block text-sm font-medium text-slate-300 mb-1.5">
                Titre du lien <span class="text-slate-500 font-normal">(optionnel)</span>
              </label>
              <input
                id="firstLinkTitle"
                type="text"
                maxlength="80"
                placeholder="Ex : Mon Instagram, Mon Site Web…"
                bind:value={firstLinkTitle}
                oninput={scheduleSave}
                class="w-full bg-slate-800/70 border border-slate-600/60 focus:border-violet-500 text-white placeholder-slate-500 rounded-xl px-4 py-2.5 text-sm outline-none"
              />
            </div>

            <div>
              <label for="firstLinkUrl" class="block text-sm font-medium text-slate-300 mb-1.5">
                URL du lien <span class="text-slate-500 font-normal">(optionnel)</span>
              </label>
              <input
                id="firstLinkUrl"
                type="url"
                maxlength="500"
                placeholder="https://…"
                bind:value={firstLinkUrl}
                oninput={scheduleSave}
                class="w-full bg-slate-800/70 border border-slate-600/60 focus:border-violet-500 text-white placeholder-slate-500 rounded-xl px-4 py-2.5 text-sm outline-none"
              />
            </div>

            <div>
              <p class="block text-sm font-medium text-slate-300 mb-2">
                Icône du lien <span class="text-slate-500 font-normal">(optionnel)</span>
              </p>
              <p class="text-xs text-slate-500 mb-2">Réseaux populaires :</p>
              <div class="grid grid-cols-4 gap-2 mb-3">
                {#each LINK_ICONS as icon}
                  <button
                    type="button"
                    onclick={() => selectLinkIcon(icon.name, icon.url)}
                    class="flex flex-col items-center gap-1 p-2 rounded-lg border-2 transition-all {firstLinkIcon === icon.url
                      ? 'border-violet-500 bg-violet-500/15'
                      : 'border-slate-700 hover:border-violet-500'}"
                  >
                    <img src={icon.url} alt={icon.name} class="w-5 h-5 library-link-icon" />
                    <span class="text-[10px] text-slate-400">{icon.name}</span>
                  </button>
                {/each}
              </div>

              <div class="flex gap-2">
                <button
                  type="button"
                  onclick={() => linkIconFileInput?.click()}
                  class="flex-1 px-3 py-2 rounded-lg bg-slate-800 border border-slate-700 hover:border-violet-500 text-xs font-medium text-slate-300 hover:text-white transition-all"
                >
                  Image custom
                </button>
                {#if firstLinkIcon}
                  <button
                    type="button"
                    aria-label="Supprimer l'icône"
                    onclick={clearLinkIcon}
                    class="px-3 py-2 rounded-lg bg-slate-800 border border-slate-700 hover:border-rose-500 text-xs text-slate-400 hover:text-rose-400 transition-all"
                  >
                    ✕
                  </button>
                {/if}
              </div>
              <input
                bind:this={linkIconFileInput}
                type="file"
                accept="image/*"
                class="hidden"
                onchange={handleLinkIconUpload}
              />

              {#if firstLinkIcon}
                <div class="mt-3 flex items-center gap-2 p-2 rounded-lg bg-slate-800/70">
                  <img
                    src={firstLinkIcon}
                    alt="Aperçu icône"
                    class="w-6 h-6 object-contain {firstLinkIcon.includes('simple-icons@') ? 'library-link-icon' : ''}"
                  />
                  <span class="text-xs text-slate-300 flex-1 truncate">{firstLinkIconName}</span>
                </div>
              {/if}
            </div>

            <div class="flex gap-3 pt-1">
              <button
                type="button"
                onclick={() => goStep(2)}
                class="flex-1 border border-slate-700 hover:border-slate-600 text-slate-300 font-medium rounded-xl py-3 text-sm transition-colors"
              >
                Retour
              </button>
              <button
                type="button"
                disabled={submitting}
                onclick={completeOnboarding}
                class="flex-1 bg-linear-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 disabled:opacity-60 text-white font-bold rounded-xl py-3 text-sm transition-all flex items-center justify-center gap-2"
              >
                {#if submitting}
                  <svg class="w-4 h-4 animate-spin" viewBox="0 0 24 24" fill="none">
                    <circle class="opacity-25" cx="12" cy="12" r="10" stroke="white" stroke-width="4" />
                    <path class="opacity-75" fill="white" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                  </svg>
                  <span>Création…</span>
                {:else}
                  <span>Créer mon Plinkk 🚀</span>
                {/if}
              </button>
            </div>
          </div>
        {/if}
      </div>
    </div>
  </div>

  <!-- Right: Live Preview (desktop) -->
  <div class="hidden lg:flex flex-col items-center justify-center w-[340px] xl:w-[400px] shrink-0 px-8 py-16 border-l border-slate-800/60 bg-slate-950/50">
    <p class="text-xs font-medium text-slate-500 uppercase tracking-wider mb-6">
      Aperçu en direct
    </p>

    <div class="w-[210px] rounded-[28px] border-2 border-slate-600/40 bg-slate-900 overflow-hidden shadow-2xl shadow-violet-500/10">
      <div class="bg-slate-900 px-4 py-2 flex items-center justify-between">
        <span class="text-xs text-slate-500 font-mono truncate max-w-[125px]">
          plinkk.fr/{previewSlug}
        </span>
        <div class="flex gap-1 shrink-0">
          <div class="w-1.5 h-1.5 rounded-full bg-slate-600"></div>
          <div class="w-1.5 h-1.5 rounded-full bg-slate-600"></div>
          <div class="w-1.5 h-1.5 rounded-full bg-slate-600"></div>
        </div>
      </div>

      <div class="p-4 bg-linear-to-br from-slate-900 to-indigo-950">
        <div class="flex flex-col items-center mb-4 pt-2">
          <div
            class="w-16 h-16 rounded-2xl mb-3 overflow-hidden flex items-center justify-center border-2 bg-slate-800"
            style="border-color: {accentColor}"
          >
            {#if avatarUrl && !avatarLoadError}
              <img src={avatarUrl} alt="Aperçu avatar" class="w-full h-full object-cover" />
            {:else}
              <span class="text-xl font-bold text-slate-400">{initials}</span>
            {/if}
          </div>

          <p class="text-sm font-bold text-white text-center leading-tight wrap-break-word max-w-full">
            {displayName || "Ton nom"}
          </p>

          {#if bio}
            <p class="text-xs text-slate-400 text-center mt-1 leading-relaxed px-2 wrap-break-word max-w-full">
              {bio.slice(0, 80)}
            </p>
          {/if}

          {#if selectedCategoryLabel}
            <div
              class="mt-2 px-2.5 py-0.5 rounded-full text-xs font-medium text-white"
              style="background: {accentColor}"
            >
              {selectedCategoryLabel}
            </div>
          {/if}
        </div>

        {#if firstLinkTitle}
          <div
            class="rounded-xl p-2.5 mb-2 text-center text-xs font-semibold text-white truncate"
            style="background: {accentColor}"
          >
            {firstLinkTitle}
          </div>
        {/if}

        <div class="space-y-2 opacity-25">
          <div class="rounded-xl h-8 bg-slate-700"></div>
          <div class="rounded-xl h-8 bg-slate-700"></div>
        </div>
      </div>
    </div>

    <p class="text-xs text-slate-500 mt-5 text-center max-w-[190px] leading-relaxed">
      Aperçu temps réel de ton profil public.
    </p>
  </div>
</div>

<!-- Guided Tour Overlay -->
{#if tourIdx >= 0 && tourIdx < TOUR_STEPS.length && tourRect}
  <button
    type="button"
    aria-label="Fermer le guide"
    onclick={endTour}
    class="fixed inset-0 z-40 bg-transparent cursor-default"
  ></button>
  <div
    class="fixed z-50 pointer-events-none rounded-xl border-2 border-violet-500 shadow-[0_0_0_4000px_rgba(0,0,0,0.72)] transition-all duration-300"
    style="top: {tourRect.top}px; left: {tourRect.left}px; width: {tourRect.width}px; height: {tourRect.height}px;"
  ></div>
  <div
    class="fixed z-50 w-72 bg-linear-to-br from-slate-800 to-slate-900 border border-violet-500/40 rounded-2xl p-4 shadow-2xl"
    style="top: {tourCardPos.top}px; left: {tourCardPos.left}px;"
  >
    <div class="flex items-start justify-between gap-2 mb-2">
      <p class="text-sm font-bold text-slate-100">{TOUR_STEPS[tourIdx].title}</p>
      <button
        type="button"
        aria-label="Fermer"
        onclick={endTour}
        class="text-slate-400 hover:text-white text-sm leading-none px-1"
      >
        ✕
      </button>
    </div>
    <p class="text-xs text-slate-300 leading-relaxed mb-4">{TOUR_STEPS[tourIdx].body}</p>
    <div class="flex items-center justify-between">
      <div class="flex gap-1.5">
        {#each TOUR_STEPS as _, idx}
          <span
            class="w-1.5 h-1.5 rounded-full {idx === tourIdx ? 'bg-violet-400' : 'bg-slate-600'}"
          ></span>
        {/each}
      </div>
      <div class="flex gap-3 text-xs">
        {#if tourIdx > 0}
          <button type="button" onclick={prevTour} class="text-slate-400 hover:text-white">
            ← Préc.
          </button>
        {/if}
        <button type="button" onclick={nextTour} class="text-violet-400 hover:text-violet-300 font-semibold">
          {tourIdx === TOUR_STEPS.length - 1 ? "Terminer" : "Suivant →"}
        </button>
      </div>
    </div>
  </div>
{/if}

<!-- Completion Celebration Overlay -->
{#if completedSuccess}
  <div class="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-4">
    <div class="text-center space-y-3 animate-pop-in">
      <div class="text-6xl">🎉</div>
      <h2 class="text-2xl font-extrabold text-white">Ton Plinkk est créé !</h2>
      <p class="text-sm text-violet-300">Redirection dans un instant…</p>
    </div>
  </div>
{/if}

<style>
  @keyframes blobFloat {
    0%, 100% { border-radius: 60% 40% 30% 70%/60% 30% 70% 40%; }
    50% { border-radius: 30% 60% 70% 40%/50% 60% 30% 60%; }
  }
  .blob {
    animation: blobFloat 9s ease-in-out infinite;
  }
  .blob-delayed {
    animation: blobFloat 9s ease-in-out infinite;
    animation-delay: 4.5s;
  }
  .library-link-icon {
    filter: brightness(0) invert(1);
    opacity: 0.95;
  }
  @keyframes shake {
    0%, 100% { transform: translateX(0); }
    25% { transform: translateX(-4px); }
    75% { transform: translateX(4px); }
  }
  .animate-shake {
    animation: shake 0.3s ease;
  }
  @keyframes popIn {
    from { opacity: 0; transform: scale(0.92); }
    to { opacity: 1; transform: scale(1); }
  }
  .animate-pop-in {
    animation: popIn 0.35s ease forwards;
  }
</style>
