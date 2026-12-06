<script lang="ts">
	interface Props {
		status: string;
		label?: string;
		size?: 'sm' | 'md';
	}

	let { status, label, size = 'sm' }: Props = $props();

	const STATUS_STYLES: Record<string, { bg: string; text: string; border: string; defaultLabel: string }> = {
		APPROVED: { bg: 'bg-emerald-500/10', text: 'text-emerald-400', border: 'border-emerald-500/20', defaultLabel: 'Approuvé' },
		RESOLVED: { bg: 'bg-emerald-500/10', text: 'text-emerald-400', border: 'border-emerald-500/20', defaultLabel: 'Résolu' },
		PUBLISHED: { bg: 'bg-emerald-500/10', text: 'text-emerald-400', border: 'border-emerald-500/20', defaultLabel: 'Publié' },
		ACTIVE: { bg: 'bg-emerald-500/10', text: 'text-emerald-400', border: 'border-emerald-500/20', defaultLabel: 'Actif' },
		SENT: { bg: 'bg-emerald-500/10', text: 'text-emerald-400', border: 'border-emerald-500/20', defaultLabel: 'Envoyé' },
		SUCCESS: { bg: 'bg-emerald-500/10', text: 'text-emerald-400', border: 'border-emerald-500/20', defaultLabel: 'Succès' },

		PENDING: { bg: 'bg-amber-500/10', text: 'text-amber-400', border: 'border-amber-500/20', defaultLabel: 'En attente' },
		SUBMITTED: { bg: 'bg-amber-500/10', text: 'text-amber-400', border: 'border-amber-500/20', defaultLabel: 'Soumis' },
		QUEUED: { bg: 'bg-amber-500/10', text: 'text-amber-400', border: 'border-amber-500/20', defaultLabel: 'En file' },
		IN_PROGRESS: { bg: 'bg-blue-500/10', text: 'text-blue-400', border: 'border-blue-500/20', defaultLabel: 'En cours' },
		PROCESSING: { bg: 'bg-blue-500/10', text: 'text-blue-400', border: 'border-blue-500/20', defaultLabel: 'Traitement' },
		INFO: { bg: 'bg-sky-500/10', text: 'text-sky-400', border: 'border-sky-500/20', defaultLabel: 'Info' },
		WARNING: { bg: 'bg-amber-500/10', text: 'text-amber-400', border: 'border-amber-500/20', defaultLabel: 'Attention' },

		REJECTED: { bg: 'bg-rose-500/10', text: 'text-rose-400', border: 'border-rose-500/20', defaultLabel: 'Rejeté' },
		FAILED: { bg: 'bg-rose-500/10', text: 'text-rose-400', border: 'border-rose-500/20', defaultLabel: 'Échoué' },
		BANNED: { bg: 'bg-rose-500/10', text: 'text-rose-400', border: 'border-rose-500/20', defaultLabel: 'Banni' },
		ERROR: { bg: 'bg-rose-500/10', text: 'text-rose-400', border: 'border-rose-500/20', defaultLabel: 'Erreur' },
		CRITICAL: { bg: 'bg-rose-500/10', text: 'text-rose-400', border: 'border-rose-500/20', defaultLabel: 'Critique' },

		DISMISSED: { bg: 'bg-slate-700/40', text: 'text-slate-300', border: 'border-slate-600/40', defaultLabel: 'Ignoré' },
		ARCHIVED: { bg: 'bg-slate-700/40', text: 'text-slate-300', border: 'border-slate-600/40', defaultLabel: 'Archivé' },
		DRAFT: { bg: 'bg-slate-700/40', text: 'text-slate-300', border: 'border-slate-600/40', defaultLabel: 'Brouillon' },
		REVOKED: { bg: 'bg-slate-700/40', text: 'text-slate-400', border: 'border-slate-700', defaultLabel: 'Révoqué' },
		CANCELLED: { bg: 'bg-slate-700/40', text: 'text-slate-400', border: 'border-slate-700', defaultLabel: 'Annulé' },
		INACTIVE: { bg: 'bg-slate-700/40', text: 'text-slate-400', border: 'border-slate-700', defaultLabel: 'Inactif' }
	};

	const normalized = $derived(String(status || '').toUpperCase());
	const style = $derived(
		STATUS_STYLES[normalized] ?? {
			bg: 'bg-slate-800',
			text: 'text-slate-300',
			border: 'border-slate-700',
			defaultLabel: status || '—'
		}
	);
	const displayLabel = $derived(label ?? style.defaultLabel);
	const sizeClass = $derived(size === 'md' ? 'px-3 py-1 text-xs' : 'px-2.5 py-0.5 text-[11px]');
</script>

<span
	class="inline-flex items-center font-semibold rounded-full border shrink-0 whitespace-nowrap {sizeClass} {style.bg} {style.text} {style.border}"
>
	{displayLabel}
</span>
