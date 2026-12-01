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
