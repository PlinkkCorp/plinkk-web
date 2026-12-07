<script lang="ts">
  import { onMount } from "svelte";
  import { Button, FormInput, FormTextarea } from "@kotbo/ui";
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
      body: "Ta catégorie s'affiche en badge sous ton nom, dans ta couleur d'accent.",
      stepTo: 1
    },
    {
      target: "#field-avatar",
      title: "Ton avatar",
      body: "Envoie une photo depuis ton appareil ou colle une URL d'image. L'aperçu se met à jour en direct.",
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
          taken: "Déjà pris. Essaie une variante"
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
  <title>Configurer votre profil | Plinkk</title>
</svelte:head>

<div class="relative min-h-screen bg-[#F7F7F8] dark:bg-[#09090B] text-[#111113] dark:text-[#FAFAFA] flex flex-col lg:flex-row overflow-x-clip">
  <!-- Left: Form -->
  <div class="flex-1 min-w-0 w-full flex flex-col items-center justify-center px-4 py-8 sm:py-12 lg:py-16">
    <div class="w-full max-w-md min-w-0">
      <!-- Header -->
      <div class="flex items-center gap-2.5 mb-7">
        <img
          src="https://cdn.plinkk.fr/plinkk-image/logo.svg"
          alt="Plinkk"
          class="w-8 h-8 rounded-lg border border-[#E4E4E7] dark:border-[#27272D] bg-[#FFFFFF] dark:bg-[#16161A] p-0.5"
        />
        <span class="font-bold text-lg tracking-[-0.025em] text-[#111113] dark:text-[#FAFAFA]">Plinkk</span>
        <span
          class="ml-auto text-xs text-[#15803D] dark:text-[#4ADE80] font-medium flex items-center gap-1 transition-opacity duration-300 {savedIndicator
            ? 'opacity-100'
            : 'opacity-0'}"
        >
          ✓ Sauvegardé
        </span>
      </div>

      <!-- Progress -->
      <div class="mb-6">
        <div class="flex items-center justify-between mb-2">
          <span class="text-xs font-medium text-[#52525B] dark:text-[#A1A1AA] tabular-nums">Étape {currentStep} sur 3</span>
          <button
            type="button"
            onclick={startTour}
            class="text-xs font-medium text-[#1D4ED8] dark:text-[#60A5FA] hover:text-[#1E40AF] dark:hover:text-[#93C5FD] flex items-center gap-1 transition-colors rounded-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB] dark:focus-visible:outline-[#3B82F6]"
          >
            <svg class="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            Guide
          </button>
        </div>
        <div class="h-1.5 bg-[#E4E4E7] dark:bg-[#27272D] rounded-md overflow-hidden">
          <div
            class="h-full rounded-md bg-[#2563EB] dark:bg-[#3B82F6] transition-all duration-300"
            style="width: {progressWidth}"
          ></div>
        </div>
      </div>

      <!-- Card -->
      <div class="bg-[#FFFFFF] dark:bg-[#16161A] border border-[#E4E4E7] dark:border-[#27272D] rounded-lg shadow-[0_1px_2px_rgba(17,17,19,0.04)] p-5 sm:p-6">
        {#if currentStep === 1}
          <div class="space-y-4">
            <div class="mb-4">
              <h1 class="text-xl font-semibold text-[#111113] dark:text-[#FAFAFA] tracking-[-0.02em] mb-1">Qui es-tu ? 👋</h1>
              <p class="text-sm text-[#52525B] dark:text-[#A1A1AA]">Choisis ton nom public et ton adresse Plinkk.</p>
            </div>

            <div id="field-displayName">
              <FormInput
                id="displayName"
                type="text"
                label="Nom d'affichage"
                required
                placeholder="Ex : Sophie Martin"
                autocomplete="name"
                bind:value={displayName}
                oninput={() => {
                  if (displayName.length > 50) displayName = displayName.slice(0, 50);
                  handleDisplayNameInput();
                }}
                className="w-full {shakeDisplayName ? 'border-[#B91C1C] dark:border-[#F87171] animate-shake' : ''}"
              />
            </div>

            <div id="field-slug">
              <label for="slugInput" class="block text-sm font-medium text-[#52525B] dark:text-[#A1A1AA] mb-1.5">
                Ton URL Plinkk <span class="text-[#B91C1C] dark:text-[#F87171]">*</span>
              </label>
              <div
                class="flex items-center bg-[#FFFFFF] dark:bg-[#111114] border rounded-md overflow-hidden transition-colors {shakeSlug
                  ? 'border-[#B91C1C] dark:border-[#F87171] animate-shake'
                  : slugStatus === 'valid'
                    ? 'border-[#15803D] dark:border-[#4ADE80]'
                    : slugStatus === 'invalid'
                      ? 'border-[#B91C1C] dark:border-[#F87171]'
                      : 'border-[#D4D4D8] dark:border-[#3F3F46] focus-within:border-[#2563EB] dark:focus-within:border-[#3B82F6] focus-within:ring-2 focus-within:ring-[#2563EB]/15 dark:focus-within:ring-[#3B82F6]/20'}"
              >
                <span class="pl-3.5 pr-1 text-[#71717A] text-sm select-none shrink-0">
                  plinkk.fr/
                </span>
                <input
                  id="slugInput"
                  type="text"
                  maxlength="30"
                  placeholder="mon-nom"
                  bind:value={slug}
                  oninput={handleSlugInput}
                  class="min-w-0 flex-1 bg-transparent py-2.5 pr-2 text-sm text-[#111113] dark:text-[#FAFAFA] placeholder-[#71717A] outline-none"
                />
                <div class="flex items-center gap-1.5 pr-2.5 shrink-0">
                  {#if slugStatus === "checking"}
                    <svg class="w-4 h-4 text-[#71717A] animate-spin" viewBox="0 0 24 24" fill="none">
                      <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4" />
                      <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                    </svg>
                  {:else if slugStatus === "valid"}
                    <span class="text-[#15803D] dark:text-[#4ADE80] text-sm font-bold">✓</span>
                  {:else if slugStatus === "invalid"}
                    <span class="text-[#B91C1C] dark:text-[#F87171] text-sm font-bold">✕</span>
                  {/if}
                  <button
                    type="button"
                    onclick={regenerateSlug}
                    title="Régénérer le slug depuis le nom"
                    class="px-2 py-1 rounded-md text-xs font-medium bg-[#EFF6FF] dark:bg-[#3B82F6]/[0.14] hover:bg-[#DBEAFE] dark:hover:bg-[#3B82F6]/25 text-[#1D4ED8] dark:text-[#60A5FA] transition-colors focus-visible:outline-2 focus-visible:outline-[#2563EB] dark:focus-visible:outline-[#3B82F6]"
                  >
                    ↻
                  </button>
                </div>
              </div>
              <p class="text-xs mt-1.5 min-h-[16px] {slugStatus === 'invalid' ? 'text-[#B91C1C] dark:text-[#F87171]' : 'text-[#71717A]'}">
                {slugMsg}
              </p>
            </div>

            <div id="field-category">
              <p class="block text-sm font-medium text-[#52525B] dark:text-[#A1A1AA] mb-2">Catégorie</p>
              <div class="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {#each CATEGORIES as cat}
                  <button
                    type="button"
                    onclick={() => {
                      category = category === cat.v ? "" : cat.v;
                      scheduleSave();
                    }}
                    class="rounded-md p-2.5 text-left border transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB] dark:focus-visible:outline-[#3B82F6] {category === cat.v
                      ? 'border-[#2563EB] dark:border-[#3B82F6] bg-[#EFF6FF] dark:bg-[#3B82F6]/[0.14] text-[#1D4ED8] dark:text-[#60A5FA]'
                      : 'border-[#E4E4E7] dark:border-[#27272D] bg-[#F7F7F8] dark:bg-[#111114] text-[#52525B] dark:text-[#A1A1AA] hover:border-[#D4D4D8] dark:hover:border-[#3F3F46] hover:text-[#111113] dark:hover:text-[#FAFAFA]'}"
                  >
                    <span class="block text-xs font-medium">{cat.l}</span>
                  </button>
                {/each}
              </div>
            </div>

            <Button
              type="button"
              variant="primary"
              fullWidth
              iconRight="arrow-right"
              onclick={() => goStep(2)}
              class="mt-2"
            >
              Suivant
            </Button>
          </div>
        {:else if currentStep === 2}
          <div class="space-y-4">
            <div class="mb-4">
              <h1 class="text-xl font-semibold text-[#111113] dark:text-[#FAFAFA] tracking-[-0.02em] mb-1">Ton style ✨</h1>
              <p class="text-sm text-[#52525B] dark:text-[#A1A1AA]">Ajoute un avatar, une bio et un thème.</p>
            </div>

            <div id="field-avatar">
              <label for="avatarUrl" class="block text-sm font-medium text-[#52525B] dark:text-[#A1A1AA] mb-2">
                Avatar
              </label>
              <div class="flex items-center gap-3">
                <div
                  class="w-14 h-14 rounded-lg bg-[#F7F7F8] dark:bg-[#111114] border-2 overflow-hidden flex items-center justify-center shrink-0"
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
                    <span class="text-lg font-bold text-[#71717A]">{initials}</span>
                  {/if}
                </div>
                <div class="flex-1 min-w-0 flex flex-col gap-2">
                  <div class="flex flex-wrap items-center gap-2">
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      disabled={avatarUploading}
                      loading={avatarUploading}
                      onclick={() => avatarFileInput?.click()}
                    >
                      {avatarUploading ? "Upload..." : "Uploader"}
                    </Button>
                    <input
                      bind:this={avatarFileInput}
                      type="file"
                      accept="image/*"
                      class="hidden"
                      onchange={handleAvatarUpload}
                    />
                    {#if avatarUploadStatus}
                      <span class="text-xs text-[#15803D] dark:text-[#4ADE80] font-medium">{avatarUploadStatus}</span>
                    {/if}
                  </div>
                  <FormInput
                    id="avatarUrl"
                    type="url"
                    placeholder="ou colle une URL…"
                    bind:value={avatarUrl}
                    oninput={() => {
                      avatarLoadError = false;
                      scheduleSave();
                    }}
                    className="w-full"
                  />
                </div>
              </div>
            </div>

            <div id="field-bio">
              <label for="bioInput" class="block text-sm font-medium text-[#52525B] dark:text-[#A1A1AA] mb-1.5">
                Bio <span class="text-[#71717A] font-normal">(optionnel)</span>
              </label>
              <FormTextarea
                id="bioInput"
                rows={3}
                placeholder="Présente-toi en une phrase…"
                bind:value={bio}
                oninput={() => {
                  if (bio.length > 160) bio = bio.slice(0, 160);
                  scheduleSave();
                }}
                className="w-full resize-none"
              />
              <p class="text-right text-xs text-[#71717A] mt-1 tabular-nums">{bio.length}/160</p>
            </div>

            <div id="field-color">
              <p class="block text-sm font-medium text-[#52525B] dark:text-[#A1A1AA] mb-2">Thème Plinkk</p>
              <div class="grid grid-cols-3 sm:grid-cols-5 gap-1.5">
                {#each PLINKK_THEMES as t, i}
                  <button
                    type="button"
                    onclick={() => {
                      themeIndex = i;
                      accentColor = t.btn;
                      scheduleSave();
                    }}
                    class="flex flex-col items-center gap-1 py-2 px-1 rounded-md border transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB] dark:focus-visible:outline-[#3B82F6] {themeIndex === i
                      ? 'border-[#2563EB] dark:border-[#3B82F6] bg-[#EFF6FF] dark:bg-[#3B82F6]/[0.14]'
                      : 'border-[#E4E4E7] dark:border-[#27272D] bg-[#F7F7F8] dark:bg-[#111114] hover:border-[#D4D4D8] dark:hover:border-[#3F3F46]'}"
                  >
                    <div class="w-5 h-5 rounded-full border border-black/10 dark:border-white/15" style="background: {t.btn}"></div>
                    <span class="text-[10px] text-[#52525B] dark:text-[#A1A1AA] truncate w-full text-center leading-tight">
                      {t.name}
                    </span>
                  </button>
                {/each}
              </div>
            </div>

            <div class="flex gap-3 pt-1">
              <Button type="button" variant="secondary" class="flex-1" onclick={() => goStep(1)}>
                Retour
              </Button>
              <Button
                type="button"
                variant="primary"
                class="flex-1"
                iconRight="arrow-right"
                onclick={() => goStep(3)}
              >
                Suivant
              </Button>
            </div>
          </div>
        {:else}
          <div class="space-y-4">
            <div class="mb-4">
              <h1 class="text-xl font-semibold text-[#111113] dark:text-[#FAFAFA] tracking-[-0.02em] mb-1">Ton premier lien 🔗</h1>
              <p class="text-sm text-[#52525B] dark:text-[#A1A1AA]">
                Ajoute ton premier lien (optionnel).
              </p>
            </div>

            <div>
              <label for="firstLinkTitle" class="block text-sm font-medium text-[#52525B] dark:text-[#A1A1AA] mb-1.5">
                Titre du lien <span class="text-[#71717A] font-normal">(optionnel)</span>
              </label>
              <FormInput
                id="firstLinkTitle"
                type="text"
                placeholder="Ex : Mon Instagram, Mon Site Web…"
                bind:value={firstLinkTitle}
                oninput={() => {
                  if (firstLinkTitle.length > 80) firstLinkTitle = firstLinkTitle.slice(0, 80);
                  scheduleSave();
                }}
                className="w-full"
              />
            </div>

            <div>
              <label for="firstLinkUrl" class="block text-sm font-medium text-[#52525B] dark:text-[#A1A1AA] mb-1.5">
                URL du lien <span class="text-[#71717A] font-normal">(optionnel)</span>
              </label>
              <FormInput
                id="firstLinkUrl"
                type="url"
                placeholder="https://…"
                bind:value={firstLinkUrl}
                oninput={() => {
                  if (firstLinkUrl.length > 500) firstLinkUrl = firstLinkUrl.slice(0, 500);
                  scheduleSave();
                }}
                className="w-full"
              />
            </div>

            <div>
              <p class="block text-sm font-medium text-[#52525B] dark:text-[#A1A1AA] mb-2">
                Icône du lien <span class="text-[#71717A] font-normal">(optionnel)</span>
              </p>
              <p class="text-xs text-[#71717A] mb-2">Réseaux populaires :</p>
              <div class="grid grid-cols-4 gap-2 mb-3">
                {#each LINK_ICONS as icon}
                  <button
                    type="button"
                    onclick={() => selectLinkIcon(icon.name, icon.url)}
                    class="flex flex-col items-center gap-1 p-2 rounded-md border transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB] dark:focus-visible:outline-[#3B82F6] {firstLinkIcon === icon.url
                      ? 'border-[#2563EB] dark:border-[#3B82F6] bg-[#EFF6FF] dark:bg-[#3B82F6]/[0.14]'
                      : 'border-[#E4E4E7] dark:border-[#27272D] bg-[#F7F7F8] dark:bg-[#111114] hover:border-[#D4D4D8] dark:hover:border-[#3F3F46]'}"
                  >
                    <img src={icon.url} alt={icon.name} class="w-5 h-5 library-link-icon" />
                    <span class="text-[10px] text-[#52525B] dark:text-[#A1A1AA] truncate w-full text-center">{icon.name}</span>
                  </button>
                {/each}
              </div>

              <div class="flex gap-2">
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  class="flex-1"
                  onclick={() => linkIconFileInput?.click()}
                >
                  Image custom
                </Button>
                {#if firstLinkIcon}
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    aria-label="Supprimer l'icône"
                    onclick={clearLinkIcon}
                  >
                    ✕
                  </Button>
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
                <div class="mt-3 flex items-center gap-2 p-2.5 rounded-md bg-[#F7F7F8] dark:bg-[#111114] border border-[#E4E4E7] dark:border-[#27272D]">
                  <img
                    src={firstLinkIcon}
                    alt="Aperçu icône"
                    class="w-6 h-6 object-contain {firstLinkIcon.includes('simple-icons@') ? 'library-link-icon' : ''}"
                  />
                  <span class="text-xs text-[#111113] dark:text-[#FAFAFA] flex-1 truncate">{firstLinkIconName}</span>
                </div>
              {/if}
            </div>

            <div class="flex gap-3 pt-1">
              <Button type="button" variant="secondary" class="flex-1" onclick={() => goStep(2)}>
                Retour
              </Button>
              <Button
                type="button"
                variant="primary"
                class="flex-1"
                loading={submitting}
                onclick={completeOnboarding}
              >
                {submitting ? "Création…" : "Créer mon Plinkk 🚀"}
              </Button>
            </div>
          </div>
        {/if}
      </div>
    </div>
  </div>

  <!-- Right: Live Preview (desktop) -->
  <div class="hidden lg:flex flex-col items-center justify-center w-[340px] xl:w-[400px] shrink-0 px-8 py-16 border-l border-[#E4E4E7] dark:border-[#27272D] bg-[#FFFFFF] dark:bg-[#111114]">
    <p class="text-xs font-medium text-[#71717A] mb-6">
      Aperçu en direct
    </p>

    <div class="w-[232px] rounded-lg border border-[#E4E4E7] dark:border-[#27272D] bg-[#FFFFFF] dark:bg-[#16161A] overflow-hidden shadow-lg shadow-black/[0.06] dark:shadow-black/40 p-5">
      <div class="flex flex-col items-center mb-4">
        <div
          class="w-16 h-16 rounded-full mb-3 overflow-hidden flex items-center justify-center border-2 bg-[#F7F7F8] dark:bg-[#111114]"
          style="border-color: {accentColor}"
        >
          {#if avatarUrl && !avatarLoadError}
            <img src={avatarUrl} alt="Aperçu avatar" class="w-full h-full object-cover" />
          {:else}
            <span class="text-xl font-bold text-[#71717A]">{initials}</span>
          {/if}
        </div>

        <p class="text-sm font-semibold text-[#111113] dark:text-[#FAFAFA] text-center leading-tight wrap-break-word max-w-full">
          {displayName || "Ton nom"}
        </p>

        <p class="text-[11px] text-[#71717A] mt-0.5 truncate max-w-full">
          plinkk.fr/{previewSlug}
        </p>

        {#if bio}
          <p class="text-xs text-[#52525B] dark:text-[#A1A1AA] text-center mt-2 leading-relaxed px-1 wrap-break-word max-w-full">
            {bio.slice(0, 80)}
          </p>
        {/if}

        {#if selectedCategoryLabel}
          <div
            class="mt-2.5 px-2.5 py-0.5 rounded-md text-xs font-medium text-[#FFFFFF]"
            style="background: {accentColor}"
          >
            {selectedCategoryLabel}
          </div>
        {/if}
      </div>

      {#if firstLinkTitle}
        <div
          class="rounded-md p-2.5 mb-2 text-center text-xs font-semibold text-[#FFFFFF] truncate"
          style="background: {accentColor}"
        >
          {firstLinkTitle}
        </div>
      {/if}

      <div class="space-y-2">
        <div class="rounded-md h-8 bg-[#F7F7F8] dark:bg-[#111114] border border-[#ECECEF] dark:border-[#27272D]"></div>
        <div class="rounded-md h-8 bg-[#F7F7F8] dark:bg-[#111114] border border-[#ECECEF] dark:border-[#27272D]"></div>
      </div>
    </div>

    <p class="text-xs text-[#71717A] mt-5 text-center max-w-[190px] leading-relaxed">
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
    class="fixed z-50 pointer-events-none rounded-lg border-2 border-[#2563EB] dark:border-[#3B82F6] shadow-[0_0_0_4000px_rgba(17,17,19,0.55)] transition-all duration-300"
    style="top: {tourRect.top}px; left: {tourRect.left}px; width: {tourRect.width}px; height: {tourRect.height}px;"
  ></div>
  <div
    class="fixed z-50 w-72 max-w-[calc(100vw-24px)] bg-[#FFFFFF] dark:bg-[#16161A] border border-[#E4E4E7] dark:border-[#27272D] rounded-lg p-4 shadow-xl shadow-black/15 dark:shadow-black/50"
    style="top: {tourCardPos.top}px; left: {tourCardPos.left}px;"
  >
    <div class="flex items-start justify-between gap-2 mb-2">
      <p class="text-sm font-semibold text-[#111113] dark:text-[#FAFAFA]">{TOUR_STEPS[tourIdx].title}</p>
      <button
        type="button"
        aria-label="Fermer"
        onclick={endTour}
        class="text-[#71717A] hover:text-[#111113] dark:hover:text-[#FAFAFA] text-sm leading-none px-1 rounded-md focus-visible:outline-2 focus-visible:outline-[#2563EB] dark:focus-visible:outline-[#3B82F6]"
      >
        ✕
      </button>
    </div>
    <p class="text-xs text-[#52525B] dark:text-[#A1A1AA] leading-relaxed mb-4">{TOUR_STEPS[tourIdx].body}</p>
    <div class="flex items-center justify-between">
      <div class="flex gap-1.5">
        {#each TOUR_STEPS as _, idx}
          <span
            class="w-1.5 h-1.5 rounded-full {idx === tourIdx ? 'bg-[#2563EB] dark:bg-[#3B82F6]' : 'bg-[#D4D4D8] dark:bg-[#3F3F46]'}"
          ></span>
        {/each}
      </div>
      <div class="flex gap-3 text-xs">
        {#if tourIdx > 0}
          <button type="button" onclick={prevTour} class="text-[#52525B] dark:text-[#A1A1AA] hover:text-[#111113] dark:hover:text-[#FAFAFA] rounded-md focus-visible:outline-2 focus-visible:outline-[#2563EB] dark:focus-visible:outline-[#3B82F6]">
            ← Préc.
          </button>
        {/if}
        <button type="button" onclick={nextTour} class="text-[#1D4ED8] dark:text-[#60A5FA] hover:text-[#1E40AF] dark:hover:text-[#93C5FD] font-semibold rounded-md focus-visible:outline-2 focus-visible:outline-[#2563EB] dark:focus-visible:outline-[#3B82F6]">
          {tourIdx === TOUR_STEPS.length - 1 ? "Terminer" : "Suivant →"}
        </button>
      </div>
    </div>
  </div>
{/if}

<!-- Completion Celebration Overlay -->
{#if completedSuccess}
  <div class="fixed inset-0 z-50 bg-[#111113]/50 backdrop-blur-sm flex items-center justify-center p-4">
    <div class="text-center space-y-3 animate-pop-in bg-[#FFFFFF] dark:bg-[#16161A] border border-[#E4E4E7] dark:border-[#27272D] rounded-lg px-8 py-10 shadow-xl">
      <div class="text-5xl">🎉</div>
      <h2 class="text-2xl font-bold tracking-[-0.025em] text-[#111113] dark:text-[#FAFAFA]">Ton Plinkk est créé !</h2>
      <p class="text-sm text-[#1D4ED8] dark:text-[#60A5FA] font-medium">Redirection dans un instant…</p>
    </div>
  </div>
{/if}

<style>
  .library-link-icon {
    opacity: 0.85;
  }
  :global(.dark) .library-link-icon {
    filter: brightness(0) invert(1);
    opacity: 0.9;
  }
  @media (prefers-reduced-motion: no-preference) {
    .animate-shake {
      animation: shake 0.3s ease;
    }
    .animate-pop-in {
      animation: popIn 0.35s ease forwards;
    }
  }
  @keyframes shake {
    0%, 100% { transform: translateX(0); }
    25% { transform: translateX(-4px); }
    75% { transform: translateX(4px); }
  }
  @keyframes popIn {
    from { opacity: 0; transform: scale(0.95); }
    to { opacity: 1; transform: scale(1); }
  }
</style>
