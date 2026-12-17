import { apiService } from "./api-service"
import type { PeriodClosureListResponseData, PeriodStatusResponseData, PeriodSyncStatusResponseData, PeriodSyncListResponseData } from "~/types/period"

const authHeaders = () => ({ authorization: `Bearer ${useAuth().state.token}` })

export class PeriodService {
    async getStatus(year: number, month: number): Promise<PeriodStatusResponseData> {
        try {
            const response = await apiService.client.get(`/period/closure/status`, { params: { year, month }, headers: authHeaders() })
            return response.data
        } catch (error: any) {
            handleServiceError(error)
        }
    }

    async getClosures(): Promise<PeriodClosureListResponseData> {
        try {
            const response = await apiService.client.get(`/period/closure`, { headers: authHeaders() })
            return response.data
        } catch (error: any) {
            handleServiceError(error)
        }
    }

    async closePeriod(year: number, month: number): Promise<any> {
        try {
            const response = await apiService.client.post(`/period/closure`, { year, month }, { headers: authHeaders() })
            return response.data
        } catch (error: any) {
            handleServiceError(error)
        }
    }

    async reopenPeriod(year: number, month: number): Promise<any> {
        try {
            const response = await apiService.client.delete(`/period/closure/${year}/${month}`, { headers: authHeaders() })
            return response.data
        } catch (error: any) {
            handleServiceError(error)
        }
    }

    async getSyncList(): Promise<PeriodSyncListResponseData> {
        try {
            const response = await apiService.client.get(`/period/sync`, { headers: authHeaders() })
            return response.data
        } catch (error: any) {
            handleServiceError(error)
        }
    }

    async getSyncStatus(year: number, month: number): Promise<PeriodSyncStatusResponseData> {
        try {
            const response = await apiService.client.get(`/period/sync/status`, { params: { year, month }, headers: authHeaders() })
            return response.data
        } catch (error: any) {
            handleServiceError(error)
        }
    }

    async syncPeriod(year: number, month: number): Promise<any> {
        try {
            const response = await apiService.client.post(`/period/sync`, { year, month }, { headers: authHeaders() })
            return response.data
        } catch (error: any) {
            handleServiceError(error)
        }
    }
}
