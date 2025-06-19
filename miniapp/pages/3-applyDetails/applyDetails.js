// pages/application-details/application-details.js
const { request } = require('../../utils/api.js');

Page({
  data: {
    application: {}, // 存储申请详细信息
    isLoading: true, // 加载状态
    error: null // 错误信息
  },

  onLoad: function (options) {
    const applicationId = options.id;
    if (!applicationId) {
      wx.showToast({ title: '无效的申请ID', icon: 'none' });
      return;
    }
    this.loadApplicationDetails(applicationId);
  },

  // 加载申请详细信息
  async loadApplicationDetails(applicationId) {
    try {
      // 假设后端接口为 ListCourtRequest，传入请求ID获取详情
      const res = await request({
        urlPath: '/ListCourtRequest', // 根据 OpenAPI 定义
        method: 'POST',
        data: {
          page_number: 1,
          page_size: 1,
          from_self: false, // 假设从全局请求中获取
          status: ['Pending', 'Accepted', 'Rejected'], // 查询所有状态
          request_id: applicationId // 假设后端支持通过 request_id 筛选
        }
      });

      if (res.ecode === 0 && res.Data && res.Data.requests.length > 0) {
        const requestDetail = res.Data.requests[0];
        this.setData({
          application: {
            studentId: requestDetail.from_stu_id,
            studentName: requestDetail.initiator_name, // 假设后端返回发起人姓名
            requestId: requestDetail.id,
            status: requestDetail.status,
            updatedAt: requestDetail.updated_at,
            exCourtId: requestDetail.ex_court_id,
            fromCourtId: requestDetail.from_court_id
          },
          isLoading: false
        });
      } else {
        throw new Error('未找到申请详情');
      }
    } catch (err) {
      wx.showToast({ title: '加载失败，请稍后再试', icon: 'none' });
      console.error("获取申请详情失败:", err);
      this.setData({
        error: err.message,
        isLoading: false
      });
    }
  }
});