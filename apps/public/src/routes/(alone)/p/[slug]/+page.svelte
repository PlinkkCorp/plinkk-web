<script lang="ts">
  import { onMount } from "svelte";
  import Head from "$lib/components/Head.svelte";
  import type { PageData } from "./$types.js";
  import LinkBoxes from "$lib/components/plinkk/linkBoxes/LinkBoxes.svelte";
  import EmailAndDescription from "$lib/components/plinkk/EmailAndDescription.svelte";
  import SocialIconList from "$lib/components/plinkk/SocialIconList.svelte";
  import LabelButtons from "$lib/components/plinkk/LabelButtons.svelte";
  import UserName from "$lib/components/plinkk/UserName.svelte";
  import ProfileContainer from "$lib/components/plinkk/ProfileContainer.svelte";
  import CanvasAnimation from "$lib/components/plinkk/CanvasAnimation.svelte";
  import ProfilePasswordPrompt from "$lib/components/plinkk/ProfilePasswordPrompt.svelte";
  import BannedProfile from "$lib/components/plinkk/BannedProfile.svelte";
  import { page } from "$app/state";
  import { initTheme, toggleTheme } from "$lib/themeStore.js";

  let { data }: { data: PageData } = $props();

  let syncedOverrides = $state<Record<string, unknown>>({});
  const profileConfig = $derived({ ...data, ...syncedOverrides } as PageData & Record<string, any>);

  const isPreview = $derived(page.url.searchParams.get("preview") === "1");

  const pageTitle = $derived(
    profileConfig?.page?.name || profileConfig?.user?.name || "Plinkk By PlinkkCorp",
  );

  const DEFAULT_LAYOUT = [
    "username",
    "profile",
    "labels",
    "social",
    "email",
    "links",
  ];

  const sortedLayout = $derived.by(() => {
    const rawOrder: string[] =
      Array.isArray(profileConfig?.settings?.layoutOrder) &&
      profileConfig.settings.layoutOrder.every(
        (item: unknown) => typeof item === "string",
      )
        ? profileConfig.settings.layoutOrder
        : DEFAULT_LAYOUT;
    const knownSet = new Set(DEFAULT_LAYOUT);

    const filtered = rawOrder.filter((k) => knownSet.has(k));

    DEFAULT_LAYOUT.forEach((k) => {
      if (!filtered.includes(k)) filtered.push(k);
    });

    return filtered;
  });

  onMount(() => {
    const handleMessage = (event: MessageEvent) => {
      if (
        isPreview &&
        event.data &&
        event.data.type === "plinkk:sync-config" &&
        event.data.config &&
        typeof event.data.config === "object"
      ) {
        syncedOverrides = { ...syncedOverrides, ...event.data.config };
      }
    };

    window.addEventListener("message", handleMessage);

    const savedCookie = document.cookie
      .split("; ")
      .find((row) => row.startsWith("theme="))
      ?.split("=")[1];

    if (data.theme) initTheme(data.theme, savedCookie ?? "");

    (window as unknown as Record<string, unknown>).__PLINKK_USERNAME__ =
      profileConfig.user?.id || "";
    (window as unknown as Record<string, unknown>).__PLINKK_IDENTIFIER__ =
      profileConfig.page?.slug || "";
    (window as unknown as Record<string, unknown>).__PLINKK_IS_PREVIEW__ =
      new URLSearchParams(window.location.search).get("preview") === "1";

    return () => {
      window.removeEventListener("message", handleMessage);
    };
  });
</script>

{#if data.isBanned}
  <BannedProfile
    reason={data.banReason ?? "Violation des règles"}
    until={data.banUntil}
  />
{:else if data.isPasswordProtected}
  <ProfilePasswordPrompt
    username={data.formUsername ?? data.user?.id ?? ""}
    identifier={data.formIdentifier}
    errorMessage={data.passwordError ?? undefined}
  />
{:else}
<Head
  title={pageTitle}
  description={profileConfig.settings?.description ?? ""}
/>

<CanvasAnimation profileData={profileConfig} />

<article
  id="profile-article"
  class="relative z-10 w-full max-w-xl flex flex-col items-center"
>
  {#if data.theme}
    <button
      type="button"
      class="theme-toggle-button"
      id="theme-toggle-button"
      title="Theme toggle"
      aria-label="Changer de thème"
      onclick={() => data.theme && toggleTheme(data.theme)}
    ></button>
  {/if}
  {#each sortedLayout as key (key)}
    {#if key === "profile"}
      <ProfileContainer
        profileData={{
          profileLink: profileConfig.settings?.profileLink,
          profileImage: profileConfig.user?.image,
          profileIcon: profileConfig.settings?.profileIcon,
          profileSiteText: profileConfig.settings?.profileSiteText,
          profileHoverColor: profileConfig.bgColor?.[0]?.color || "#ffffff",
          userName: profileConfig.user?.name,
          cosmetics: profileConfig.cosmetics,
          statusbar: profileConfig.statusBar,
        }}
      />
    {:else if key === "username"}
      <UserName
        profileData={{
          userName: profileConfig.user?.name || profileConfig.page?.name,
          isVerified: profileConfig.user?.isVerified,
          showVerifiedBadge: profileConfig.settings?.showVerifiedBadge,
          isPartner: profileConfig.user?.isPartner,
          showPartnerBadge: profileConfig.settings?.showPartnerBadge,
        }}
      />
    {:else if key === "labels"}
      <LabelButtons profileData={{ labels: profileConfig.labels }} />
    {:else if key === "social"}
      <SocialIconList profileData={{ socialIcon: profileConfig.socialIcon }} />
    {:else if key === "email"}
      <EmailAndDescription
        profileData={{
          email: profileConfig.user?.email ?? undefined,
          description: profileConfig.settings?.description ?? undefined,
        }}
      />
    {:else if key === "links"}
      <LinkBoxes profileData={profileConfig} />
    {/if}
  {/each}
</article>

<div
  class="fixed bottom-4 left-1/2 -translate-x-1/2 z-50 {isPreview
    ? 'hidden'
    : ''}"
>
  <a
    href="/"
    class="flex items-center gap-2 rounded-full border border-white/10 bg-[#080a12]/75 px-3.5 py-1.5 text-xs sm:text-sm text-slate-300 hover:text-white backdrop-blur-md transition-colors shadow-lg"
  >
    <img
      src="https://cdn.plinkk.fr/plinkk-image/logo.svg"
      alt="Plinkk"
      class="w-4 h-4 sm:w-5 sm:h-5"
    />
    Créé avec Plinkk
  </a>
</div>
{/if}
