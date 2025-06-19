// pages/application/application.js
const { request } = require('../../utils/api.js');

Page({
  data: {
    applications: [] // 存储待处理申请列表
  },

  onLoad: function() {
    this.loadApplications();
  },

  // 加载待处理申请列表
  async loadApplications() {
    try {
      const res = await request({
        urlPath: '/ListCourtOfferRequest', // 对应 OpenAPI 中的 ListCourtOfferRequest 接口
        method: 'POST',
        data: {
          page_number: 1,
          page_size: 100,
          from_self: false, // 获取他人发起的请求
          status: ['pending'] // 仅加载待处理的请求
        }
      });

      if (res.ecode === 0 && res.Data) {
        // 假设后端返回的 requests 数组中包含 initiator_id 和 initiator_name
        const applicationsData = res.Data.requests.map(req => ({
          id: req.id, // 请求ID
          studentId: req.initiator_id, // 发起人学号
          studentName: req.initiator_name || '未知' // 发起人姓名
        }));
        this.setData({ applications: applicationsData });
      } else {
        wx.showToast({ title: '加载申请失败', icon: 'none' });
      }
    } catch (err) {
      wx.showToast({ title: '网络请求失败', icon: 'none' });
      console.error("获取申请列表失败:", err);
    }
  },

  // 通过申请
  approveApplication: async function(e) {
    const applicationId = e.currentTarget.dataset.id;
    await this.sendDecision(applicationId, true);
  },

  // 拒绝申请
  rejectApplication: async function(e) {
    const applicationId = e.currentTarget.dataset.id;
    await this.sendDecision(applicationId, false);
  },

  // 发送处理决定
  async sendDecision(applicationId, decision) {
    try {
      const res = await request({
        urlPath: '/RespondCourtOffer', // 对应 OpenAPI 中的 RespondCourtOffer 接口
        method: 'POST',
        data: {
          offer_request_id: applicationId, // 请求ID
          accept: decision // 是否接受请求
        }
      });

      if (res.ecode === 0) {
        wx.showToast({
          title: decision ? '已通过申请' : '已拒绝申请',
          icon: 'success',
          duration: 2000
        });
        this.removeApplication(applicationId);
      } else {
        wx.showToast({ title: '处理申请失败', icon: 'none' });
      }
    } catch (err) {
      wx.showToast({ title: '请求失败，请稍后再试', icon: 'none' });
      console.error("处理申请失败:", err);
    }
  },

  // 移除申请
  removeApplication: function(applicationId) {
    const updatedApplications = this.data.applications.filter(item => item.id !== applicationId);
    this.setData({ applications: updatedApplications });
  },

  // 查看详情
  viewDetails: function(e) {
    const applicationId = e.currentTarget.dataset.id;
    wx.navigateTo({
      url: `/pages/applicationDetails/applicationDetails?id=${applicationId}`
    });
  }
});