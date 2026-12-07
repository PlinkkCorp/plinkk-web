<script lang="ts">
	const year = new Date().getFullYear();
</script>

<footer class="border-t border-[#ECECEF] dark:border-[#1F1F24] bg-[#F7F7F8] dark:bg-[#111114] pt-16 pb-10">
	<div class="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
		<div class="grid grid-cols-1 gap-10 sm:grid-cols-2 md:grid-cols-5 lg:gap-8">
			<div class="col-span-1 sm:col-span-2 md:col-span-1">
				<a href="/" class="inline-flex items-center gap-2.5 rounded-md focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#2563EB] dark:focus-visible:outline-[#3B82F6]">
					<img src="https://cdn.plinkk.fr/plinkk-image/logo.svg" alt="Plinkk" class="h-7 w-7" />
					<span class="text-base font-bold tracking-tight text-[#111113] dark:text-[#FAFAFA]">Plinkk</span>
				</a>
				<p class="mt-4 text-sm leading-relaxed text-[#52525B] dark:text-[#A1A1AA]">
					Créez votre page de liens pour votre bio. Simple, rapide et open source.
				</p>
			</div>

			<div>
				<h3 class="text-xs font-semibold uppercase tracking-wider text-[#111113] dark:text-[#FAFAFA]">Produit</h3>
				<ul class="mt-4 space-y-2.5 text-sm text-[#52525B] dark:text-[#A1A1AA]">
					<li><a href="/features" class="hover:text-[#111113] dark:hover:text-[#FAFAFA] transition-colors">Fonctionnalités</a></li>
					<li><a href="/pricing" class="hover:text-[#111113] dark:hover:text-[#FAFAFA] transition-colors">Tarifs</a></li>
					<li><a href="/patch-notes" class="hover:text-[#111113] dark:hover:text-[#FAFAFA] transition-colors">Patch Notes</a></li>
					<li><a href="/partners" class="hover:text-[#111113] dark:hover:text-[#FAFAFA] transition-colors">Partenaires</a></li>
					<li><a href="/users" class="hover:text-[#111113] dark:hover:text-[#FAFAFA] transition-colors">Utilisateurs</a></li>
					<li><a href="/dashboard" class="hover:text-[#111113] dark:hover:text-[#FAFAFA] transition-colors">Dashboard</a></li>
				</ul>
			</div>

			<div>
				<h3 class="text-xs font-semibold uppercase tracking-wider text-[#111113] dark:text-[#FAFAFA]">Support & Contact</h3>
				<ul class="mt-4 space-y-2.5 text-sm text-[#52525B] dark:text-[#A1A1AA]">
					<li><a href="mailto:contact@plinkk.fr" class="hover:text-[#111113] dark:hover:text-[#FAFAFA] transition-colors">Contactez-nous</a></li>
					<li>
						<a
							href="https://discord.gg/SJRx86UFWe"
							target="_blank"
							rel="noopener noreferrer"
							class="font-medium text-[#1D4ED8] dark:text-[#60A5FA] hover:text-[#111113] dark:hover:text-[#FAFAFA] transition-colors"
						>
							Devenir partenaire
						</a>
					</li>
					<li><a href="/dashboard/support" class="hover:text-[#111113] dark:hover:text-[#FAFAFA] transition-colors">Ouvrir un ticket</a></li>
					<li><a href="/docs" class="hover:text-[#111113] dark:hover:text-[#FAFAFA] transition-colors">Aide & Documentation</a></li>
				</ul>
			</div>

			<div>
				<h3 class="text-xs font-semibold uppercase tracking-wider text-[#111113] dark:text-[#FAFAFA]">Légal</h3>
				<ul class="mt-4 space-y-2.5 text-sm text-[#52525B] dark:text-[#A1A1AA]">
					<li><a href="/privacy" class="hover:text-[#111113] dark:hover:text-[#FAFAFA] transition-colors">Politiques de confidentialité</a></li>
					<li><a href="/terms" class="hover:text-[#111113] dark:hover:text-[#FAFAFA] transition-colors">Conditions Générales d'Utilisation</a></li>
					<li><a href="/cgv" class="hover:text-[#111113] dark:hover:text-[#FAFAFA] transition-colors">Conditions Générales de Vente</a></li>
					<li><a href="/cookies" class="hover:text-[#111113] dark:hover:text-[#FAFAFA] transition-colors">Politique des cookies</a></li>
					<li><a href="/legal" class="hover:text-[#111113] dark:hover:text-[#FAFAFA] transition-colors">Mentions légales</a></li>
				</ul>
			</div>

			<div>
				<h3 class="text-xs font-semibold uppercase tracking-wider text-[#111113] dark:text-[#FAFAFA]">Communauté</h3>
				<ul class="mt-4 space-y-2.5 text-sm text-[#52525B] dark:text-[#A1A1AA]">
					<li><a href="https://github.com/PlinkkCorp/plinkk" target="_blank" rel="noopener noreferrer" class="hover:text-[#111113] dark:hover:text-[#FAFAFA] transition-colors">GitHub (Frontend)</a></li>
					<li><a href="https://github.com/PlinkkCorp/plinkk-backend" target="_blank" rel="noopener noreferrer" class="hover:text-[#111113] dark:hover:text-[#FAFAFA] transition-colors">GitHub (Backend)</a></li>
					<li><a href="https://discord.gg/SJRx86UFWe" target="_blank" rel="noopener noreferrer" class="hover:text-[#111113] dark:hover:text-[#FAFAFA] transition-colors">Discord</a></li>
					<li><a href="https://github.com/PlinkkCorp/plinkk#readme" target="_blank" rel="noopener noreferrer" class="hover:text-[#111113] dark:hover:text-[#FAFAFA] transition-colors">Documentation</a></li>
				</ul>
			</div>
		</div>

		<div class="mt-14 border-t border-[#E2E2E6] dark:border-[#1F1F24] pt-8">
			<div class="flex flex-col items-center justify-between gap-4 md:flex-row">
				<p class="text-xs text-[#71717A]">
					&copy; {year} Plinkk. Tous droits réservés.
				</p>
				<div class="flex gap-6 text-xs text-[#71717A]">
					<a href="/about" class="hover:text-[#111113] dark:hover:text-[#FAFAFA] transition-colors">À propos</a>
					<a href="/privacy" class="hover:text-[#111113] dark:hover:text-[#FAFAFA] transition-colors">Confidentialité</a>
					<a href="/legal" class="hover:text-[#111113] dark:hover:text-[#FAFAFA] transition-colors">Mentions légales</a>
				</div>
			</div>
		</div>
	</div>
</footer>
