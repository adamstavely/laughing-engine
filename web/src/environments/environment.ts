export const environment = {
  production: true,
  /** Use '' with dev proxy (`/api` → backend) or same-origin deploy; set full URL if API is on another origin. */
  apiBaseUrl: '',
  /**
   * Which fake graph the API serves (`GET /api/graph/case?fixture=`).
   * '' | 'default' = full demo; 'minimal' = 2 nodes; 'smoke' = medium subset.
   */
  graphFixture: '' as '' | 'default' | 'minimal' | 'smoke',
};
