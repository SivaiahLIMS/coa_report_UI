import { useState, useEffect } from 'react';
import { Download, Eye, CheckCircle, XCircle, Clock, MessageSquare } from 'lucide-react';
import { approvalService, reportService, approvalService as approval } from '../services/api';
import { ApprovalTracking } from '../types';
import { useAuth } from '../context/AuthContext';
import { format } from 'date-fns';
import CommentsSection from '../components/CommentsSection';

export default function ApprovalTrackingPage() {
  const { user } = useAuth();
  const [trackingData, setTrackingData] = useState<ApprovalTracking[]>([]);
  const [filteredData, setFilteredData] = useState<ApprovalTracking[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedReportId, setSelectedReportId] = useState<number | null>(null);
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [totalElements, setTotalElements] = useState(0);

  const [productNames, setProductNames] = useState<string[]>([]);
  const [batchNumbers, setBatchNumbers] = useState<string[]>([]);
  const [specifications, setSpecifications] = useState<string[]>([]);
  const [storageConditions, setStorageConditions] = useState<string[]>([]);
  const [markets, setMarkets] = useState<string[]>([]);
  const [orientations, setOrientations] = useState<string[]>([]);
  const [packs, setPacks] = useState<string[]>([]);
  const [counts, setCounts] = useState<string[]>([]);

  const [filters, setFilters] = useState({
    productName: '',
    batchNo: '',
    specification: '',
    storageCondition: '',
    market: '',
    orientation: '',
    pack: '',
    count: '',
  });

  const [selectedReport, setSelectedReport] = useState<ApprovalTracking | null>(null);
  const [showApprovalDialog, setShowApprovalDialog] = useState(false);
  const [showRejectionDialog, setShowRejectionDialog] = useState(false);
  const [rejectionReason, setRejectionReason] = useState('');

  useEffect(() => {
    loadTrackingData();
  }, [page, rowsPerPage]);

  useEffect(() => {
    updateFilterOptions();
  }, [trackingData]);

  useEffect(() => {
    applyFilters();
  }, [filters, trackingData]);

  const loadTrackingData = async () => {
    setLoading(true);
    try {
      const data = await approvalService.getApprovalTracking(
        page,
        rowsPerPage,
        undefined,
        'desc'
      );
      setTrackingData(data.content);
      setTotalElements(data.totalElements);
    } catch (error) {
      console.error('Error loading tracking data:', error);
      alert('Failed to load tracking data');
    } finally {
      setLoading(false);
    }
  };

  const updateFilterOptions = () => {
    const uniqueProductNames = [...new Set(trackingData.map(item => item.productName).filter((v): v is string => Boolean(v)))];
    const uniqueBatchNumbers = [...new Set(trackingData.map(item => item.batchNo).filter((v): v is string => Boolean(v)))];
    const uniqueSpecs = [...new Set(trackingData.map(item => item.specification).filter((v): v is string => Boolean(v)))];
    const uniqueConditions = [...new Set(trackingData.map(item => item.storageCondition).filter((v): v is string => Boolean(v)))];
    const uniqueMarkets = [...new Set(trackingData.map(item => item.market).filter((v): v is string => Boolean(v)))];
    const uniqueOrientations = [...new Set(trackingData.map(item => item.sampleOrientation).filter((v): v is string => Boolean(v)))];
    const uniquePacks = [...new Set(trackingData.map(item => item.packSize).filter((v): v is string => Boolean(v)))];
    const uniqueCounts = [...new Set(trackingData.map(item => item.sampleQty).filter((v): v is string => Boolean(v)))];

    setProductNames(uniqueProductNames);
    setBatchNumbers(uniqueBatchNumbers);
    setSpecifications(uniqueSpecs);
    setStorageConditions(uniqueConditions);
    setMarkets(uniqueMarkets);
    setOrientations(uniqueOrientations);
    setPacks(uniquePacks);
    setCounts(uniqueCounts);
  };

  const applyFilters = () => {
    let filtered = [...trackingData];

    if (filters.productName) {
      filtered = filtered.filter(item => item.productName === filters.productName);
    }
    if (filters.batchNo) {
      filtered = filtered.filter(item => item.batchNo === filters.batchNo);
    }
    if (filters.specification) {
      filtered = filtered.filter(item => item.specification === filters.specification);
    }
    if (filters.storageCondition) {
      filtered = filtered.filter(item => item.storageCondition === filters.storageCondition);
    }
    if (filters.market) {
      filtered = filtered.filter(item => item.market === filters.market);
    }
    if (filters.orientation) {
      filtered = filtered.filter(item => item.sampleOrientation === filters.orientation);
    }
    if (filters.pack) {
      filtered = filtered.filter(item => item.packSize === filters.pack);
    }
    if (filters.count) {
      filtered = filtered.filter(item => item.sampleQty === filters.count);
    }

    filtered.sort((a, b) => new Date(b.uploadedAt).getTime() - new Date(a.uploadedAt).getTime());

    setFilteredData(filtered);
    setPage(0);
  };

  const paginatedData = filteredData.slice(
    page * rowsPerPage,
    page * rowsPerPage + rowsPerPage
  );

  const totalPages = Math.ceil(filteredData.length / rowsPerPage);

  const handleApprove = (report: ApprovalTracking) => {
    if (!user || user.role !== 'QA') {
      alert('Only QA users can approve reports');
      return;
    }
    setSelectedReport(report);
    setShowApprovalDialog(true);
  };

  const submitApproval = async () => {
    if (!selectedReport) return;

    try {
      await approval.processApproval({
        reportId: selectedReport.id,
        action: 'approve',
      });
      alert('Report approved successfully');
      setShowApprovalDialog(false);
      setSelectedReport(null);
      loadTrackingData();
    } catch (error: any) {
      alert(error.response?.data?.error || 'Failed to approve report');
    }
  };

  const handleReject = (report: ApprovalTracking) => {
    if (!user || user.role !== 'QA') {
      alert('Only QA users can reject reports');
      return;
    }
    setSelectedReport(report);
    setShowRejectionDialog(true);
  };

  const submitRejection = async () => {
    if (!selectedReport || !rejectionReason.trim()) {
      alert('Please provide a reason for rejection');
      return;
    }

    try {
      await approval.processApproval({
        reportId: selectedReport.id,
        action: 'reject',
        reason: rejectionReason,
      });
      alert('Report rejected successfully');
      setShowRejectionDialog(false);
      setRejectionReason('');
      setSelectedReport(null);
      loadTrackingData();
    } catch (error: any) {
      alert(error.response?.data?.error || 'Failed to reject report');
    }
  };

  const handleDownload = (report: ApprovalTracking) => {
    const link = document.createElement('a');
    // link.href = reportService.getDownloadPdfUrl(report.pdfFileName);
    link.href = reportService.getDownloadPdfUrl(report.id);
    link.download = report.pdfFileName;
    link.target = '_blank';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleView = (report: ApprovalTracking) => {
    // window.open(reportService.getPdfUrl(report.pdfFileName), '_blank');
    window.open(reportService.getPdfUrl(report.id), '_blank');
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'approved':
        return (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
            <CheckCircle className="w-3 h-3 mr-1" />
            Approved
          </span>
        );
      case 'rejected':
        return (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-800">
            <XCircle className="w-3 h-3 mr-1" />
            Rejected
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800">
            <Clock className="w-3 h-3 mr-1" />
            Pending
          </span>
        );
    }
  };

  const formatDate = (dateString: string) => {
    if (!dateString) return 'N/A';
    try {
      return format(new Date(dateString), 'dd-MMM-yyyy HH:mm');
    } catch {
      return dateString;
    }
  };

  const getHeaderInfo = () => {
    if (filteredData.length === 0) return null;
    const firstItem = filteredData[0];
    return {
      productName: firstItem.productName || '-',
      productCode: firstItem.productCode || '-',
      batchNo: firstItem.batchNo || '-',
      specification: firstItem.specification || '-',
      storageCondition: firstItem.storageCondition || '-',
      market: firstItem.market || '-',
      orientation: firstItem.sampleOrientation || '-',
      pack: firstItem.packSize || '-',
      count: firstItem.sampleQty || '-',
    };
  };

  const headerInfo = getHeaderInfo();

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-7xl mx-auto">
        <div className="bg-white rounded-lg shadow-md p-6 mb-6">
          <h1 className="text-3xl font-bold text-gray-900 mb-6">Approval Tracking</h1>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Product Name</label>
              <select
                value={filters.productName}
                onChange={(e) => setFilters({ ...filters, productName: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              >
                <option value="">All Products</option>
                {productNames.map(name => (
                  <option key={name} value={name}>{name}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Batch Number</label>
              <select
                value={filters.batchNo}
                onChange={(e) => setFilters({ ...filters, batchNo: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              >
                <option value="">All Batches</option>
                {batchNumbers.map(batch => (
                  <option key={batch} value={batch}>{batch}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Specification</label>
              <select
                value={filters.specification}
                onChange={(e) => setFilters({ ...filters, specification: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              >
                <option value="">All Specifications</option>
                {specifications.map(spec => (
                  <option key={spec} value={spec}>{spec}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Storage Condition</label>
              <select
                value={filters.storageCondition}
                onChange={(e) => setFilters({ ...filters, storageCondition: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              >
                <option value="">All Conditions</option>
                {storageConditions.map(condition => (
                  <option key={condition} value={condition}>{condition}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Market</label>
              <select
                value={filters.market}
                onChange={(e) => setFilters({ ...filters, market: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              >
                <option value="">All Markets</option>
                {markets.map(market => (
                  <option key={market} value={market}>{market}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Orientation</label>
              <select
                value={filters.orientation}
                onChange={(e) => setFilters({ ...filters, orientation: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              >
                <option value="">All Orientations</option>
                {orientations.map(orientation => (
                  <option key={orientation} value={orientation}>{orientation}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Pack</label>
              <select
                value={filters.pack}
                onChange={(e) => setFilters({ ...filters, pack: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              >
                <option value="">All Packs</option>
                {packs.map(pack => (
                  <option key={pack} value={pack}>{pack}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Count</label>
              <select
                value={filters.count}
                onChange={(e) => setFilters({ ...filters, count: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              >
                <option value="">All Counts</option>
                {counts.map(count => (
                  <option key={count} value={count}>{count}</option>
                ))}
              </select>
            </div>
          </div>

          {headerInfo && (
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
              <h3 className="text-lg font-semibold text-blue-900 mb-3">Report Information</h3>
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                <div>
                  <p className="text-sm text-blue-700 font-medium">Product Name</p>
                  <p className="text-base text-gray-900">{headerInfo.productName}</p>
                </div>
                <div>
                  <p className="text-sm text-blue-700 font-medium">Product Code</p>
                  <p className="text-base text-gray-900">{headerInfo.productCode}</p>
                </div>
                <div>
                  <p className="text-sm text-blue-700 font-medium">Batch No</p>
                  <p className="text-base text-gray-900">{headerInfo.batchNo}</p>
                </div>
                <div>
                  <p className="text-sm text-blue-700 font-medium">Specification</p>
                  <p className="text-base text-gray-900">{headerInfo.specification}</p>
                </div>
                <div>
                  <p className="text-sm text-blue-700 font-medium">Storage Condition</p>
                  <p className="text-base text-gray-900">{headerInfo.storageCondition}</p>
                </div>
                <div>
                  <p className="text-sm text-blue-700 font-medium">Market</p>
                  <p className="text-base text-gray-900">{headerInfo.market}</p>
                </div>
                <div>
                  <p className="text-sm text-blue-700 font-medium">Orientation</p>
                  <p className="text-base text-gray-900">{headerInfo.orientation}</p>
                </div>
                <div>
                  <p className="text-sm text-blue-700 font-medium">Pack</p>
                  <p className="text-base text-gray-900">{headerInfo.pack}</p>
                </div>
                <div>
                  <p className="text-sm text-blue-700 font-medium">Count</p>
                  <p className="text-base text-gray-900">{headerInfo.count}</p>
                </div>
              </div>
            </div>
          )}
        </div>

        {loading ? (
          <div className="text-center py-12">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
            <p className="mt-4 text-gray-600">Loading tracking data...</p>
          </div>
        ) : (
          <div className="bg-white rounded-lg shadow-md overflow-hidden">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">S.No</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Uploaded By</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Uploaded On</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Approved By</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Approved On</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {filteredData.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="px-6 py-12 text-center text-gray-500">
                        No tracking data found
                      </td>
                    </tr>
                  ) : (
                    paginatedData.map((item, index) => (
                      <tr key={item.id} className="hover:bg-gray-50">
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{page * rowsPerPage + index + 1}</td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 font-medium">{item.uploadedBy}</td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{formatDate(item.uploadedAt)}</td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{item.approvedBy || '-'}</td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{item.approvedAt ? formatDate(item.approvedAt) : '-'}</td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          {getStatusBadge(item.approvalStatus)}
                          {item.approvalStatus === 'rejected' && item.rejectionReason && (
                            <div className="text-xs text-red-600 mt-1">Reason: {item.rejectionReason}</div>
                          )}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                          <div className="flex space-x-2">
                            <button
                              onClick={() => handleView(item)}
                              className="text-blue-600 hover:text-blue-900"
                              title="View PDF"
                            >
                              <Eye className="w-5 h-5" />
                            </button>
                            <button
                              onClick={() => handleDownload(item)}
                              className="text-green-600 hover:text-green-900"
                              title="Download PDF"
                            >
                              <Download className="w-5 h-5" />
                            </button>
                            <button
                              onClick={() => setSelectedReportId(item.id)}
                              className="text-gray-600 hover:text-gray-900"
                              title="View Comments"
                            >
                              <MessageSquare className="w-5 h-5" />
                            </button>
                            {user?.role === 'QA' && item.approvalStatus === 'pending' && (
                              <>
                                <button
                                  onClick={() => handleApprove(item)}
                                  className="text-green-600 hover:text-green-900"
                                  title="Approve"
                                >
                                  <CheckCircle className="w-5 h-5" />
                                </button>
                                <button
                                  onClick={() => handleReject(item)}
                                  className="text-red-600 hover:text-red-900"
                                  title="Reject"
                                >
                                  <XCircle className="w-5 h-5" />
                                </button>
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {filteredData.length > 0 && (
              <div className="bg-white px-4 py-3 flex items-center justify-between border-t border-gray-200 sm:px-6">
                <div className="flex-1 flex justify-between sm:hidden">
                  <button
                    onClick={() => setPage(Math.max(0, page - 1))}
                    disabled={page === 0}
                    className="relative inline-flex items-center px-4 py-2 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Previous
                  </button>
                  <button
                    onClick={() => setPage(Math.min(totalPages - 1, page + 1))}
                    disabled={page >= totalPages - 1}
                    className="ml-3 relative inline-flex items-center px-4 py-2 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Next
                  </button>
                </div>
                <div className="hidden sm:flex-1 sm:flex sm:items-center sm:justify-between">
                  <div>
                    <p className="text-sm text-gray-700">
                      Showing <span className="font-medium">{page * rowsPerPage + 1}</span> to{' '}
                      <span className="font-medium">{Math.min((page + 1) * rowsPerPage, filteredData.length)}</span> of{' '}
                      <span className="font-medium">{filteredData.length}</span> results
                    </p>
                  </div>
                  <div className="flex items-center space-x-4">
                    <div className="flex items-center">
                      <label className="text-sm text-gray-700 mr-2">Rows per page:</label>
                      <select
                        value={rowsPerPage}
                        onChange={(e) => {
                          setRowsPerPage(Number(e.target.value));
                          setPage(0);
                        }}
                        className="border border-gray-300 rounded-md px-2 py-1 text-sm"
                      >
                        <option value={5}>5</option>
                        <option value={10}>10</option>
                        <option value={25}>25</option>
                        <option value={50}>50</option>
                      </select>
                    </div>
                    <div>
                      <nav className="relative z-0 inline-flex rounded-md shadow-sm -space-x-px" aria-label="Pagination">
                        <button
                          onClick={() => setPage(Math.max(0, page - 1))}
                          disabled={page === 0}
                          className="relative inline-flex items-center px-2 py-2 rounded-l-md border border-gray-300 bg-white text-sm font-medium text-gray-500 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          Previous
                        </button>
                        <span className="relative inline-flex items-center px-4 py-2 border border-gray-300 bg-white text-sm font-medium text-gray-700">
                          Page {page + 1} of {totalPages}
                        </span>
                        <button
                          onClick={() => setPage(Math.min(totalPages - 1, page + 1))}
                          disabled={page >= totalPages - 1}
                          className="relative inline-flex items-center px-2 py-2 rounded-r-md border border-gray-300 bg-white text-sm font-medium text-gray-500 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          Next
                        </button>
                      </nav>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {showApprovalDialog && selectedReport && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-2xl w-full">
            <h3 className="text-lg font-semibold mb-4">Approve Report</h3>

            <div className="mb-4 p-4 bg-green-50 border-2 border-green-500 rounded-lg">
              <p className="text-sm font-semibold text-green-700 mb-3">
                Please confirm product details before approving:
              </p>
              <div className="grid grid-cols-2 gap-3 text-sm">
                <div>
                  <span className="font-semibold text-gray-600">Product Name:</span>
                  <p className="font-medium">{selectedReport.productName}</p>
                </div>
                <div>
                  <span className="font-semibold text-gray-600">Product Code:</span>
                  <p className="font-medium">{selectedReport.productCode}</p>
                </div>
                <div>
                  <span className="font-semibold text-gray-600">Batch Number:</span>
                  <p className="font-medium">{selectedReport.batchNo}</p>
                </div>
                <div>
                  <span className="font-semibold text-gray-600">Schedule Period:</span>
                  <p className="font-medium">{selectedReport.schedulePeriod}</p>
                </div>
                <div>
                  <span className="font-semibold text-gray-600">Storage Condition:</span>
                  <p className="font-medium">{selectedReport.storageCondition || '-'}</p>
                </div>
                <div>
                  <span className="font-semibold text-gray-600">Sample Orientation:</span>
                  <p className="font-medium">{selectedReport.sampleOrientation || '-'}</p>
                </div>
                <div>
                  <span className="font-semibold text-gray-600">Market:</span>
                  <p className="font-medium">{selectedReport.market || '-'}</p>
                </div>
                <div>
                  <span className="font-semibold text-gray-600">Uploaded By:</span>
                  <p className="font-medium">{selectedReport.uploadedBy}</p>
                </div>
              </div>
            </div>

            <p className="text-sm text-gray-600 mb-4">
              Are you sure you want to approve this report?
            </p>

            <div className="flex justify-end space-x-3">
              <button
                onClick={() => {
                  setShowApprovalDialog(false);
                  setSelectedReport(null);
                }}
                className="px-4 py-2 text-gray-700 bg-gray-200 rounded-lg hover:bg-gray-300"
              >
                Cancel
              </button>
              <button
                onClick={submitApproval}
                className="px-4 py-2 text-white bg-green-600 rounded-lg hover:bg-green-700"
              >
                Confirm Approval
              </button>
            </div>
          </div>
        </div>
      )}

      {showRejectionDialog && selectedReport && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-2xl w-full">
            <h3 className="text-lg font-semibold mb-4">Reject Report</h3>

            <div className="mb-4 p-4 bg-red-50 border-2 border-red-500 rounded-lg">
              <p className="text-sm font-semibold text-red-700 mb-3">
                Please confirm product details before rejecting:
              </p>
              <div className="grid grid-cols-2 gap-3 text-sm">
                <div>
                  <span className="font-semibold text-gray-600">Product Name:</span>
                  <p className="font-medium">{selectedReport.productName}</p>
                </div>
                <div>
                  <span className="font-semibold text-gray-600">Product Code:</span>
                  <p className="font-medium">{selectedReport.productCode}</p>
                </div>
                <div>
                  <span className="font-semibold text-gray-600">Batch Number:</span>
                  <p className="font-medium">{selectedReport.batchNo}</p>
                </div>
                <div>
                  <span className="font-semibold text-gray-600">Schedule Period:</span>
                  <p className="font-medium">{selectedReport.schedulePeriod}</p>
                </div>
                <div>
                  <span className="font-semibold text-gray-600">Storage Condition:</span>
                  <p className="font-medium">{selectedReport.storageCondition || '-'}</p>
                </div>
                <div>
                  <span className="font-semibold text-gray-600">Sample Orientation:</span>
                  <p className="font-medium">{selectedReport.sampleOrientation || '-'}</p>
                </div>
                <div>
                  <span className="font-semibold text-gray-600">Market:</span>
                  <p className="font-medium">{selectedReport.market || '-'}</p>
                </div>
                <div>
                  <span className="font-semibold text-gray-600">Uploaded By:</span>
                  <p className="font-medium">{selectedReport.uploadedBy}</p>
                </div>
              </div>
            </div>

            <p className="text-sm text-gray-600 mb-4">
              Please provide a reason for rejecting this report:
            </p>
            <textarea
              value={rejectionReason}
              onChange={(e) => setRejectionReason(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 mb-4"
              rows={4}
              placeholder="Enter rejection reason..."
            />
            <div className="flex justify-end space-x-3">
              <button
                onClick={() => {
                  setShowRejectionDialog(false);
                  setRejectionReason('');
                  setSelectedReport(null);
                }}
                className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                onClick={submitRejection}
                className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700"
              >
                Reject Report
              </button>
            </div>
          </div>
        </div>
      )}

      {selectedReportId && (
        <CommentsSection
          reportId={selectedReportId}
          onClose={() => setSelectedReportId(null)}
        />
      )}
    </div>
  );
}
