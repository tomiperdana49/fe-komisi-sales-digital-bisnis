export interface SnapshotListQueryParams {
    search?: string;
    status?: string;
    type?: string;
    salesId?: string;
    month?: number;
    year?: number;
    page?: number;
    limit?: number;
}

export interface SnapshotSales {
    name: string;
    employeeId: string;
    photoProfile: string;
}

export interface SnapshotItem {
    ai: number;
    invoiceNumber: number;
    sequenceNumber: number;
    paidDate: string;
    status: string;
    monthPeriod: string;
    monthPeriodSummary: string;
    totalAccount: number;
    customerId: string;
    customerServiceId: number;
    customerCompany: string;
    serviceGroupId: string;
    serviceId: string;
    serviceName: string;
    serviceType: string;
    sales: SnapshotSales;
    implementator: SnapshotSales;
    subscription: number;
    modal: number | null;
    crossSellCount: number | null;
    periodBooster?: boolean | null;
    baseCommission: number | null;
    mrcOverride: number | null;
    implementatorPeriodDate: string | null;
    mrc: number;
    commissionPercentage: number;
    commission: number;
    isAdjust: boolean;
    // Pemberi lead (Referral Internal), null kalau belum diisi
    referral: SnapshotReferral | null;
    // Invoice ini boleh diberi pemberi lead (status New, Paid Date >= awal periode November 2026)
    referralEligible: boolean;
    // Komisi Training Berbayar (trainer + akomodasi), null kalau belum diisi
    training: SnapshotTraining | null;
    // Invoice ini boleh diberi trainer (status Setup, Paid Date >= awal periode Desember 2026)
    trainingEligible: boolean;
}

export interface SnapshotTraining {
    trainers: { employeeId: string; name: string }[];
    accommodation: number;
    note: string | null;
    eligible: boolean;
    commissionBase: number;
    commissionPercentage: number;
    commissionPerTrainer: number;
}

export interface TrainingPayload {
    trainerIds: string[];
    accommodation?: number;
    note?: string | null;
}

export interface SnapshotReferral {
    referrerId: string;
    referrerName: string;
    note: string | null;
    eligible: boolean;
    commissionPercentage: number;
    commission: number;
}

export interface ReferralPayload {
    referrerId: string;
    note?: string | null;
}

export interface SnapshotUpdatePayload {
    status?: string;
    subscription?: number;
    month_period?: number;
    total_account?: number;
    modal?: number;
    cross_sell_count?: number;
    base_commission?: number | null;
    mrc_override?: number | null;
    implementator_id?: string | null;
    implementator_period_date?: string | null;
}

export interface AccountManager {
    employeeId: string;
    name: string;
    photoProfile: string;
}

export interface AccountManagerResponseData {
    success: boolean;
    statusCode: number;
    message: string;
    data: AccountManager[];
}

export interface SnapshotListMeta {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
}

export interface SnapshotListResponseData {
    success: boolean;
    statusCode: number;
    message: string;
    data: {
        items: SnapshotItem[];
        meta: SnapshotListMeta;
    };
}
