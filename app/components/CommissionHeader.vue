<template>
    <div class="md:pt-8 pt-4">
        <div class="flex sm:flex-row flex-col sm:items-start justify-between gap-4">
            <div class="flex items-center gap-2">
                <UButton icon="i-lucide-arrow-left" size="lg" color="neutral" variant="ghost" @click="goBack"/>
                <div class="flex items-center gap-1">
                    <UUser
                        :avatar="{
                            src: employee?.photo_profile,
                            icon: 'i-lucide-image'
                        }"
                        :ui="{ avatar: 'h-10 w-10' }"
                    />
                    <div>
                        <h2 class="text-2xl font-semibold text-gray-900 dark:text-white">
                                {{ employee?.name }}'s Commission
                        </h2>
                        <p class="text-sm text-gray-500 dark:text-gray-400">
                            {{ subtitle }}                  
                        </p>
                    </div>
                </div>
            </div>
            <div class="flex flex-col items-end gap-3 w-full sm:w-auto">
                <UTabs :items="viewTabItems" v-model="activeViewTab" size="md" class="w-full sm:w-auto" />
                <div class="flex items-center gap-3 w-full sm:w-auto">
                    <UTooltip v-if="mode === 'monthly' && closedStatus" :text="closedTooltip">
                        <UBadge icon="i-lucide-lock" label="Periode ditutup" color="neutral" variant="subtle" size="lg" class="shrink-0" />
                    </UTooltip>
                    <USelectMenu v-if="mode === 'monthly' && monthItems && monthItems.length" v-model="selectedMonthObject" :items="monthItems" option-attribute="label" class="w-full sm:w-44" />
                    <USelectMenu v-if="props.yearItems && props.yearItems.length" v-model="selectedYear" :items="props.yearItems" class="w-full sm:w-32" />
                </div>
            </div>
        </div>
    </div>
</template>

<script setup lang="ts">
import type { Employee } from '~/types/employee'
import { AdditionalService } from '~/services/additional-service'
import { PeriodService } from '~/services/period-service'
import type { PeriodStatus } from '~/types/period'

const props = withDefaults(defineProps<{
    employee: Employee | undefined
    subtitle: string
    yearItems?: number[]
    mode?: 'monthly' | 'yearly'
    routePrefix?: string
}>(), {
    yearItems: () => [2026, 2027, 2028, 2029, 2030],
    mode: 'monthly',
    routePrefix: 'sales'
})

const selectedYear = defineModel<number>('year')
const selectedMonth = defineModel<number>('month')

const route = useRoute()
const router = useRouter()

const viewTabItems = [
    { label: 'Monthly', value: 'monthly' },
    { label: 'Yearly', value: 'yearly' }
]

const activeViewTab = ref(props.mode)

watch(activeViewTab, (tab) => {
    const id = route.params.id as string
    if (tab === 'yearly') {
        router.push(`/${id}/${props.routePrefix}/yearly`)
    } else {
        router.push(`/${id}/${props.routePrefix}`)
    }
})

const monthItems = [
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
    { label: 'December', value: 12 },
]

const selectedMonthObject = computed({
    get() {
        return monthItems.find(item => item.value === selectedMonth.value)
    },
    set(val) {
        selectedMonth.value = val?.value
    }
})

// Label "Periode ditutup" kalau periode yang difilter sudah di-close admin (angka final, tidak berubah lagi)
const closedStatus = ref<PeriodStatus | null>(null)
const periodService = new PeriodService()
let statusRequest = 0

watch([selectedYear, selectedMonth], async ([year, month]) => {
    const request = ++statusRequest
    if (props.mode !== 'monthly' || !year || !month) {
        closedStatus.value = null
        return
    }
    try {
        const response = await periodService.getStatus(year, month)
        if (request === statusRequest) closedStatus.value = response?.data?.closed ? response.data : null
    } catch {
        if (request === statusRequest) closedStatus.value = null
    }
}, { immediate: true })

const closedTooltip = computed(() => {
    const closedAt = closedStatus.value?.closedAt
    const date = closedAt
        ? new Date(closedAt).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })
        : ''
    return `Periode ini sudah ditutup${date ? ` pada ${date}` : ''}. Angka komisi sudah final.`
})

const fetchDefaultPeriod = async () => {
    try {
        const additionalService = new AdditionalService()
        const response = await additionalService.getCurrentPeriod()
        if (response?.data) {
            if (!selectedYear.value) selectedYear.value = response.data.year
            if (!selectedMonth.value) selectedMonth.value = response.data.month
        }
    } catch (error) {
        console.error("Failed to fetch default period:", error)
    }
}

onMounted(() => {
    fetchDefaultPeriod()
})

const goBack = () => {
    // if (window.history.length > 1 && window.history.state?.back) {
    //     router.back()
    // } else {
        router.push('/')
    // }
}
</script>
