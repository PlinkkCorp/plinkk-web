export type MetricKind = 'db' | 'route' | 'task';

export interface MetricSample {
	kind: MetricKind;
	key: string;
	durationMs: number;
	at: string;
	error?: string;
}

export interface MetricAggregate {
	kind: MetricKind;
	key: string;
	count: number;
	avgMs: number;
	p95Ms: number;
	maxMs: number;
	lastMs: number;
	lastAt: string;
	errorCount: number;
	lastError: string | null;
}

interface InternalBucket {
	kind: MetricKind;
	key: string;
	count: number;
	totalMs: number;
	maxMs: number;
	lastMs: number;
	lastAt: string;
	errorCount: number;
	lastError: string | null;
	samples: number[];
}

const MAX_BUCKET_SAMPLES = 100;
const MAX_RECENT_SLOW = 200;
const MAX_BUCKETS = 300;

const buckets = new Map<string, InternalBucket>();
const recentSamples: MetricSample[] = [];
let startedAt = new Date().toISOString();

export function normalizeSqlKey(sql: unknown): string {
	if (typeof sql !== 'string') return 'DB query';
	const trimmed = sql.trim().replace(/\s+/g, ' ');
	const opMatch = trimmed.match(/^(SELECT|INSERT|UPDATE|DELETE)\b/i);
	const op = opMatch ? opMatch[1].toUpperCase() : 'SQL';
	const tableMatch =
		trimmed.match(/\b(?:FROM|INTO|UPDATE)\s+(?:"[^"]+"\.)?"([^"]+)"/i) ||
		trimmed.match(/\b(?:FROM|INTO|UPDATE)\s+([a-zA-Z0-9_]+)/i);
	const table = tableMatch ? tableMatch[1] : 'unknown';
	return `${op} ${table}`;
}

export function recordMetric(
	kind: MetricKind,
	key: string,
	durationMs: number,
	error?: string | null
): void {
	const safeMs = Number.isFinite(durationMs) ? Math.max(0, Math.round(durationMs * 100) / 100) : 0;
	const nowIso = new Date().toISOString();
	const bucketId = `${kind}:${key}`;

	let bucket = buckets.get(bucketId);
	if (!bucket) {
		if (buckets.size >= MAX_BUCKETS) {
			const firstKey = buckets.keys().next().value;
			if (firstKey) buckets.delete(firstKey);
		}
		bucket = {
			kind,
			key,
			count: 0,
			totalMs: 0,
			maxMs: 0,
			lastMs: 0,
			lastAt: nowIso,
			errorCount: 0,
			lastError: null,
			samples: []
		};
		buckets.set(bucketId, bucket);
	}

	bucket.count += 1;
	bucket.totalMs += safeMs;
	if (safeMs > bucket.maxMs) bucket.maxMs = safeMs;
	bucket.lastMs = safeMs;
	bucket.lastAt = nowIso;
	if (error) {
		bucket.errorCount += 1;
		bucket.lastError = error.slice(0, 240);
	}

	bucket.samples.push(safeMs);
	if (bucket.samples.length > MAX_BUCKET_SAMPLES) {
		bucket.samples.shift();
	}

	recentSamples.push({
		kind,
		key,
		durationMs: safeMs,
		at: nowIso,
		...(error ? { error: error.slice(0, 240) } : {})
	});
	if (recentSamples.length > MAX_RECENT_SLOW) {
		recentSamples.shift();
	}
}

function computeP95(samples: number[]): number {
	if (samples.length === 0) return 0;
	const sorted = [...samples].sort((a, b) => a - b);
	const idx = Math.min(sorted.length - 1, Math.floor(sorted.length * 0.95));
	return sorted[idx];
}

export function getBackendMetrics(): {
	startedAt: string;
	totalRecorded: number;
	aggregates: MetricAggregate[];
	recent: MetricSample[];
} {
	let totalRecorded = 0;
	const aggregates: MetricAggregate[] = [];
	for (const b of buckets.values()) {
		totalRecorded += b.count;
		aggregates.push({
			kind: b.kind,
			key: b.key,
			count: b.count,
			avgMs: Math.round((b.totalMs / b.count) * 100) / 100,
			p95Ms: computeP95(b.samples),
			maxMs: b.maxMs,
			lastMs: b.lastMs,
			lastAt: b.lastAt,
			errorCount: b.errorCount,
			lastError: b.lastError
		});
	}

	return {
		startedAt,
		totalRecorded,
		aggregates,
		recent: [...recentSamples].reverse()
	};
}

export function resetBackendMetrics(): void {
	buckets.clear();
	recentSamples.length = 0;
	startedAt = new Date().toISOString();
}
