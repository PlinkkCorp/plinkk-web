<script lang="ts">
  import { onMount, tick } from "svelte";
  import { Button, RefreshButton, Tabs } from "@kotbo/ui";
  import ProfileSection from "$lib/components/editor/ProfileSection.svelte";
  import AppearanceSection from "$lib/components/editor/AppearanceSection.svelte";
  import BackgroundSection from "$lib/components/editor/BackgroundSection.svelte";
  import LinksSection from "$lib/components/editor/LinksSection.svelte";
  import LayoutSection from "$lib/components/editor/LayoutSection.svelte";
  import AnimationsSection from "$lib/components/editor/AnimationsSection.svelte";
  import StatusbarSection from "$lib/components/editor/StatusbarSection.svelte";
  import LinkModal from "$lib/components/editor/modals/LinkModal.svelte";
  import SocialIconModal from "$lib/components/editor/modals/SocialIconModal.svelte";

  export let data: any;

  let { plinkk, user, themes, pages, userLimits, categories } = data;
  let activeTab = "links";
  let showMobilePreview = false;
  let isSaving = false;
  let saveError = false;
  let lastSavedAt = new Date();

  // Modal State
  let showLinkModal = false;
  let editingLink: any = null;
  let showSocialIconModal = false;
  let editingSocialIcon: any = null;

  const tabs = [
    { id: "profile", label: "Profil", icon: "user" },
    { id: "links", label: "Liens", icon: "link" },
    { id: "appearance", label: "Apparence", icon: "palette" },
    { id: "background", label: "Fond", icon: "image" },
    { id: "animations", label: "Animations", icon: "zap" },
    { id: "status", label: "Statut", icon: "message-circle" },
    { id: "layout", label: "Disposition", icon: "layout-grid" },
  ];

  async function updatePlinkk(field: string, value: any) {
    isSaving = true;
    saveError = false;

    const formData = new FormData();
    formData.append("field", field);
    formData.append(
      "value",
      typeof value === "object" ? JSON.stringify(value) : value,
    );

    try {
      const res = await fetch(`?/update`, {
        method: "POST",
        body: formData,
      });

      if (res.ok) {
        const result = await res.json();
        lastSavedAt = new Date();
        syncToPreview();
      } else {
        saveError = true;
      }
    } catch (e) {
      console.error("Save failed", e);
      saveError = true;
    } finally {
      setTimeout(() => {
        isSaving = false;
      }, 500);
    }
  }

  async function handleAction(action: string, data: any) {
    isSaving = true;
    saveError = false;

    try {
      const res = await fetch(`?/${action}`, {
        method: "POST",
        body: objectToFormData(data),
        headers: {
          "x-sveltekit-action": "true",
          "content-type": "application/json",
        },
      });

      if (res.ok) {
        lastSavedAt = new Date();
        // Force data refresh
        window.location.reload(); // Simple way to refresh data for now, or use invalidateAll()
      } else {
        saveError = true;
      }
    } catch (e) {
      console.error("Action failed", e);
      saveError = true;
    } finally {
      isSaving = false;
    }
  }

  function handleAddLink() {
    editingLink = null;
    showLinkModal = true;
  }

  function handleEditLink(link: any) {
    editingLink = link;
    showLinkModal = true;
  }

  function handleDeleteLink(id: string) {
    if (confirm("Es-tu sûr de vouloir supprimer ce lien ?")) {
      handleAction("deleteLink", { id });
    }
  }

  function handleSaveLink(data: any) {
    handleAction("saveLink", data);
  }

  function handleAddSocialIcon() {
    editingSocialIcon = null;
    showSocialIconModal = true;
  }

  function handleEditSocialIcon(icon: any) {
    editingSocialIcon = icon;
    showSocialIconModal = true;
  }

  function handleDeleteSocialIcon(id: string) {
    if (confirm("Es-tu sûr de vouloir supprimer ce réseau social ?")) {
      handleAction("deleteSocialIcon", { id });
    }
  }

  function handleSaveSocialIcon(data: any) {
    handleAction("saveSocialIcon", data);
  }

  function handleAddLabel() {
    // handle adding label logic (e.g. open a modal or add directly)
    handleAction("addLabel", {});
  }

  function handleAddCategory() {
    // handle adding category logic
    handleAction("addCategory", { name: "Nouvelle catégorie" });
  }

  function syncToPreview() {
    const iframe = document.getElementById("preview") as HTMLIFrameElement;
    if (iframe && iframe.contentWindow) {
      iframe.contentWindow.postMessage(
        { type: "SYNC_CONFIG", config: plinkk },
        "*",
      );
    }
  }

  function objectToFormData(
    obj: Record<string, any>,
    formData = new FormData(),
    parentKey = "",
  ): FormData {
    for (const key in obj) {
      if (!Object.prototype.hasOwnProperty.call(obj, key)) continue;

      const value = obj[key];
      const propName = parentKey ? `${parentKey}[${key}]` : key;

      if (value === null || value === undefined) {
      } else if (value instanceof File || value instanceof Blob) {
        formData.append(propName, value);
      } else if (Array.isArray(value)) {
        value.forEach((item, index) => {
          if (
            typeof item === "object" &&
            !(item instanceof File) &&
            !(item instanceof Blob)
          ) {
            objectToFormData(item, formData, `${propName}[${index}]`);
          } else {
            formData.append(`${propName}[]`, item);
          }
        });
      } else if (typeof value === "object") {
        objectToFormData(value, formData, propName);
      } else {
        formData.append(propName, String(value));
      }
    }

    return formData;
  }

  onMount(() => {
    // Initial sync
    setTimeout(syncToPreview, 1000);
  });
</script>

<div class="flex flex-col min-h-full text-slate-200 overflow-x-clip min-w-0">
  <!-- HEADER -->
  <header
    class="min-h-16 shrink-0 border-b border-white/5 backdrop-blur-md flex flex-wrap items-center justify-between gap-2 sm:gap-4 px-3 sm:px-6 py-2.5 sm:py-0 z-20"
  >
    <div class="flex items-center gap-2 sm:gap-4 min-w-0 flex-1">
      <a
        href="/"
        class="p-2 rounded-lg hover:bg-white/5 transition-colors text-slate-400 hover:text-white shrink-0"
        aria-label="Retour au dashboard"
      >
        <svg
          class="w-5 h-5"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"><path d="M19 12H5M12 19l-7-7 7-7" /></svg
        >
      </a>
      <div class="h-6 w-px bg-white/10 shrink-0"></div>
      <div class="flex flex-col min-w-0 flex-1">
        <h1 class="text-sm font-semibold text-white truncate">
          {plinkk.slug || "Éditeur"}
        </h1>
        <div class="flex items-center gap-1.5 min-w-0">
          <div
            class="size-1.5 rounded-full shrink-0 {isSaving
              ? 'bg-amber-500 animate-pulse'
              : 'bg-emerald-500'}"
          ></div>
          <span
            class="text-[10px] text-slate-500 font-medium uppercase tracking-wider truncate"
          >
            {isSaving
              ? "Enregistrement..."
              : saveError
                ? "Erreur de sauvegarde"
                : "Modifications enregistrées"}
          </span>
        </div>
      </div>
      <!-- <div class="p-4 border-t border-white/5">
        <div class="p-3 rounded-xl bg-slate-900/50 border border-white/5">
          <div class="flex items-center justify-between mb-2">
            <span
              class="text-[10px] text-slate-500 font-bold uppercase tracking-widest"
              >Stockage</span
            >
            <span class="text-[10px] text-violet-400 font-mono">20%</span>
          </div>
          <div class="h-1 w-full bg-white/5 rounded-full overflow-hidden">
            <div
              class="h-full bg-violet-600 rounded-full"
              style="width: 20%"
            ></div>
          </div>
        </div>
      </div> -->
    </div>

    <div class="flex items-center gap-2 sm:gap-3 shrink-0 flex-wrap">
      <Button
        variant="secondary"
        size="sm"
        class="xl:hidden"
        onclick={() => (showMobilePreview = !showMobilePreview)}
      >
        {showMobilePreview ? "Éditeur" : "Aperçu"}
      </Button>
      <Button
        href="{data.frontendUrl}/p/{plinkk.slug || plinkk.id}"
        target="_blank"
        variant="secondary"
        size="sm"
        class="hidden sm:inline-flex"
      >
        Voir la page
      </Button>
      <Button variant="primary" size="sm" onclick={syncToPreview}>
        Publier
      </Button>
    </div>
  </header>

  <main
    class="grid grid-cols-1 xl:grid-cols-12 gap-6 lg:gap-8 p-4 sm:p-6 min-w-0"
  >
    <section class="xl:col-span-7 space-y-6 min-w-0 {showMobilePreview ? 'hidden xl:block' : 'block'}">
      <nav
        class="bg-slate-900 border border-slate-800 p-2 rounded-2xl overflow-x-auto scrollbar-hide min-w-0 max-w-full"
      >
        <Tabs
          {tabs}
          active={activeTab}
          onchange={(id) => (activeTab = id)}
          label="Sections de l'éditeur"
        />
      </nav>

      <div class="space-y-6">
        <div class="max-w-2xl mx-auto pb-20">
          {#if activeTab === "profile"}
            <ProfileSection
              {plinkk}
              {user}
              onupdate={(field, value) => updatePlinkk(field, value)}
            />
          {:else if activeTab === "links"}
            <LinksSection
              {plinkk}
              {categories}
              onupdate={(field, value) => updatePlinkk(field, value)}
              onaddLink={handleAddLink}
              oneditLink={handleEditLink}
              ondeleteLink={handleDeleteLink}
              onaddSocialIcon={handleAddSocialIcon}
              oneditSocialIcon={handleEditSocialIcon}
              ondeleteSocialIcon={handleDeleteSocialIcon}
              onaddCategory={handleAddCategory}
            />
          {:else if activeTab === "appearance"}
            <AppearanceSection
              {plinkk}
              {themes}
              onupdate={(field, value) => updatePlinkk(field, value)}
              onopenPicker={(data) => {
                /* handle theme picker */
              }}
            />
          {:else if activeTab === "background"}
            <BackgroundSection
              {plinkk}
              onupdate={(field, value) => updatePlinkk(field, value)}
              onupdateGradient={(data) =>
                updatePlinkk("background", data.colors)}
            />
          {:else if activeTab === "animations"}
            <AnimationsSection
              {plinkk}
              onupdate={(field, value) => updatePlinkk(field, value)}
              onopenPicker={(data) => {
                /* handle animation picker */
              }}
            />
          {:else if activeTab === "status"}
            <StatusbarSection
              {plinkk}
              onupdate={(field, value) => updatePlinkk(field, value)}
              onaddLabel={handleAddLabel}
              oneditLabel={(data) => {
                console.log(data)
              }}
              ondeleteLabel={(data) =>
                handleAction("deleteLabel", { id: data.id })}
              onopenPicker={(data) => {
                /* handle emoji picker */
              }}
            />
          {:else if activeTab === "layout"}
            <LayoutSection
              {plinkk}
              onupdate={(field, value) => updatePlinkk(field, value)}
            />
          {/if}
        </div>
      </div>
    </section>

    <aside
      class="{showMobilePreview ? 'block' : 'hidden'} xl:block xl:col-span-5 relative space-y-6 min-w-0"
    >
      <div class="xl:sticky xl:top-8">
        <div
          id="previewCard"
          class="bg-slate-900 border border-slate-800 rounded-[2rem] sm:rounded-[2.5rem] p-3 sm:p-4 shadow-2xl relative overflow-hidden"
        >
          <div
            class="absolute top-0 left-0 w-full h-full bg-slate-950 opacity-50 z-0 pointer-events-none"
          ></div>
          <div class="flex flex-wrap justify-center gap-2 mb-2 z-10 relative">
            <Button id="btnPreview" variant="primary" size="sm">Aperçu</Button>
            <Button id="btnHistory" variant="secondary" size="sm">Historique</Button>
          </div>
          <div
            id="status"
            class="text-xs text-slate-400 opacity-0 transition-opacity mx-auto mb-2"
          ></div>
          <div
            id="previewWrapper"
            class="relative z-10 bg-black rounded-4xl overflow-hidden border-[6px] border-slate-800 shadow-inner w-full max-w-[340px] sm:max-w-[360px] aspect-9/19 max-h-[75vh] xl:max-h-[80vh] mx-auto"
          >
            <iframe
              src="{data.frontendUrl}/p/{plinkk.slug || plinkk.id}?preview=1"
              title="Preview"
              id="preview"
              class="w-full h-full bg-white"
              frameborder="0"
            ></iframe>
            <div
              id="previewControls"
              class="absolute bottom-4 left-0 right-0 flex justify-center z-30 pointer-events-none"
            >
              <div
                class="pointer-events-auto control-pill flex items-center gap-3 shadow-xl"
              >
                <div class="control-actions flex items-center gap-2">
                  <RefreshButton
                    iconOnly
                    ariaLabel="Recharger"
                    onClick={() => {
                      const iframe = document.getElementById(
                        "preview",
                      ) as HTMLIFrameElement | null;
                      if (iframe) iframe.src = iframe.src;
                    }}
                  />
                  <a
                    id="previewOpen"
                    href="{data.frontendUrl}/p/{plinkk.slug || plinkk.id}"
                    target="_blank"
                    class="control-btn"
                    title="Ouvrir"
                    aria-label="Ouvrir"
                  >
                    <svg
                      class="h-5 w-5 text-slate-300"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      stroke-width="2"
                    >
                      <path
                        d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"
                      ></path>
                      <polyline points="15 3 21 3 21 9"></polyline>
                      <line x1="10" y1="14" x2="21" y2="3"></line>
                    </svg>
                  </a>
                  <button
                    id="previewReturn"
                    class="control-btn hidden"
                    title="Retour à la vue originale"
                    aria-label="Retour"
                  >
                    <svg
                      class="h-5 w-5 text-slate-300"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      stroke-width="2"
                    >
                      <path d="M19 12H6"></path>
                      <path d="M12 5l-7 7 7 7"></path>
                    </svg>
                  </button>
                </div>
              </div>
            </div>
          </div>

          <!-- <div class="mt-8 flex flex-col items-center gap-2">
            <div
              class="flex items-center gap-2 text-slate-500 text-xs font-medium"
            >
              <svg
                class="w-4 h-4"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="2"
                ><rect x="5" y="2" width="14" height="20" rx="2" ry="2" /><line
                  x1="12"
                  y1="18"
                  x2="12.01"
                  y2="18"
                /></svg
              >
              Aperçu mobile en direct
            </div>
            <p class="text-[10px] text-slate-600 text-center max-w-50">
              Certaines modifications peuvent prendre quelques secondes à
              apparaître dans l'aperçu.
            </p>
          </div> -->
        </div>
      </div>
    </aside>
  </main>
</div>

<LinkModal
  bind:show={showLinkModal}
  link={editingLink}
  {categories}
  userEmail={user.email}
  onsave={(data) => handleSaveLink(data)}
/>

<SocialIconModal
  bind:show={showSocialIconModal}
  icon={editingSocialIcon}
  userEmail={user.email}
  onsave={(data) => handleSaveSocialIcon(data)}
/>

<style>
  .custom-scrollbar::-webkit-scrollbar {
    width: 6px;
  }
  .custom-scrollbar::-webkit-scrollbar-track {
    background: transparent;
  }
  .custom-scrollbar::-webkit-scrollbar-thumb {
    background: rgba(255, 255, 255, 0.05);
    border-radius: 10px;
  }
  .custom-scrollbar::-webkit-scrollbar-thumb:hover {
    background: rgba(255, 255, 255, 0.1);
  }
</style>
