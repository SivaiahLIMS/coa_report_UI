import axios from 'axios';
import { AuthResponse, Company, Branch, Report, ReportPreview, ReportSubmit, UpdateFieldRequest, ChangeHistory, ComparisonResponse, PredictionResponse, ApprovalTracking, ApprovalRequest, Comment, CommentRequest, PageResponse, FilterOptionsResponse, OotConfiguration, OotAnalysisResponse, OotJustificationRequest } from '../types';

const API_BASE_URL = 'http://localhost:8080/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

export const authService = {
  login: async (username: string, password: string): Promise<AuthResponse> => {
    const response = await api.post('/auth/login', { username, password });
    //  const response = await api.post('/login', { username, password });
    return response.data;
  },
};

export const companyService = {
  getAllCompanies: async (): Promise<Company[]> => {
    const response = await api.get('/companies');
    return response.data;
  },

  getBranchesByCompany: async (companyId: number): Promise<Branch[]> => {
    const response = await api.get(`/companies/${companyId}/branches`);
    return response.data;
  },
};

export const reportService = {
  uploadForPreview: async (file: File): Promise<ReportPreview> => {
    const formData = new FormData();
    formData.append('file', file);

    const response = await api.post('/reports/preview', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response.data;
  },

  submitReport: async (reportData: ReportSubmit): Promise<Report> => {
    const response = await api.post('/reports/submit', reportData);
    return response.data;
  },

  getReports: async (page: number = 0, size: number = 10, sortBy?: string, sortDirection: string = 'desc'): Promise<PageResponse<Report>> => {
    const response = await api.get('/reports', {
      params: { page, size, sortBy, sortDirection }
    });
    return response.data;
  },

  getReportById: async (id: number): Promise<Report> => {
    const response = await api.get(`/reports/${id}`);
    return response.data;
  },

  getProductNames: async (): Promise<string[]> => {
    const response = await api.get('/reports/product-names');
    return response.data;
  },

  updateField: async (request: UpdateFieldRequest): Promise<Report> => {
    const response = await api.put('/reports/update-field', request);
    return response.data;
  },

  uploadEvidence: async (formData: FormData): Promise<{ filePath: string }> => {
    const response = await api.post('/reports/upload-evidence', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response.data;
  },

  getChangeHistory: async (entityType: string, entityId: number): Promise<ChangeHistory[]> => {
    const response = await api.get(`/reports/history/${entityType}/${entityId}`);
    return response.data;
  },

  getBatchNumbersByProduct: async (productName: string): Promise<string[]> => {
    const response = await api.get('/reports/analytics/batch-numbers', {
      params: { productName },
    });
    return response.data;
  },

  getStorageConditionsByProduct: async (productName: string): Promise<string[]> => {
    const response = await api.get('/reports/analytics/storage-conditions', {
      params: { productName },
    });
    return response.data;
  },

  getFilterOptions: async (productName: string): Promise<FilterOptionsResponse> => {
    const response = await api.get('/reports/analytics/filter-options', {
      params: { productName },
    });
    return response.data;
  },

  compareReports: async (
    productName: string,
    batchNumbers?: string[],
    storageCondition?: string,
    testName?: string,
    specification?: string,
    market?: string,
    position?: string,
    packType?: string,
    packValue?: string,
    stations?: string[],
    invert?: boolean
  ): Promise<ComparisonResponse> => {
    const response = await api.get('/reports/analytics/compare', {
      params: {
        productName,
        batchNumbers,
        storageCondition,
        testName,
        specification,
        market,
        position,
        packType,
        packValue,
        stations,
        invert: invert || false,
      },
    });
    return response.data;
  },

  getPrediction: async (productName: string, storageCondition?: string): Promise<PredictionResponse> => {
    const response = await api.get('/reports/analytics/prediction', {
      params: {
        productName,
        storageCondition,
      },
    });
    return response.data;
  },

  getPdfUrl: (reportId: number): string => {
    return `http://localhost:8080/api/reports/pdf/view/${reportId}`;
  },

  getDownloadPdfUrl: (reportId: number): string => {
    return `http://localhost:8080/api/reports/pdf/download/${reportId}`;
  },

  // getPdfUrl: (filename: string): string => {
  //   return `http://localhost:8080/api/reports/pdf/${filename}`;
  // },

  // getDownloadPdfUrl: (filename: string): string => {
  //   return `http://localhost:8080/api/reports/pdf/download/${filename}`;
  // },
  
};

export const approvalService = {
  processApproval: async (request: ApprovalRequest): Promise<{ message: string }> => {
    const response = await api.post('/approvals/process', request);
    return response.data;
  },

  getApprovalTracking: async (
    page: number = 0,
    size: number = 10,
    sortBy?: string,
    sortDirection: string = 'desc',
    productName?: string,
    batchNo?: string,
    specification?: string,
    storageCondition?: string,
    market?: string,
    orientation?: string,
    pack?: string
  ): Promise<PageResponse<ApprovalTracking>> => {
    const response = await api.get('/approvals/tracking', {
      params: {
        page,
        size,
        sortBy,
        sortDirection,
        productName,
        batchNo,
        specification,
        storageCondition,
        market,
        orientation,
        pack,
      },
    });
    return response.data;
  },

  getPendingApprovals: async (page: number = 0, size: number = 10, sortBy?: string, sortDirection: string = 'desc'): Promise<PageResponse<ApprovalTracking>> => {
    const response = await api.get('/approvals/pending', {
      params: { page, size, sortBy, sortDirection }
    });
    return response.data;
  },
};

export const commentService = {
  addComment: async (request: CommentRequest): Promise<Comment> => {
    const response = await api.post('/comments', request);
    return response.data;
  },

  getCommentsByReportId: async (reportId: number): Promise<Comment[]> => {
    const response = await api.get(`/comments/report/${reportId}`);
    return response.data;
  },

  getCommentCount: async (reportId: number): Promise<{ count: number }> => {
    const response = await api.get(`/comments/report/${reportId}/count`);
    return response.data;
  },

  deleteComment: async (commentId: number): Promise<{ message: string }> => {
    const response = await api.delete(`/comments/${commentId}`);
    return response.data;
  },
};

export const stabilityReportService = {
  generateReport: async (request: {
    productName: string;
    batchNumbers?: string[];
    storageConditions?: string[];
  }) => {
    const response = await api.post('/stability-reports/generate', request);
    return response.data;
  },

  getFilterOptions: async (productName?: string) => {
    const params = productName ? { productName } : {};
    const response = await api.get('/stability-reports/filter-options', { params });
    return response.data;
  },

  generateBatchComparison: async (request: {
    productName: string;
    batchNumbers: string[];
    storageConditions?: string[];
  }) => {
    const response = await api.post('/stability-reports/batch-comparison', request);
    return response.data;
  },
};

export const registerProduct = async (productData: any) => {
  const response = await api.post('/products/register', productData);
  return response.data;
};

export const getAllProducts = async (page: number = 0, size: number = 10, sortBy?: string, sortDirection: string = 'asc') => {
  const response = await api.get('/products', {
    params: { page, size, sortBy, sortDirection }
  });
  return response.data;
};

export const getProductById = async (id: number) => {
  const response = await api.get(`/products/${id}`);
  return response.data;
};

export const getProductsByCode = async (productCode: string) => {
  const response = await api.get(`/products/code/${productCode}`);
  return response.data;
};

export const getProductsByStatus = async (status: string) => {
  const response = await api.get(`/products/status/${status}`);
  return response.data;
};

export const updateProduct = async (id: number, productData: any) => {
  const response = await api.put(`/products/${id}`, productData);
  return response.data;
};

export const updateProductStatus = async (id: number, status: string) => {
  const response = await api.patch(`/products/${id}/status`, { status });
  return response.data;
};

export const deleteProduct = async (id: number) => {
  const response = await api.delete(`/products/${id}`);
  return response.data;
};

export const ootService = {
  createOotConfiguration: async (config: OotConfiguration): Promise<OotConfiguration> => {
    const response = await api.post('/oot/configuration', config);
    return response.data;
  },

  updateOotConfiguration: async (id: number, config: OotConfiguration): Promise<OotConfiguration> => {
    const response = await api.put(`/oot/configuration/${id}`, config);
    return response.data;
  },

  deleteOotConfiguration: async (id: number): Promise<void> => {
    await api.delete(`/oot/configuration/${id}`);
  },

  getOotConfigurationsByProduct: async (productId: number): Promise<OotConfiguration[]> => {
    const response = await api.get(`/oot/configuration/product/${productId}`);
    return response.data;
  },

  approveOotConfiguration: async (id: number): Promise<void> => {
    await api.post(`/oot/configuration/${id}/approve`);
  },

  performOotAnalysis: async (reportId: number): Promise<OotAnalysisResponse> => {
    const response = await api.get(`/oot/analysis/${reportId}`);
    return response.data;
  },

  submitOotJustifications: async (request: OotJustificationRequest): Promise<void> => {
    await api.post('/oot/justification', request);
  },

  performOosAnalysis: async (reportId: number): Promise<any> => {
    const response = await api.get(`/oot/oos/analysis/${reportId}`);
    return response.data;
  },

  getOosPareto: async (productId: number, days: number = 30): Promise<any> => {
    const response = await api.get(`/oot/oos/pareto/${productId}`, {
      params: { days }
    });
    return response.data;
  },

  getOotGraphsData: async (productId: number, batchNo: string): Promise<any> => {
    const response = await api.get(`/oot/graphs/${productId}/${batchNo}`);
    return response.data;
  },

  getUniqueTestsByProduct: async (productId: number): Promise<OotConfiguration[]> => {
    const response = await api.get(`/oot/tests/product/${productId}`);
    return response.data;
  },

  saveBatchOotOverride: async (override: {
    reportId: number;
    testName: string;
    ootLowerLimit: number | null;
    ootUpperLimit: number | null;
    percentageThreshold: number;
  }): Promise<void> => {
    await api.post('/oot/batch-override', override);
  },

  getProductOotConfigurations: async (productName: string): Promise<OotConfiguration[]> => {
    const response = await api.get(`/oot/configuration/product-name/${productName}`);
    return response.data;
  },
};

export default api;
