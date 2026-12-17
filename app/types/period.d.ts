export interface PeriodClosure {
    year: number;
    month: number;
    closed_by: string;
    closed_at: string;
}

export interface PeriodClosureListResponseData {
    data: {
        closures: PeriodClosure[];
        canClose: boolean;
    };
}

export interface PeriodStatus {
    year: number;
    month: number;
    closed: boolean;
    closedAt: string | null;
}

export interface PeriodStatusResponseData {
    data: PeriodStatus;
}

export interface PeriodSyncJobStatus {
    status: 'running' | 'success' | 'failed';
    triggeredBy: string;
    successCount: number;
    errorCount: number;
    message: string | null;
    startedAt: string;
    finishedAt: string | null;
}

export interface PeriodSyncStatus {
    year: number;
    month: number;
    running: boolean;
    /** Sync berhasil terakhir untuk internal DAN resell (yang lebih lama); null kalau belum tercatat */
    lastSyncedAt: string | null;
    jobs: { internal: PeriodSyncJobStatus | null; resell: PeriodSyncJobStatus | null };
}

export interface PeriodSyncStatusResponseData {
    data: PeriodSyncStatus;
}

export interface PeriodSyncListResponseData {
    data: {
        syncs: (PeriodSyncStatus & { closed: boolean })[];
        canSync: boolean;
    };
}
