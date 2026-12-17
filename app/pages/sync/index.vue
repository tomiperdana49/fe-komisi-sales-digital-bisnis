<template>
    <div class="w-full px-4 sm:px-6 lg:px-8">
        <HeroBackground />

        <div class="py-6">
            <h1 class="text-2xl font-bold text-highlighted">Sync Data</h1>
            <p class="text-sm text-gray-500">
                Data invoice di-sync otomatis dari NIS tiap jam (periode berjalan, ditambah periode sebelumnya sampai akhir bulan).
                Klik <b>Sync</b> untuk menarik ulang satu periode sekarang, misalnya setelah Finance mem-batch pembayaran atau mengoreksi invoice di NIS.
                Periode yang sudah di-close tidak bisa di-sync; buka dulu periodenya di halaman Close Periode.
            </p>
        </div>

        <UCard>
            <UTable :data="rows" :columns="columns" :loading="loading" />
            <template v-if="!loading && !canSync" #footer>
                <p class="text-xs text-gray-500">Hanya user tertentu yang bisa menjalankan sync.</p>
            </template>
        </UCard>
    </div>
</template>

<script setup lang="ts">
import { h, resolveComponent } from 'vue'
import type { TableColumn } from '@nuxt/ui'
import { PeriodService } from '~/services/period-service'
import type { PeriodSyncJobStatus, PeriodSyncStatus } from '~/types/period'

const UButton = resolveComponent('UButton')
const UBadge = resolveComponent('UBadge')

type SyncRow = PeriodSyncStatus & { closed: boolean; label: string; range: string; started: boolean }

const periodService = new PeriodService()
const toast = useToast()

const syncs = ref<(PeriodSyncStatus & { closed: boolean })[]>([])
const canSync = ref(false)
const loading = ref(false)
const starting = ref<string | null>(null)
let pollTimer: ReturnType<typeof setTimeout> | undefined

const JOBS = [
    { key: 'internal', label: 'Internal' },
    { key: 'resell', label: 'Resell' }
] as const

const pad = (n: number) => String(n).padStart(2, '0')
const toIso = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
const keyOf = (year: number, month: number) => `${year}-${month}`
const monthName = (month: number) => new Intl.DateTimeFormat('id-ID', { month: 'long' }).format(new Date(2000, month - 1, 1))
const shortDate = (d: Date) => new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }).format(d)
const formatDateTime = (value: string) => new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value))
const formatAgo = (value: string) => {
    const minutes = Math.max(0, Math.floor((Date.now() - new Date(value).getTime()) / 60000))
    if (minutes < 1) return 'baru saja'
    if (minutes < 60) return `${minutes} menit lalu`
    const hours = Math.floor(minutes / 60)
    if (hours < 24) return `${hours} jam lalu`
    return `${Math.floor(hours / 24)} hari lalu`
}
const failedJobs = (sync: PeriodSyncStatus) => JOBS.filter(job => sync.jobs[job.key]?.status === 'failed')

const rows = computed<SyncRow[]>(() => {
    const todayIso = toIso(new Date())
    return syncs.value.map(sync => {
        const start = new Date(sync.year, sync.month - 2, 26)
        const end = new Date(sync.year, sync.month - 1, 25)
        return {
            ...sync,
            label: `${monthName(sync.month)} ${sync.year}`,
            range: `${shortDate(start)} – ${shortDate(end)}`,
            started: toIso(start) <= todayIso
        }
    })
})

const jobCell = (job: PeriodSyncJobStatus | null) => {
    if (!job) return h('span', { class: 'text-gray-500' }, '-')
    const color = job.status === 'success' ? 'success' : job.status === 'failed' ? 'error' : 'info'
    const label = job.status === 'success' ? `${job.successCount} invoice` : job.status === 'failed' ? 'Gagal' : 'Berjalan'
    const by = job.triggeredBy === 'cron' ? 'otomatis' : job.triggeredBy
    return h('div', { class: 'leading-tight', title: job.message ?? undefined }, [
        h(UBadge, { label, color, variant: 'subtle', size: 'sm' }),
        h('div', { class: 'text-xs text-gray-500 mt-1' }, `${formatDateTime(job.finishedAt ?? job.startedAt)} · ${by}`),
        job.status === 'failed' && job.message ? h('div', { class: 'text-xs text-error mt-0.5 max-w-64 truncate' }, job.message) : null
    ])
}

const columns: TableColumn<SyncRow>[] = [
    {
        id: 'period',
        header: 'Periode',
        cell: ({ row }) => h('div', { class: 'leading-tight' }, [
            h('div', { class: 'font-medium' }, row.original.label),
            h('div', { class: 'text-xs text-gray-500' }, row.original.range)
        ])
    },
    {
        id: 'last',
        header: 'Sync terakhir',
        cell: ({ row }) => {
            const sync = row.original
            if (sync.running || starting.value === keyOf(sync.year, sync.month)) {
                return h(UBadge, { label: 'Sedang sync…', color: 'info', variant: 'subtle', icon: 'i-lucide-loader-circle' })
            }
            if (!sync.lastSyncedAt) return h('span', { class: 'text-gray-500' }, '-')
            return h('div', { class: 'leading-tight' }, [
                h('div', formatDateTime(sync.lastSyncedAt)),
                h('div', { class: 'text-xs text-gray-500' }, formatAgo(sync.lastSyncedAt))
            ])
        }
    },
    ...JOBS.map(job => ({
        id: job.key,
        header: job.label,
        cell: ({ row }: { row: { original: SyncRow } }) => jobCell(row.original.jobs[job.key])
    })),
    {
        id: 'actions',
        header: '',
        cell: ({ row }) => {
            const sync = row.original
            if (sync.closed) return h('div', { class: 'flex justify-end' }, [h(UBadge, { label: 'Closed', color: 'error', variant: 'subtle' })])
            if (!canSync.value || !sync.started) return null
            const key = keyOf(sync.year, sync.month)
            const busy = sync.running || starting.value === key
            return h('div', { class: 'flex justify-end' }, [
                h(UButton, {
                    label: 'Sync',
                    icon: 'i-lucide-refresh-cw',
                    color: 'primary',
                    variant: 'subtle',
                    size: 'sm',
                    loading: busy,
                    disabled: busy || !!starting.value || syncs.value.some(s => s.running),
                    onClick: () => startSync(sync)
                })
            ])
        }
    }
]

const fetchSyncs = async (showLoading = true) => {
    if (showLoading) loading.value = true
    try {
        const response = await periodService.getSyncList()
        syncs.value = response.data.syncs
        canSync.value = response.data.canSync
    } finally {
        loading.value = false
    }
    schedulePoll()
}

// Selama ada sync yang berjalan, perbarui status tiap 3 detik
const schedulePoll = () => {
    clearTimeout(pollTimer)
    if (syncs.value.some(s => s.running)) pollTimer = setTimeout(pollSync, 3000)
}

const pollSync = async () => {
    const wasRunning = syncs.value.filter(s => s.running)
    try {
        await fetchSyncs(false)
    } catch {
        pollTimer = setTimeout(pollSync, 5000)
        return
    }
    for (const before of wasRunning) {
        const after = syncs.value.find(s => s.year === before.year && s.month === before.month)
        if (!after || after.running) continue
        const label = `${monthName(after.month)} ${after.year}`
        const failed = failedJobs(after)
        if (failed.length) {
            toast.add({ title: `Sync ${label} gagal`, description: failed.map(job => `${job.label}: ${after.jobs[job.key]?.message ?? '-'}`).join('; '), color: 'error' })
        } else {
            const count = (after.jobs.internal?.successCount ?? 0) + (after.jobs.resell?.successCount ?? 0)
            toast.add({ title: `Sync ${label} selesai`, description: `${count} invoice diproses dari NIS`, color: 'success' })
        }
    }
}

const startSync = async (row: SyncRow) => {
    starting.value = keyOf(row.year, row.month)
    try {
        await periodService.syncPeriod(row.year, row.month)
        toast.add({ title: `Sync ${row.label} dimulai`, description: 'Biasanya selesai dalam hitungan detik sampai beberapa menit.', color: 'info' })
        const index = syncs.value.findIndex(s => s.year === row.year && s.month === row.month)
        if (index >= 0) syncs.value[index] = { ...syncs.value[index]!, running: true }
        schedulePoll()
    } finally {
        starting.value = null
    }
}

onMounted(() => fetchSyncs())
onBeforeUnmount(() => clearTimeout(pollTimer))
</script>
