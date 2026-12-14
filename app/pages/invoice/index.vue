<template>
    <div class="w-full px-4 sm:px-6 lg:px-8">
        <HeroBackground />

        <div class="py-6">
            <h1 class="text-2xl font-bold text-highlighted">Invoice Snapshots</h1>
            <p class="text-sm text-gray-500">Daftar seluruh invoice snapshot — cari & filter berdasarkan status dan type</p>
        </div>

        <UCard :ui="{ root: 'w-full' }">
            <template #header>
                <div class="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                    <UInput
                        v-model="search"
                        icon="i-lucide-search"
                        placeholder="Cari customer, invoice, atau service…"
                        class="w-full lg:max-w-xs"
                        :ui="{ trailing: 'pe-1' }"
                    >
                        <template v-if="search" #trailing>
                            <UButton
                                color="neutral"
                                variant="link"
                                size="sm"
                                icon="i-lucide-x"
                                aria-label="Clear"
                                @click="search = '';"
                            />
                        </template>
                    </UInput>

                    <div class="flex flex-wrap items-center gap-2">
                        <USelect
                            v-model="month"
                            :items="monthOptions"
                            placeholder="Bulan"
                            class="w-36"
                        />
                        <USelect
                            v-model="year"
                            :items="yearOptions"
                            placeholder="Tahun"
                            class="w-28"
                        />
                        <USelect
                            v-model="status"
                            :items="statusOptions"
                            placeholder="Status"
                            class="w-36"
                        />
                        <USelect
                            v-model="type"
                            :items="typeOptions"
                            placeholder="Type"
                            class="w-36"
                        />
                        <USelect
                            v-model="salesId"
                            :items="accountManagerOptions"
                            placeholder="Account Manager"
                            class="w-48"
                        />
                    </div>
                </div>
            </template>

            <UTable
                sticky
                :data="items"
                :columns="columns"
                :loading="loading"
                class="flex-1 max-h-[800px]"
            />

            <template #footer>
                <div class="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div class="flex items-center gap-3">
                        <p class="text-sm text-gray-500">
                            Menampilkan {{ items.length }} dari {{ meta.total }} data
                        </p>
                        <div class="flex items-center gap-2">
                            <span class="text-sm text-gray-500">Rows</span>
                            <USelect
                                v-model="limit"
                                :items="limitOptions"
                                class="w-20"
                            />
                        </div>
                    </div>
                    <UPagination
                        v-model:page="page"
                        :items-per-page="meta.limit"
                        :total="meta.total"
                    />
                </div>
            </template>
        </UCard>

        <UModal
            v-model:open="editModalOpen"
            title="Edit Snapshot"
            :description="`AI: ${editingItem?.ai ?? ''} — ${editingItem?.customerCompany ?? ''}`"
            :ui="{ overlay: 'bg-white/45 dark:bg-black/45 backdrop-blur-xs' }"
        >
            <template #body>
                <div class="space-y-4">
                    <UFormField label="Status">
                        <USelect v-model="editForm.status" :items="editStatusOptions" class="w-full" />
                    </UFormField>
                    <UFormField label="Subscription">
                        <UInput v-model.number="editForm.subscription" type="number" class="w-full" />
                    </UFormField>
                    <UFormField label="Month Period">
                        <UInput v-model.number="editForm.month_period" type="number" step="0.01" class="w-full" />
                    </UFormField>
                    <UFormField label="Total Account">
                        <UInput v-model.number="editForm.total_account" type="number" class="w-full" />
                    </UFormField>
                    <UFormField v-if="editingItem?.serviceType === 'resell'" label="Modal">
                        <UInput v-model.number="editForm.modal" type="number" class="w-full" />
                    </UFormField>
                    <UFormField v-if="editingItem?.serviceType === 'internal'" label="Cross Sell Count">
                        <UInput v-model.number="editForm.cross_sell_count" type="number" class="w-full" />
                    </UFormField>
                    <UFormField label="Base Komisi" description="Kosongkan untuk pakai nilai Subscription sebagai basis komisi (default). Cuma memengaruhi nominal komisi, tidak mempengaruhi MRC/Subscription/Margin.">
                        <UInput v-model.number="editForm.base_commission" type="number" placeholder="Kosongkan = pakai Subscription" class="w-full" />
                    </UFormField>
                    <UFormField label="MRC" description="Kosongkan untuk menghitung MRC otomatis dari Subscription / Month Period (default). Isi hanya kalau MRC invoice ini harus bernilai tetap.">
                        <UInput v-model.number="editForm.mrc_override" type="number" placeholder="Kosongkan = hitung otomatis" class="w-full" />
                    </UFormField>
                    <template v-if="editingItem?.serviceGroupId === 'NW'">
                        <UFormField label="Implementator (Employee ID)" description="ID karyawan implementator, misal 0202493.">
                            <UInput v-model="editForm.implementator_id" placeholder="Kosongkan = tidak ada implementator" class="w-full" />
                        </UFormField>
                        <UFormField label="Tanggal Periode Komisi Implementator" description="Isi tanggal di periode tujuan (misal 2026-10-01 untuk periode Oktober) kalau komisi implementator invoice ini harus dihitung di periode lain dari Paid Date, misalnya karena implementator baru diisi setelah periodenya tutup. Komisi sales/manager tetap ikut Paid Date.">
                            <UInput v-model="editForm.implementator_period_date" type="date" class="w-full" />
                        </UFormField>
                    </template>
                </div>
            </template>

            <template #footer>
                <div class="flex justify-end gap-2 w-full">
                    <UButton label="Cancel" color="neutral" variant="subtle" :disabled="saving" @click="editModalOpen = false" />
                    <UButton label="Save" color="primary" variant="solid" :loading="saving" @click="submitEdit" />
                </div>
            </template>
        </UModal>

        <UModal
            v-model:open="referralModalOpen"
            title="Pemberi Lead (Referral)"
            :description="`AI: ${referralItem?.ai ?? ''} — ${referralItem?.customerCompany ?? ''}`"
            :ui="{ overlay: 'bg-white/45 dark:bg-black/45 backdrop-blur-xs' }"
        >
            <template #body>
                <div class="space-y-4">
                    <p class="text-sm text-gray-500">
                        Account Manager yang memberi lead invoice ini dapat komisi referral
                        <span class="font-semibold text-highlighted">{{ referralItem?.serviceType === 'resell' ? '1%' : '10%' }} × new MRC</span>
                        ({{ formatCurrency(referralPreview) }}), sekali di periode Paid Date. Komisi
                        {{ referralItem?.sales?.name || 'sales' }} tidak berubah. Tidak mengubah data snapshot (tidak jadi Adjusted).
                    </p>
                    <UFormField label="Pemberi Lead" required>
                        <USelectMenu
                            v-model="referralForm.referrerId"
                            :items="referrerOptions"
                            value-key="value"
                            placeholder="Pilih Account Manager"
                            class="w-full"
                        />
                    </UFormField>
                    <UFormField label="Catatan" description="Opsional, misal asal lead: customer GWS milik pemberi lead.">
                        <UInput v-model="referralForm.note" maxlength="255" class="w-full" />
                    </UFormField>
                </div>
            </template>

            <template #footer>
                <div class="flex justify-between gap-2 w-full">
                    <UButton
                        v-if="referralItem?.referral"
                        label="Hapus Referral"
                        color="error"
                        variant="subtle"
                        :loading="referralDeleting"
                        :disabled="referralSaving"
                        @click="removeReferral"
                    />
                    <span v-else />
                    <div class="flex gap-2">
                        <UButton label="Cancel" color="neutral" variant="subtle" :disabled="referralSaving || referralDeleting" @click="referralModalOpen = false" />
                        <UButton
                            label="Save"
                            color="primary"
                            variant="solid"
                            :loading="referralSaving"
                            :disabled="!referralForm.referrerId || referralDeleting"
                            @click="submitReferral"
                        />
                    </div>
                </div>
            </template>
        </UModal>

        <UModal
            v-model:open="trainingModalOpen"
            title="Trainer (Komisi Training)"
            :description="`AI: ${trainingItem?.ai ?? ''} — ${trainingItem?.customerCompany ?? ''}`"
            :ui="{ overlay: 'bg-white/45 dark:bg-black/45 backdrop-blur-xs' }"
        >
            <template #body>
                <div class="space-y-4">
                    <p class="text-sm text-gray-500">
                        SE Komisi Training Berbayar: trainer internal dapat
                        <span class="font-semibold text-highlighted">50% × (DPP − akomodasi)</span>, dibagi rata ke semua trainer,
                        sekali di periode Paid Date. Termasuk Account Manager kalau ia sendiri yang membawakan. Bukan new MRC.
                        Tidak mengubah data snapshot (tidak jadi Adjusted).
                    </p>
                    <UFormField label="Trainer" required description="Bisa lebih dari satu orang.">
                        <USelectMenu
                            v-model="trainingForm.trainerIds"
                            :items="trainerOptions"
                            value-key="value"
                            multiple
                            placeholder="Pilih trainer"
                            class="w-full"
                        />
                    </UFormField>
                    <UFormField label="Akomodasi / Transport (Rp)" description="Biaya akomodasi, transportasi, dan sejenis di invoice ini; tidak masuk dasar komisi.">
                        <UInput v-model.number="trainingForm.accommodation" type="number" min="0" class="w-full" />
                    </UFormField>
                    <UFormField label="Catatan" description="Opsional, misal judul training atau dasar klaim.">
                        <UInput v-model="trainingForm.note" maxlength="255" class="w-full" />
                    </UFormField>
                    <p class="text-sm">
                        Dasar komisi {{ formatCurrency(trainingPreview.base) }} → total {{ formatCurrency(trainingPreview.total) }},
                        <span class="font-semibold text-highlighted">{{ formatCurrency(trainingPreview.perTrainer) }}</span> per trainer.
                    </p>
                </div>
            </template>

            <template #footer>
                <div class="flex justify-between gap-2 w-full">
                    <UButton
                        v-if="trainingItem?.training"
                        label="Hapus Training"
                        color="error"
                        variant="subtle"
                        :loading="trainingDeleting"
                        :disabled="trainingSaving"
                        @click="removeTraining"
                    />
                    <span v-else />
                    <div class="flex gap-2">
                        <UButton label="Cancel" color="neutral" variant="subtle" :disabled="trainingSaving || trainingDeleting" @click="trainingModalOpen = false" />
                        <UButton
                            label="Save"
                            color="primary"
                            variant="solid"
                            :loading="trainingSaving"
                            :disabled="trainingForm.trainerIds.length === 0 || trainingDeleting"
                            @click="submitTraining"
                        />
                    </div>
                </div>
            </template>
        </UModal>
    </div>
</template>

<script setup lang="ts">
import { h, resolveComponent } from 'vue'
import type { TableColumn } from '@nuxt/ui'
import { InvoiceService } from '~/services/invoice-service'
import { AdditionalService } from '~/services/additional-service'
import type { SnapshotItem, SnapshotListMeta, SnapshotUpdatePayload } from '~/types/snapshot'

const UBadge = resolveComponent('UBadge')
const UAvatar = resolveComponent('UAvatar')
const UButton = resolveComponent('UButton')

const invoiceService = new InvoiceService()

const items = ref<SnapshotItem[]>([])
const meta = ref<SnapshotListMeta>({ page: 1, limit: 10, total: 0, totalPages: 0 })
const loading = ref(false)

const now = new Date()
const search = ref('')
const status = ref('all')
const type = ref('all')
const salesId = ref('all')
const month = ref<number>(now.getMonth() + 1)
const year = ref<number>(now.getFullYear())
const limit = ref<number>(10)
const page = ref(1)
const ready = ref(false)

const statusOptions = [
    { label: 'All Status', value: 'all' },
    { label: 'New', value: 'new' },
    { label: 'Upgrade', value: 'upgrade' },
    { label: 'Prorate', value: 'prorate' },
    { label: 'Termin', value: 'termin' },
    { label: 'Recurring', value: 'recurring' },
    { label: 'Add', value: 'add' },
    { label: 'Setup', value: 'setup' }
]

const editStatusOptions = [
    { label: 'New', value: 'new' },
    { label: 'Upgrade', value: 'upgrade' },
    { label: 'Prorate', value: 'prorate' },
    { label: 'Termin', value: 'termin' },
    { label: 'Recurring', value: 'recurring' },
    { label: 'Add', value: 'add' },
    { label: 'Setup', value: 'setup' }
]

const typeOptions = [
    { label: 'All Type', value: 'all' },
    { label: 'Internal', value: 'internal' },
    { label: 'Resell', value: 'resell' }
]

const monthOptions = [
    { label: 'January', value: 1 },
    { label: 'February', value: 2 },
    { label: 'March', value: 3 },
    { label: 'April', value: 4 },
    { label: 'May', value: 5 },
    { label: 'June', value: 6 },
    { label: 'July', value: 7 },
    { label: 'August', value: 8 },
    { label: 'September', value: 9 },
    { label: 'October', value: 10 },
    { label: 'November', value: 11 },
    { label: 'December', value: 12 }
]

const yearOptions = [2024, 2025, 2026, 2027, 2028, 2029, 2030]
const limitOptions = [10, 25, 50, 100]

const accountManagerOptions = ref<{ label: string; value: string }[]>([
    { label: 'All Account Manager', value: 'all' }
])

const fetchAccountManagers = async () => {
    try {
        const response = await invoiceService.getAccountManagers()
        accountManagerOptions.value = [
            { label: 'All Account Manager', value: 'all' },
            ...response.data.map(am => ({ label: `${am.name} (${am.employeeId})`, value: am.employeeId }))
        ]
    } catch {
        // biarkan hanya opsi "All" jika gagal
    }
}

const typeBadge = (serviceType: string) => {
    return serviceType === 'resell'
        ? { color: 'secondary' as const, label: 'Resell' }
        : { color: 'primary' as const, label: 'Internal' }
}

const columns: TableColumn<SnapshotItem>[] = [
    {
        accessorKey: 'invoiceNumber',
        header: 'Invoice Number',
        cell: ({ row }) => {
            return h('div', { class: 'flex flex-col' }, [
                h('a', {
                    href: `https://isx.nusa.net.id/customer.php?module=customer&pid=printNewCustomerInvoice&invoiceNum=${row.original.invoiceNumber}&urut=${row.original.sequenceNumber}&new=1&proforma=0&signature=0`,
                    target: '_blank',
                    class: ['text-info hover:underline font-bold']
                }, row.original.invoiceNumber),
                h('span', { class: 'text-sm whitespace-normal break-words' }, row.original.ai)
            ])
        }
    },
    {
        accessorKey: 'paidDate',
        header: 'Paid Date',
        cell: ({ row }) => {
            const value = row.getValue('paidDate') as string
            if (!value) return '-'
            const paid = new Date(value).toLocaleString('en-US', { day: 'numeric', month: 'short', year: 'numeric' })
            const periodDate = row.original.implementatorPeriodDate
            if (!periodDate) return paid
            return h('div', { class: 'flex flex-col' }, [
                h('span', paid),
                h('span', { class: 'text-xs text-warning' }, `Implementator: ${new Date(periodDate).toLocaleString('en-US', { day: 'numeric', month: 'short', year: 'numeric' })}`)
            ])
        }
    },
    {
        id: 'status',
        header: 'Status',
        cell: ({ row }) => {
            const badge = getStatusBadge(row.original.status)
            return h(UBadge, { color: badge.color, variant: badge.variant }, () => badge.label)
        }
    },
    {
        id: 'type',
        header: 'Type',
        cell: ({ row }) => {
            const badge = typeBadge(row.original.serviceType)
            return h(UBadge, { color: badge.color, variant: 'soft' }, () => badge.label)
        }
    },
    {
        header: 'Service',
        meta: { class: { th: 'min-w-[220px]', td: 'min-w-[220px]' } },
        cell: ({ row }) => {
            return h('div', { class: 'flex flex-col' }, [
                h('a', {
                    href: `https://isx.nusa.net.id/v2/customer/service/${row.original.customerServiceId}/detail`,
                    target: '_blank',
                    class: ['text-info hover:underline font-semibold']
                }, row.original.customerServiceId),
                h('span', { class: 'text-sm whitespace-normal break-words' }, row.original.serviceName)
            ])
        }
    },
    {
        header: 'Customer',
        meta: { class: { th: 'min-w-[220px]', td: 'min-w-[220px]' } },
        cell: ({ row }) => {
            return h('div', { class: 'flex flex-col' }, [
                h('a', {
                    href: `https://isx.nusa.net.id/customer.php?custId=${row.original.customerId}&pid=profile`,
                    target: '_blank',
                    class: ['text-info hover:underline font-semibold']
                }, row.original.customerId),
                h('span', { class: 'text-sm whitespace-normal break-words' }, row.original.customerCompany)
            ])
        }
    },
    {
        header: 'Account Manager',
        cell: ({ row }) => {
            const sales = row.original.sales
            if (!sales || !sales.employeeId) return '-'
            return h('div', { class: 'flex items-center gap-3' }, [
                h(UAvatar, { src: sales.photoProfile || undefined, size: 'lg' }),
                h('div', undefined, [
                    h('p', { class: 'font-medium text-highlighted' }, sales.name),
                    h('p', { class: '' }, sales.employeeId)
                ])
            ])
        }
    },
    {
        accessorKey: 'subscription',
        header: 'Subscription',
        meta: { class: { th: 'text-right', td: 'text-right font-medium' } },
        cell: ({ row }) => formatCurrency(Number(row.getValue('subscription')) || 0)
    },
    {
        accessorKey: 'mrc',
        header: 'MRC',
        meta: { class: { th: 'text-right', td: 'text-right font-medium' } },
        cell: ({ row }) => formatCurrency(Number(row.getValue('mrc')) || 0)
    },
    {
        header: 'Commission',
        meta: { class: { th: 'text-right', td: 'text-right font-medium' } },
        cell: ({ row }) => {
            return h('div', { class: 'flex flex-col' }, [
                h('span', { class: 'text-sm text-highlighted' }, Intl.NumberFormat('id-ID', { style: 'decimal', maximumFractionDigits: 2 }).format(row.original.commissionPercentage) + '%'),
                h('span', { class: 'text-sm' }, formatCurrency(row.original.commission))
            ])
        }
    },
    {
        id: 'referral',
        header: 'Referral',
        meta: { class: { th: 'text-right', td: 'text-right' } },
        cell: ({ row }) => {
            const referral = row.original.referral
            if (!referral) return h('span', { class: 'text-gray-400' }, '-')
            return h('div', { class: 'flex flex-col items-end' }, [
                h('span', { class: 'text-sm font-medium text-highlighted' }, referral.referrerName || referral.referrerId),
                referral.eligible
                    ? h('span', { class: 'text-sm' }, `${referral.commissionPercentage}% · ${formatCurrency(referral.commission)}`)
                    : h('span', { class: 'text-xs text-warning' }, 'Tidak dihitung (bukan invoice New)')
            ])
        }
    },
    {
        id: 'training',
        header: 'Training',
        meta: { class: { th: 'text-right', td: 'text-right' } },
        cell: ({ row }) => {
            const training = row.original.training
            if (!training) return h('span', { class: 'text-gray-400' }, '-')
            return h('div', { class: 'flex flex-col items-end' }, [
                h('span', { class: 'text-sm font-medium text-highlighted' }, training.trainers.map(t => t.name || t.employeeId).join(', ')),
                training.eligible
                    ? h('span', { class: 'text-sm' }, `${training.commissionPercentage}% · ${formatCurrency(training.commissionPerTrainer)}/trainer`)
                    : h('span', { class: 'text-xs text-warning' }, 'Tidak dihitung (bukan invoice Setup)')
            ])
        }
    },
    {
        id: 'isAdjust',
        header: 'Adjust',
        meta: { class: { th: 'text-center', td: 'text-center' } },
        cell: ({ row }) => {
            if (!row.original.isAdjust) return h('span', { class: 'text-gray-400' }, '-')
            return h(UBadge, { color: 'warning', variant: 'subtle' }, () => 'Adjusted')
        }
    },
    {
        id: 'actions',
        header: 'Actions',
        meta: { class: { th: 'text-center', td: 'text-center' } },
        cell: ({ row }) => {
            const buttons = [
                h(UButton, {
                    icon: 'i-lucide-pencil',
                    color: 'neutral',
                    variant: 'ghost',
                    size: 'sm',
                    title: 'Edit Snapshot',
                    onClick: () => openEdit(row.original)
                })
            ]
            // Referral hanya untuk invoice New mulai periode November 2026 (atau yang sudah punya referral, untuk dihapus)
            if (row.original.referralEligible || row.original.referral) {
                buttons.push(h(UButton, {
                    icon: 'i-lucide-user-plus',
                    color: row.original.referral ? 'primary' : 'neutral',
                    variant: 'ghost',
                    size: 'sm',
                    title: 'Pemberi Lead (Referral)',
                    onClick: () => openReferral(row.original)
                }))
            }
            // Training hanya untuk invoice Setup mulai periode Desember 2026 (atau yang sudah punya trainer, untuk dihapus)
            if (row.original.trainingEligible || row.original.training) {
                buttons.push(h(UButton, {
                    icon: 'i-lucide-graduation-cap',
                    color: row.original.training ? 'primary' : 'neutral',
                    variant: 'ghost',
                    size: 'sm',
                    title: 'Trainer (Komisi Training)',
                    onClick: () => openTraining(row.original)
                }))
            }
            return h('div', { class: 'flex justify-center gap-1' }, buttons)
        }
    }
]

const fetchSnapshots = async () => {
    loading.value = true
    try {
        const response = await invoiceService.getSnapshotList({
            search: search.value || undefined,
            status: status.value !== 'all' ? status.value : undefined,
            type: type.value !== 'all' ? type.value : undefined,
            salesId: salesId.value !== 'all' ? salesId.value : undefined,
            month: month.value,
            year: year.value,
            page: page.value,
            limit: limit.value
        })
        items.value = response.data.items
        meta.value = response.data.meta
    } finally {
        loading.value = false
    }
}

// Filter berubah → kembali ke page 1 lalu fetch (hindari double-fetch)
const resetAndFetch = () => {
    if (page.value !== 1) {
        page.value = 1
    } else {
        fetchSnapshots()
    }
}

let searchTimer: ReturnType<typeof setTimeout>
watch(search, () => {
    clearTimeout(searchTimer)
    searchTimer = setTimeout(() => { if (ready.value) resetAndFetch() }, 400)
})

watch([status, type, salesId, month, year, limit], () => {
    if (ready.value) resetAndFetch()
})
watch(page, () => {
    if (ready.value) fetchSnapshots()
})

onMounted(async () => {
    // Set default bulan/tahun ke periode berjalan (cut-off 26-25) dari backend
    // + ambil daftar Account Manager untuk dropdown filter
    try {
        const additionalService = new AdditionalService()
        const [periodRes] = await Promise.all([
            additionalService.getCurrentPeriod(),
            fetchAccountManagers()
        ])
        if (periodRes?.data) {
            month.value = periodRes.data.month
            year.value = periodRes.data.year
        }
    } catch {
        // fallback: tetap pakai bulan/tahun kalender saat ini
    }

    await fetchSnapshots()
    ready.value = true
})

const toast = useToast()

const editModalOpen = ref(false)
const editingItem = ref<SnapshotItem | null>(null)
const saving = ref(false)
const editForm = ref<SnapshotUpdatePayload>({})

// Tanggal dari API bisa berupa ISO datetime (UTC); ambil tanggal lokalnya untuk <input type="date">
const toDateInput = (value: string) => {
    const d = new Date(value)
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

const openEdit = (item: SnapshotItem) => {
    editingItem.value = item
    editForm.value = {
        status: item.status,
        subscription: item.subscription,
        month_period: Number(item.monthPeriod),
        total_account: item.totalAccount,
        modal: item.modal ?? undefined,
        cross_sell_count: item.crossSellCount ?? undefined,
        base_commission: item.baseCommission ?? undefined,
        mrc_override: item.mrcOverride ?? undefined,
        ...(item.serviceGroupId === 'NW' && {
            implementator_id: item.implementator.employeeId || undefined,
            implementator_period_date: item.implementatorPeriodDate ? toDateInput(item.implementatorPeriodDate) : undefined
        })
    }
    editModalOpen.value = true
}

const submitEdit = async () => {
    if (!editingItem.value) return
    saving.value = true
    try {
        // Input number yang dikosongkan bernilai '' -> kirim null supaya override-nya terhapus
        const payload = { ...editForm.value }
        for (const key of ['base_commission', 'mrc_override', 'implementator_id', 'implementator_period_date'] as const) {
            if ((payload[key] as unknown) === '') payload[key] = null
        }
        await invoiceService.updateSnapshot(editingItem.value.ai, payload)
        toast.add({ title: 'Snapshot updated successfully', color: 'success' })
        editModalOpen.value = false
        await fetchSnapshots()
    } finally {
        saving.value = false
    }
}

// Referral Internal: pemberi lead disimpan terpisah dari snapshot (tidak membuat baris jadi Adjusted)
const referralModalOpen = ref(false)
const referralItem = ref<SnapshotItem | null>(null)
const referralForm = ref<{ referrerId: string | undefined; note: string }>({ referrerId: undefined, note: '' })
const referralSaving = ref(false)
const referralDeleting = ref(false)
const referrerCandidates = ref<{ employeeId: string; name: string }[]>([])

// Kandidat = Account Manager aktif, kecuali sales invoice ini sendiri
const referrerOptions = computed(() => referrerCandidates.value
    .filter(c => c.employeeId !== referralItem.value?.sales?.employeeId)
    .map(c => ({ label: `${c.name} (${c.employeeId})`, value: c.employeeId })))

const referralPreview = computed(() => {
    if (!referralItem.value) return 0
    const rate = referralItem.value.serviceType === 'resell' ? 0.01 : 0.10
    return (Number(referralItem.value.mrc) || 0) * rate
})

const openReferral = async (item: SnapshotItem) => {
    referralItem.value = item
    referralForm.value = { referrerId: item.referral?.referrerId, note: item.referral?.note ?? '' }
    referralModalOpen.value = true
    if (referrerCandidates.value.length === 0) {
        const response = await invoiceService.getReferrerCandidates()
        referrerCandidates.value = response.data
    }
}

const submitReferral = async () => {
    if (!referralItem.value || !referralForm.value.referrerId) return
    referralSaving.value = true
    try {
        await invoiceService.setReferral(referralItem.value.ai, {
            referrerId: referralForm.value.referrerId,
            note: referralForm.value.note || null
        })
        toast.add({ title: 'Referral saved successfully', color: 'success' })
        referralModalOpen.value = false
        await fetchSnapshots()
    } finally {
        referralSaving.value = false
    }
}

const removeReferral = async () => {
    if (!referralItem.value) return
    referralDeleting.value = true
    try {
        await invoiceService.deleteReferral(referralItem.value.ai)
        toast.add({ title: 'Referral deleted successfully', color: 'success' })
        referralModalOpen.value = false
        await fetchSnapshots()
    } finally {
        referralDeleting.value = false
    }
}

// Komisi Training Berbayar: trainer & akomodasi disimpan terpisah dari snapshot (tidak membuat baris jadi Adjusted)
const trainingModalOpen = ref(false)
const trainingItem = ref<SnapshotItem | null>(null)
const trainingForm = ref<{ trainerIds: string[]; accommodation: number | string; note: string }>({ trainerIds: [], accommodation: 0, note: '' })
const trainingSaving = ref(false)
const trainingDeleting = ref(false)
const trainerCandidates = ref<{ employeeId: string; name: string }[]>([])

const trainerOptions = computed(() => trainerCandidates.value
    .map(c => ({ label: `${c.name} (${c.employeeId})`, value: c.employeeId })))

const trainingPreview = computed(() => {
    const dpp = Number(trainingItem.value?.subscription) || 0
    const base = Math.max(dpp - (Number(trainingForm.value.accommodation) || 0), 0)
    const total = base * 0.5
    const count = trainingForm.value.trainerIds.length
    return { base, total, perTrainer: count > 0 ? total / count : 0 }
})

const openTraining = async (item: SnapshotItem) => {
    trainingItem.value = item
    trainingForm.value = {
        trainerIds: item.training?.trainers.map(t => t.employeeId) ?? [],
        accommodation: item.training?.accommodation ?? 0,
        note: item.training?.note ?? ''
    }
    trainingModalOpen.value = true
    if (trainerCandidates.value.length === 0) {
        const response = await invoiceService.getTrainerCandidates()
        trainerCandidates.value = response.data
    }
}

const submitTraining = async () => {
    if (!trainingItem.value || trainingForm.value.trainerIds.length === 0) return
    trainingSaving.value = true
    try {
        await invoiceService.setTraining(trainingItem.value.ai, {
            trainerIds: trainingForm.value.trainerIds,
            accommodation: Number(trainingForm.value.accommodation) || 0,
            note: trainingForm.value.note || null
        })
        toast.add({ title: 'Training saved successfully', color: 'success' })
        trainingModalOpen.value = false
        await fetchSnapshots()
    } finally {
        trainingSaving.value = false
    }
}

const removeTraining = async () => {
    if (!trainingItem.value) return
    trainingDeleting.value = true
    try {
        await invoiceService.deleteTraining(trainingItem.value.ai)
        toast.add({ title: 'Training deleted successfully', color: 'success' })
        trainingModalOpen.value = false
        await fetchSnapshots()
    } finally {
        trainingDeleting.value = false
    }
}
</script>
