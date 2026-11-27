export const formatCurrency = (amount: number | string, unit: 'USD' | 'KHR') => (
  unit === 'USD'
    ? `$${Number(amount).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
    : `៛${Number(amount).toLocaleString('en-US')}`
);

export const getStatusClass = (status: string) => {
  if (status === 'paid' || status === 'completed' || status === 'configured') return 'status-good';
  if (status === 'failed' || status === 'not_configured') return 'status-bad';
  if (status === 'processing') return 'status-info';
  return 'status-wait';
};
