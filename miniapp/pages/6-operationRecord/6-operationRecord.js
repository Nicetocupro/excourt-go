const { request } = require('../../utils/api');

Page({
  data: {
    student_id: '',
    applied: [], // 我申请过的记录
    published: [], // 我发布过的记录
    requests: [], // 其他人对我的发布的申请
    currentTab: 'applied', // 默认显示“我的申请”
  },

  onLoad() {
    wx.getStorageSync({ key: 'student_id' })
      .then(res => {
        this.setData({ student_id: res.data });
        return Promise.all([
          this.getApplication(),
          this.getPublish(),
          this.getApproval()
        ]);
      })
      .catch(() => {
        wx.showToast({ title: '未登录或学号未找到', icon: 'none' });
      });
  },

  // 获取我申请的拼场/送场/换场请求
  async getApplication() {
    try {
      const res = await request({
        urlPath: '/ListCourtOfferRequest',
        method: 'POST',
        data: {
          page_number: 1,
          page_size: 20,
          from_self: true,
          status: ['pending']
        }
      });

      if (res.ecode === 0 && res.Data?.requests) {
        const applied = res.Data.requests.map((req, index) => ({
          ...req,
          id: index,
          courtId: req.target_court_id
        }));
        this.setData({ applied });
      } else {
        console.error('获取申请记录失败:', res.msg);
      }
    } catch (err) {
      console.error('请求失败:', err);
      wx.showToast({ title: '网络异常，请稍后再试', icon: 'none' });
    }
  },

  // 获取我发布的场地请求
  async getPublish() {
    try {
      const res = await request({
        urlPath: '/ListCourtRequest',
        method: 'POST',
        data: {
          page_number: 1,
          page_size: 20,
          from_self: true,
          status: ['Pending']
        }
      });

      if (res.ecode === 0 && res.Data?.requests) {
        const published = res.Data.requests.map((req, index) => ({
          ...req,
          id: index,
          courtId: req.from_court_id
        }));
        this.setData({ published });
      } else {
        console.error('获取发布记录失败:', res.msg);
      }
    } catch (err) {
      console.error('请求失败:', err);
      wx.showToast({ title: '网络异常，请稍后再试', icon: 'none' });
    }
  },

  // 获取别人对我的请求
  async getApproval() {
    try {
      const res = await request({
        urlPath: '/ListCourtOfferRequest',
        method: 'POST',
        data: {
          page_number: 1,
          page_size: 20,
          from_self: false,
          status: ['pending']
        }
      });

      if (res.ecode === 0 && res.Data?.requests) {
        const requests = res.Data.requests.map((req, index) => ({
          ...req,
          id: index,
          requesterName: req.initiator_id
        }));
        this.setData({ requests });
      } else {
        console.error('获取待审批请求失败:', res.msg);
      }
    } catch (err) {
      console.error('请求失败:', err);
      wx.showToast({ title: '网络异常，请稍后再试', icon: 'none' });
    }
  },

  // 切换 Tab
  switchTab(e) {
    const tab = e.currentTarget.dataset.tab;
    this.setData({ currentTab: tab });

    // 隐藏所有选项按钮
    const hideOptions = arr => arr.map(item => ({ ...item, showOptions: false }));

    this.setData({
      applied: hideOptions(this.data.applied),
      published: hideOptions(this.data.published),
      requests: hideOptions(this.data.requests)
    });
  },

  // 显示/隐藏操作按钮
  toggleOptions(e) {
    const id = e.currentTarget.dataset.id;
    const currentTab = this.data.currentTab;

    let targetArray = null;
    if (currentTab === 'applied') {
      targetArray = this.data.applied;
    } else if (currentTab === 'published') {
      targetArray = this.data.published;
    } else if (currentTab === 'requests') {
      targetArray = this.data.requests;
    }

    if (!targetArray) return;

    const updatedArray = targetArray.map(item => {
      if (item.id === id) {
        return { ...item, showOptions: !item.showOptions };
      }
      return item;
    });

    this.setData({
      [`${currentTab}`]: updatedArray
    });
  },

  // 跳转到对应页面
  goToPage(e) {
    const action = e.currentTarget.dataset.action;
    const map = {
      sendCourt: '/pages/6.1sendCourt/sendCourt',
      joinCourt: '/pages/6.2joinCourt/joinCourt',
      changeCourt: '/pages/6.3changeCourt/changeCourt'
    };

    wx.navigateTo({
      url: map[action] || ''
    });
  },

  // 撤回申请
  revokeApplication(e) {
    const table_name = e.currentTarget.dataset.table;
    const court_id = e.currentTarget.dataset.courtid;

    wx.showModal({
      title: '提示',
      content: '确定要撤回此申请吗？',
      success: async res => {
        if (res.confirm) {
          try {
            const res = await request({
              urlPath: '/DeleteLostAndFound', // 示例路径，需确认是否匹配真实业务逻辑
              method: 'POST',
              data: {
                lost_and_found_id: court_id,
                owner_id: this.data.student_id
              }
            });

            if (res.ecode === 0) {
              wx.showToast({ title: '撤回成功' });
              this.getApplication();
            } else {
              wx.showToast({ title: '撤回失败', icon: 'none' });
            }
          } catch (err) {
            console.error('撤回请求失败:', err);
            wx.showToast({ title: '网络异常，请重试', icon: 'none' });
          }
        }
      }
    });
  },

  // 撤回发布
  revokePublication(e) {
    const table_name = e.currentTarget.dataset.table;
    const court_id = e.currentTarget.dataset.courtid;

    wx.showModal({
      title: '提示',
      content: '确定要撤回此发布吗？',
      success: async res => {
        if (res.confirm) {
          try {
            const res = await request({
              urlPath: '/DeleteLostAndFound',
              method: 'POST',
              data: {
                lost_and_found_id: court_id,
                owner_id: this.data.student_id
              }
            });

            if (res.ecode === 0) {
              wx.showToast({ title: '撤回成功' });
              this.getPublish();
            } else {
              wx.showToast({ title: '撤回失败', icon: 'none' });
            }
          } catch (err) {
            console.error('撤回请求失败:', err);
            wx.showToast({ title: '网络异常，请重试', icon: 'none' });
          }
        }
      }
    });
  },

  // 同意请求
  acceptRequest(e) {
    const court_id = e.currentTarget.dataset.courtid;

    wx.showModal({
      title: '提示',
      content: '确定同意此请求吗？',
      success: async res => {
        if (res.confirm) {
          try {
            const res = await request({
              urlPath: '/RespondCourtOffer',
              method: 'POST',
              data: {
                offer_request_id: court_id,
                accept: true
              }
            });

            if (res.ecode === 0) {
              wx.showToast({ title: '已同意' });
              this.getApproval();
            } else {
              wx.showToast({ title: '操作失败', icon: 'none' });
            }
          } catch (err) {
            console.error('操作失败:', err);
            wx.showToast({ title: '网络异常，请重试', icon: 'none' });
          }
        }
      }
    });
  },

  // 拒绝请求
  rejectRequest(e) {
    const court_id = e.currentTarget.dataset.courtid;

    wx.showModal({
      title: '提示',
      content: '确定拒绝此请求吗？',
      success: async res => {
        if (res.confirm) {
          try {
            const res = await request({
              urlPath: '/RespondCourtOffer',
              method: 'POST',
              data: {
                offer_request_id: court_id,
                accept: false
              }
            });

            if (res.ecode === 0) {
              wx.showToast({ title: '已拒绝' });
              this.getApproval();
            } else {
              wx.showToast({ title: '操作失败', icon: 'none' });
            }
          } catch (err) {
            console.error('操作失败:', err);
            wx.showToast({ title: '网络异常，请重试', icon: 'none' });
          }
        }
      }
    });
  }
});