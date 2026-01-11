export interface PageResponse<T> {
  content: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  first: boolean;
  last: boolean;
}

export interface User {
  id: number;
  username: string;
  email: string;
  role: 'ADMIN' | 'AUDITOR' | 'BRANCH_ADMIN' | 'DATA_ENTRY' | 'MANAGER' | 'QA' | 'QC' | 'USER' | 'VIEWER';
  branchId: number;
  branchName: string;
  companyId: number;
  companyName: string;
}

export interface AuthResponse {
  token: string;
  type: string;
  id: number;
  username: string;
  email: string;
  role: string;
  branchId: number;
  branchName: string;
  companyId: number;
  companyName: string;
}

export interface Company {
  id: number;
  name: string;
  code: string;
  address: string;
  contactEmail: string;
  contactPhone: string;
  active: boolean;
}

export interface Branch {
  id: number;
  name: string;
  code: string;
  location: string;
  contactEmail: string;
  contactPhone: string;
  active: boolean;
}

export interface Report {
  id: number;
  productName: string;
  productCode: string;
  arNo: string;
  batchNo: string;
  batchSize: string;
  mfgDate: string;
  expDate: string;
  specification: string;
  storageCondition: string;
  sampleQty: string;
  receivedDate: string;
  analysisStartDate: string;
  analysisEndDate: string;
  schedulePeriod?: string;
  packingType?: string;
  packSize?: string;
  pdfFileName: string;
  hdpeCapDepth?: string;
  ldpeNozzleDetails?: string;
  ldpeBottleDetails?: string;
  testResults: TestResult[];
}

export interface ReportPreview {
  tempFileId: string;
  pdfFileName: string;
  pdfFilePath: string;
  productName: string;
  productCode: string;
  arNo: string;
  batchNo: string;
  batchSize: string;
  mfgDate: string;
  expDate: string;
  specification: string;
  storageCondition: string;
  sampleQty: string;
  receivedDate: string;
  analysisStartDate: string;
  analysisEndDate: string;
  protocolId: string;
  stpNo: string;
  schedulePeriod: string;
  packingType: string;
  packSize: string;
  remarks: string;
  checkedBy: string;
  approvedBy: string;
  checkDate: string;
  approvalDate: string;
  hdpeCapDepth?: string;
  ldpeNozzleDetails?: string;
  ldpeBottleDetails?: string;
  testResults: TestResult[];
}

export interface ReportSubmit {
  tempFileId: string;
  branchId: number;
  pdfFileName: string;
  pdfFilePath: string;
  productName: string;
  productCode: string;
  arNo: string;
  batchNo: string;
  batchSize: string;
  mfgDate: string;
  expDate: string;
  specification: string;
  storageCondition: string;
  sampleQty: string;
  receivedDate: string;
  analysisStartDate: string;
  analysisEndDate: string;
  protocolId: string;
  stpNo: string;
  schedulePeriod: string;
  packingType: string;
  packSize: string;
  remarks: string;
  checkedBy: string;
  approvedBy: string;
  checkDate: string;
  approvalDate: string;
  hdpeCapDepth?: string;
  ldpeNozzleDetails?: string;
  ldpeBottleDetails?: string;
  uploadedBy: string;
  testResults: TestResult[];
}

export interface TestResult {
  id: number;
  sno: string;
  test: string;
  result: string;
  specification: string;
  objection: string;
}

export interface UpdateFieldRequest {
  productName: string;
  fieldType: 'SPECIFICATION' | 'STORAGE_CONDITION' | 'TEST_RESULT';
  fieldName?: string;
  newValue: string;
  testResultId?: number;
  remarks?: string;
  evidenceDocumentName?: string;
  evidenceDocumentPath?: string;
}

export interface ChangeHistory {
  id: number;
  entityType: string;
  entityId: number;
  fieldName: string;
  oldValue: string;
  newValue: string;
  action: string;
  modifiedBy: string;
  modifiedAt: string;
  remarks?: string;
  evidenceDocumentName?: string;
  evidenceDocumentPath?: string;
  productName?: string;
  batchNo?: string;
}

export interface ComparisonResponse {
  productName: string;
  testNames: string[];
  stations: string[];
  batches: BatchData[];
}

export interface BatchData {
  batchNumber: string;
  mfgDate: string;
  expDate: string;
  storageCondition: string;
  stationData: Record<string, StationData>;
}

export interface StationData {
  station: string;
  testResults: Record<string, TestValue>;
}

export interface TestValue {
  result: string;
  numericValue: number | null;
  specification: string;
}

export interface FilterOptionsResponse {
  testNames: string[];
  specifications: string[];
  markets: string[];
  positions: string[];
  packingTypes: string[];
  packSizes: string[];
  stations: string[];
  storageConditions: string[];
}

export interface PredictionResponse {
  productName: string;
  storageCondition: string;
  predictions: TestPrediction[];
}

export interface TestPrediction {
  testName: string;
  historicalData: DataPoint[];
  predictedData: DataPoint[];
  trendDirection: string;
  confidence: number;
}

export interface DataPoint {
  batchNumber: string;
  date: string;
  value: number;
  isPredicted: boolean;
  monthsFromStart?: number;
  schedulePeriod?: string;
}

export interface ApprovalTracking {
  id: number;
  productName: string;
  productCode: string;
  batchNo: string;
  specification: string;
  storageCondition: string;
  uploadedBy: string;
  uploadedAt: string;
  approvedBy: string | null;
  approvedAt: string | null;
  approvalStatus: 'pending' | 'approved' | 'rejected';
  rejectionReason: string | null;
  pdfFileName: string;
  pdfFilePath: string;
  market: string | null;
  sampleOrientation: string | null;
  packSize: string | null;
  sampleQty: string | null;
}

export interface ApprovalRequest {
  reportId: number;
  action: 'approve' | 'reject';
  reason?: string;
}

export interface Comment {
  id: number;
  reportId: number;
  userId: number;
  username: string;
  commentText: string;
  createdAt: string;
  updatedAt: string;
}

export interface CommentRequest {
  reportId: number;
  commentText: string;
}

export interface OotConfiguration {
  id?: number;
  productId: number;
  sno: string;
  testName: string;
  specification?: string;
  ootLowerLimit?: number;
  ootUpperLimit?: number;
  percentageThreshold: number;
  isActive: boolean;
  approvalStatus: string;
  approvedBy?: string;
  approvedAt?: string;
  createdBy?: string;
  createdAt?: string;
  updatedBy?: string;
  updatedAt?: string;
}

export interface OotTestResult {
  testResultId: number;
  sno: string;
  testName: string;
  specification: string;
  currentValue: number | null;
  previousValue: number | null;
  previousPeriodDate: string | null;
  percentageChange: number | null;
  ootStatus: string;
  ootLowerLimit: number | null;
  ootUpperLimit: number | null;
  percentageThreshold: number;
  ootJustification: string | null;
  ootJustifiedBy: string | null;
  colorCode: string;
  requiresJustification: boolean;
}

export interface OotAnalysisResponse {
  reportId: number;
  productName: string;
  batchNo: string;
  storageCondition: string;
  schedulePeriod: string;
  previousSchedulePeriod: string | null;
  testDate?: string;
  testResults: OotTestResult[];
  productNotConfigured?: boolean;
  configurationMessage?: string;
  productId?: number;
}

export interface OotJustificationRequest {
  reportId: number;
  testJustifications: {
    testResultId: number;
    justification: string;
  }[];
}
