<script lang="ts">
	import type { AvatarUser } from "../types/user.js";

	type Props = {
		user?: AvatarUser | null;
		imageBasePath?: string;
		class?: string;
	};

	let {
		user = null,
		imageBasePath = "/public/uploads/avatars/",
		class: className = ""
	}: Props = $props();

	const DEFAULT_AVATAR_URL = "https://cdn.plinkk.fr/plinkk-image/default_profile.png";

	let failedUrl = $state<string | null>(null);
	let defaultFailed = $state(false);

	let resolvedImageUrl = $derived.by(() => {
		if (user?.image) {
			const raw = String(user.image);
			if (
				/^https?:\/\//i.test(raw) ||
				/^\/(?!\/)/.test(raw) ||
				/^data:image\/(png|jpe?g|gif|webp|avif);base64,/i.test(raw)
			) {
				return raw;
			}
			return `${imageBasePath}${raw}`;
		}
		return user?.profileImage || null;
	});

	let activeImageUrl = $derived.by(() => {
		if (resolvedImageUrl && failedUrl !== resolvedImageUrl) {
			return resolvedImageUrl;
		}
		return defaultFailed ? null : DEFAULT_AVATAR_URL;
	});

	let initial = $derived(
		user && (user.userName || user.id || user.name)
			? String(user.userName || user.id || user.name)
					.charAt(0)
					.toUpperCase()
			: "U"
	);

	let roleName = $derived(user?.role ? user.role.id || user.role.name : null);
	let isStaff = $derived(
		!!(roleName && ["ADMIN", "DEVELOPER", "MODERATOR"].includes(roleName))
	);
	let hasActivePremium = $derived.by(() => {
		if (!user?.isPremium) return false;
		if (!user.premiumUntil) return true;
		const until =
			user.premiumUntil instanceof Date
				? user.premiumUntil
				: new Date(user.premiumUntil);
		return !Number.isNaN(until.getTime()) && until.getTime() > Date.now();
	});
	let isPremium = $derived(!!(user && (isStaff || user.isPartner || hasActivePremium)));
	let showPremiumBadge = $derived(isPremium && user?.showPremiumUi !== false);
</script>

<div
	class="plinkk-av w-full h-full {className}"
	class:plinkk-av--premium={showPremiumBadge}
	data-avatar
	data-avatar-user={user?.id || ""}
>
	{#if showPremiumBadge}
		<div class="plinkk-av-glow"></div>
		<div class="plinkk-av-ring"></div>
	{/if}
	<div class="plinkk-av-img bg-slate-800">
		{#if activeImageUrl}
			<img
				src={activeImageUrl}
				alt={user?.userName ? `Avatar de ${user.userName}` : "Avatar"}
				class="h-full w-full object-cover transition-opacity duration-300"
				crossorigin="anonymous"
				referrerpolicy="no-referrer"
				onerror={() => {
					if (resolvedImageUrl && activeImageUrl === resolvedImageUrl) {
						failedUrl = resolvedImageUrl;
					} else {
						defaultFailed = true;
					}
				}}
			/>
		{:else}
			<span class="text-white font-bold">{initial}</span>
		{/if}
	</div>
	{#if showPremiumBadge}
		<div class="plinkk-av-badge" aria-hidden="true">
			<svg viewBox="0 0 24 24" fill="currentColor" class="text-white">
				<path d="M3 7l4.5 4L12 5l4.5 6L21 7l-2 10H5L3 7zm2 11.5a1 1 0 0 1 1-1h12a1 1 0 1 1 0 2H6a1 1 0 0 1-1-1z" />
			</svg>
		</div>
	{/if}
</div>

<style>
	@keyframes _av_ring_spin {
		0% {
			transform: rotate(0deg);
		}
		100% {
			transform: rotate(360deg);
		}
	}
	@keyframes _av_glow_pulse {
		0%,
		100% {
			opacity: 0.55;
		}
		50% {
			opacity: 0.9;
		}
	}
	.plinkk-av {
		position: relative;
		display: inline-flex;
		align-items: center;
		justify-content: center;
	}
	.plinkk-av-img {
		width: 100%;
		height: 100%;
		border-radius: 9999px;
		overflow: hidden;
		display: grid;
		place-items: center;
		font-weight: 700;
		position: relative;
		z-index: 2;
	}
	.plinkk-av--premium .plinkk-av-ring {
		position: absolute;
		inset: -3px;
		border-radius: 9999px;
		z-index: 1;
		padding: 2px;
		background: conic-gradient(from 180deg, #2dd4bf, #06b6d4, #8b5cf6, #d946ef, #2dd4bf);
		animation: _av_ring_spin 3s linear infinite;
		-webkit-mask: linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0);
		-webkit-mask-composite: xor;
		mask: linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0);
		mask-composite: exclude;
	}
	.plinkk-av--premium .plinkk-av-glow {
		position: absolute;
		inset: -6px;
		border-radius: 9999px;
		z-index: 0;
		background: radial-gradient(
			circle,
			rgba(6, 182, 212, 0.3) 0%,
			rgba(168, 85, 247, 0.2) 60%,
			transparent 80%
		);
		animation: _av_glow_pulse 2.5s ease-in-out infinite;
		pointer-events: none;
	}
	.plinkk-av--premium .plinkk-av-badge {
		position: absolute;
		bottom: -1px;
		right: -1px;
		z-index: 3;
		width: 40%;
		height: 40%;
		max-width: 18px;
		max-height: 18px;
		min-width: 10px;
		min-height: 10px;
		border-radius: 9999px;
		display: flex;
		align-items: center;
		justify-content: center;
		background: linear-gradient(135deg, #06b6d4, #a855f7);
		box-shadow: 0 2px 8px rgba(139, 92, 246, 0.5), 0 0 0 2px #0f172a;
	}
	.plinkk-av--premium .plinkk-av-badge svg {
		width: 60%;
		height: 60%;
	}
</style>
